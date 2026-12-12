import { describe, expect, test } from "bun:test";
import { EXPRESSIONS, FACE_COLS, FACE_ROWS, faceCells } from "../src/scene/flashi/expressions";
import { linkProgress, MEASURE_LINKS, measureStateAt, MEASURE_REST_MS, shuffled } from "../src/story/measure";
import { budgetFor } from "../src/scene/settings";
import { DARK, LIGHT, paletteFor } from "../src/scene/theme";
import { isViewName, VIEWS } from "../src/scene/views";

const device = { width: 1280, dpr: 2, cores: 8, reducedMotion: false };

describe("device budget", () => {
  test("pixel ratio is capped at 1.5 on phones, 1.75 on wider screens, 1.25 on 2-core devices", () => {
    expect(budgetFor({ ...device, width: 390, dpr: 3 }).pixelRatio).toBe(1.5);
    expect(budgetFor(device).pixelRatio).toBe(1.75);
    expect(budgetFor({ ...device, cores: 2 }).pixelRatio).toBe(1.25);
    expect(budgetFor({ ...device, dpr: 1 }).pixelRatio).toBe(1);
  });

  test("particles are 700 / 2000 and halved on weak devices", () => {
    expect(budgetFor({ ...device, width: 390 }).particles).toBe(700);
    expect(budgetFor(device).particles).toBe(2000);
    expect(budgetFor({ ...device, cores: 2 }).particles).toBe(1000);
    expect(budgetFor({ ...device, width: 390, cores: 2 }).particles).toBe(350);
  });

  test("at most 2 views animate on phones and weak devices, 4 otherwise, 0 with reduced motion", () => {
    expect(budgetFor({ ...device, width: 719 }).maxViews).toBe(2);
    expect(budgetFor({ ...device, cores: 2 }).maxViews).toBe(2);
    expect(budgetFor(device).maxViews).toBe(4);
    expect(budgetFor({ ...device, reducedMotion: true }).maxViews).toBe(0);
  });

  test("the phone breakpoint is 720 px and phones use low detail", () => {
    expect(budgetFor({ ...device, width: 719 })).toMatchObject({ phone: true, detail: "low" });
    expect(budgetFor({ ...device, width: 720 })).toMatchObject({ phone: false, detail: "high" });
  });
});

describe("palette", () => {
  test("lime on dark, deep lime on light; dark unless the root says light", () => {
    expect(DARK.accent).toBe(0xb8f048);
    expect(LIGHT.accent).toBe(0x3d6a08);
    expect(paletteFor("light")).toBe(LIGHT);
    expect(paletteFor(undefined)).toBe(DARK);
  });

  test("Flashi is the tiger: amber shell, dark stripes, lime face", () => {
    for (const palette of [DARK, LIGHT]) {
      expect(palette.shell).toBe(0xf39a1e);
      expect(palette.stripe).toBe(0x1b130a);
      expect(palette.faceInk).toBe("#b8f048");
      expect(palette.warn).not.toBe(palette.ok);
      expect(palette.chart.length).toBe(MEASURE_LINKS);
    }
  });
});

describe("views", () => {
  test("twenty stages, each named once", () => {
    expect(VIEWS.length).toBe(20);
    expect(new Set(VIEWS).size).toBe(20);
    expect(VIEWS.slice(0, 3)).toEqual(["main", "metrics", "chat"]);
    expect(isViewName("chat")).toBe(true);
    expect(isViewName("nope")).toBe(false);
  });
});

describe("Flashi's face", () => {
  test("every expression fits the 16 x 10 screen and lights something", () => {
    for (const expression of EXPRESSIONS) {
      const cells = faceCells(expression);
      expect(cells.length).toBeGreaterThan(5);
      for (const [c, r] of cells) {
        expect(c).toBeGreaterThanOrEqual(0);
        expect(c).toBeLessThan(FACE_COLS);
        expect(r).toBeGreaterThanOrEqual(0);
        expect(r).toBeLessThan(FACE_ROWS);
      }
    }
  });

  test("the thinking dots load one at a time", () => {
    const base = faceCells("pensando", 0).length;
    expect(faceCells("pensando", 1).length).toBe(base + 1);
    expect(faceCells("pensando", 3).length).toBe(base + 3);
    expect(faceCells("pensando", 9).length).toBe(base + 3);
  });

  test("the sale face is not the idle face", () => {
    expect(faceCells("vendio")).not.toEqual(faceCells("idle"));
  });
});

describe("Meta atom links", () => {
  test("the order is a stable shuffle of every link", () => {
    const order = shuffled(6, 20261114);
    expect([...order].sort()).toEqual([0, 1, 2, 3, 4, 5]);
    expect(shuffled(6, 20261114)).toEqual(order);
    expect(order).not.toEqual([0, 1, 2, 3, 4, 5]);
  });

  test("links connect in order and disconnect in reverse", () => {
    const count = 6;
    const connecting = linkProgress(0.7 * 2.5, count);
    expect(connecting.slice(0, 2)).toEqual([1, 1]);
    expect(connecting[2]).toBeCloseTo(0.5);
    expect(connecting.slice(3)).toEqual([0, 0, 0]);
    expect(linkProgress(0.7 * 6 + 0.5, count)).toEqual([1, 1, 1, 1, 1, 1]);
    const leaving = linkProgress(0.7 * 6 + 1.6 + 0.7 * 1.5, count);
    expect(leaving.slice(0, 4)).toEqual([1, 1, 1, 1]);
    expect(leaving[4]).toBeCloseTo(0.5);
    expect(leaving[5]).toBe(0);
  });

  test("the caption counts connected ads and rests with all of them connected", () => {
    expect(measureStateAt(0)).toEqual({ linked: 0, all: false });
    expect(measureStateAt(0.7 * 2.5 * 1000).linked).toBe(2);
    expect(measureStateAt(MEASURE_REST_MS)).toEqual({ linked: MEASURE_LINKS, all: true });
  });
});
