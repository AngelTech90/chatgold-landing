import { describe, expect, test } from "bun:test";
import { renderToString } from "react-dom/server";
import { App } from "../src/App";
import { AUTHOR_CREDIT, AUTHOR_URL } from "../src/atoms/AuthorCredit";
import { LINKS, SECTIONS, STEP_IDS } from "../src/config";
import { COPY, pickLang, type Copy } from "../src/content";
import { VIEWS } from "../src/scene/views";
import { FEATURES } from "../src/story/features";

const html = renderToString(<App initialLang="es" />);

/** Shape of a copy tree: keys and array lengths, values replaced by their type. */
function shape(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]));
  }
  return typeof value;
}

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === "string") out.push(value);
  else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
  else if (value && typeof value === "object") Object.values(value).forEach((v) => strings(v, out));
  return out;
}

describe("server-rendered page", () => {
  test("is complete without any script: every section's title is in the HTML", () => {
    const es = COPY.es;
    const titles = [
      ...es.hero.title,
      es.metrics.title,
      es.chat.title,
      es.community.title,
      es.stock.title,
      es.catalog.title,
      es.paid.title,
      es.verdicts.title,
      es.methods.title,
      es.delivery.title,
      es.measure.title,
      es.studio.title,
      es.publish.title,
      es.email.title,
      es.flashi.title,
      es.backup.title,
      es.verticals.title,
      es.partner.title,
      es.plans.title,
      es.faq.title,
      es.closing.title,
    ];
    for (const text of titles) expect(html).toContain(text);
  });

  test("every section id is on the page exactly once", () => {
    for (const id of Object.values(SECTIONS)) expect(html.split(` id="${id}"`).length).toBe(2);
  });

  test("the eight answers, the six businesses and the four plans are all in the HTML, one of each shown", () => {
    const es = COPY.es;
    expect(es.verdicts.cases.length).toBe(8);
    expect(es.verticals.items.length).toBe(6);
    for (const c of es.verdicts.cases) expect(html).toContain(c.system);
    for (const v of es.verticals.items) expect(html).toContain(v.headline);
    for (const plan of es.plans.items) expect(html).toContain(plan.body);
    expect(html.split('role="tabpanel"').length - 1).toBe(18);
    expect(html.split('role="tabpanel"').filter((part) => /^[^>]*\shidden=""/.test(part)).length).toBe(15);
    expect(html.split('aria-selected="true"').length - 1).toBe(3);
  });

  test("interactive stages ship with the default pick the scene will act out", () => {
    expect(html).toContain('data-scene="verdict" data-pick="paid|ok"');
    expect(html).toContain('data-scene="business" data-pick="0"');
    expect(html).toContain('data-scene="plans" data-pick="0"');
  });

  test("sound and music ship switched on, each with a labelled switch (audio waits for the first gesture)", () => {
    expect(html.split('aria-pressed="true"').length - 1).toBe(3);
    expect(html).toContain(COPY.es.hero.sound.on);
    expect(html).toContain(COPY.es.hero.music.on);
    expect(html).not.toContain("<audio");
  });

  test("the associate's logo is on the page with an accessible name", () => {
    expect(html).toContain(`aria-label="${COPY.es.partner.logo}"`);
    expect(html).toContain('class="brand-mark"');
  });

  test("the four WhatsApp figures render at their full value", () => {
    expect(html).toContain("500.000");
    expect(html).toContain("12<!-- -->/12");
  });

  test("questions use native disclosure elements, closed by default", () => {
    expect(html.split("<details").length - 1).toBe(COPY.es.faq.items.length);
    expect(html).not.toContain("<details open");
  });

  test("has one stage per scene, each with a description for screen readers", () => {
    for (const view of VIEWS) expect(html.split(`data-scene="${view}"`).length).toBe(2);
    const es = COPY.es;
    const labels = [
      es.hero.stage, es.metrics.stage, es.chat.stage, es.community.stage, es.stock.stage, es.catalog.stage, es.paid.stage, es.verdicts.stage,
      es.methods.stage, es.delivery.stage, es.measure.stage, es.studio.stage, es.publish.stage, es.email.stage, es.flashi.stage, es.backup.stage,
      es.verticals.stage, es.partner.stage, es.plans.stage, es.closing.stage,
    ];
    expect(labels.length).toBe(VIEWS.length);
    for (const label of labels) {
      expect(html).toContain(label);
    }
  });

  test("renders the resting state of every caption (what ships with reduced motion)", () => {
    expect(html).toContain(COPY.es.chat.thread[0].reply);
    expect(html).toContain(COPY.es.stock.left(3));
    expect(html).toContain(COPY.es.paid.verdicts.paid);
    expect(html).toContain(COPY.es.delivery.hud.collected);
    expect(html).toContain(COPY.es.measure.hud.linked);
    expect(html).toContain(COPY.es.catalog.hud.done ?? "");
    expect(html).toContain(COPY.es.backup.hud.lines[3] ?? "");
    expect(html.split('data-status="done"').length - 1).toBeGreaterThanOrEqual(30);
  });

  test("carries no inline style attribute (the CSP is style-src 'self')", () => {
    expect(html).not.toMatch(/\sstyle=/);
  });

  test("links only to the CRM's sign-up and sign-in pages, the legal pages, its own sections and the pinned author credit", () => {
    const hrefs = [...html.matchAll(/<a\b[^>]*\shref="([^"]+)"/g)].map((m) => m[1]!); // anchors only: React hoists a preload <link> for the logo image
    const allowed = new Set<string>([...Object.values(LINKS), "/", AUTHOR_URL, ...Object.values(SECTIONS).map((id) => `#${id}`)]);
    for (const href of hrefs) expect(allowed.has(href)).toBe(true);
    expect(hrefs).toContain(LINKS.signUp);
    expect(hrefs).toContain(LINKS.privacy);
    expect(hrefs).toContain(LINKS.terms);
    expect(hrefs).toContain(LINKS.dataDeletion);
  });

  test("keeps the author credit in the footer", () => {
    expect(AUTHOR_CREDIT).toBe("Created by ANGEL AUGUSTO MOLINA SAYAVERDE");
    expect(html).toContain(AUTHOR_CREDIT);
  });

  test("every tracker step points at a section that exists, in page order", () => {
    const positions = STEP_IDS.map((id) => html.indexOf(` id="${id}"`));
    expect(positions.every((p) => p > 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
    STEP_IDS.forEach((id, i) => expect(html).toContain(`id="${id}" data-step="${i}"`));
  });
});

describe("content", () => {
  test("Spanish and English have the same shape", () => {
    expect(shape(COPY.en)).toEqual(shape(COPY.es));
  });

  test("no empty strings, no em dashes", () => {
    for (const copy of Object.values(COPY) as Copy[]) {
      // A figure's prefix and suffix may be empty; every other string must say something.
      const worded = { ...copy, metrics: { ...copy.metrics, stats: copy.metrics.stats.map((stat) => stat.label) } };
      for (const text of [...strings(worded), copy.stock.left(1), copy.stock.left(3), copy.measure.hud.count(2, 6)]) {
        expect(text.trim().length).toBeGreaterThan(0);
        expect(text).not.toContain("—");
      }
    }
  });

  test("money follows the Venezuelan format: comma for decimals", () => {
    for (const text of strings(COPY)) {
      for (const amount of text.match(/\$ ?\d[\d.]*(?:,\d+)?/g) ?? []) expect(amount).toMatch(/^\$ \d{1,3}(\.\d{3})*,\d{2}$/);
    }
  });

  test("the mascot is Flashi, the tiger, everywhere; nothing is announced as coming later", () => {
    for (const copy of Object.values(COPY) as Copy[]) {
      const all = strings(copy).join(" ");
      expect(all.includes("Corety")).toBe(false);
      expect(copy.hero.hello).toContain("Flashi");
      expect(copy.hero.stage.toLowerCase()).toMatch(/tigre|tiger/);
      for (const later of ["próximamente", "coming soon", "por definir", "to be set"]) expect(all.toLowerCase().includes(later)).toBe(false);
      // Internal names stay internal.
      expect(all.includes("Elias")).toBe(false);
    }
  });

  test("every plan has a price line, and only Chat's is a number", () => {
    for (const copy of Object.values(COPY) as Copy[]) {
      expect(copy.plans.items.map((plan) => plan.name)).toEqual(["Chat", "Commerce", "Studio", "Agency"]);
      expect(copy.plans.items.filter((plan) => /\d/.test(plan.price)).map((plan) => plan.name)).toEqual(["Chat"]);
      for (const plan of copy.plans.items) expect(plan.includes.length).toBe(3);
    }
  });

  test("captions have a label for every step of their stage", () => {
    for (const copy of Object.values(COPY) as Copy[]) {
      expect(copy.community.hud.lines.length).toBe(FEATURES.community.steps);
      expect(copy.catalog.hud.lines.length).toBe(FEATURES.catalog.steps);
      expect(copy.methods.hud.lines.length).toBe(FEATURES.methods.steps);
      expect(copy.studio.hud.lines.length).toBe(FEATURES.studio.steps);
      expect(copy.publish.hud.lines.length).toBe(FEATURES.publish.steps);
      expect(copy.backup.hud.lines.length).toBe(FEATURES.backup.steps);
      expect(copy.flashi.hud.lines.length).toBe(FEATURES.app.steps);
      expect(copy.partner.hud.lines.length).toBe(FEATURES.emod.steps);
      expect(copy.metrics.stats.map((stat) => stat.label).length).toBe(FEATURES.metrics.steps as number);
    }
  });

  test("language: saved choice, then the browser's first language, Spanish otherwise", () => {
    expect(pickLang("en", "es-VE")).toBe("en");
    expect(pickLang(null, "en-US")).toBe("en");
    expect(pickLang(null, "pt-BR")).toBe("es");
    expect(pickLang("xx", undefined)).toBe("es");
  });
});
