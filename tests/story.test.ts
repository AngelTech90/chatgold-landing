import { describe, expect, test } from "bun:test";
import { CHANNELS, CHAT_REST_MS, CHAT_TOTAL_MS, chatStateAt } from "../src/story/chat";
import { DELIVERY_REST_MS, DELIVERY_TOTAL_MS, deliveryStateAt, EXIT_X, PARK_X, PARK_Z } from "../src/story/delivery";
import { HERO_GATES, HERO_REST_MS, HERO_SEGS, HERO_TOTAL_MS, heroStateAt } from "../src/story/hero";
import { OUTCOMES, PAID_REST_MS, PAID_TOTAL_MS, paidStateAt } from "../src/story/paid";
import { STOCK_PAD_X, STOCK_REST_MS, STOCK_SHELF_X, STOCK_TOTAL_MS, STOCK_UNITS, stockStateAt } from "../src/story/stock";
import { cursorAt, startOf, totalMs, trapezoid } from "../src/story/timeline";

const sample = (total: number, step = 20): number[] => Array.from({ length: Math.ceil(total / step) }, (_, i) => i * step);

describe("timeline", () => {
  test("cursor walks the segments and loops", () => {
    const segs = [{ name: "a" as const, ms: 100 }, { name: "b" as const, ms: 300 }];
    expect(totalMs(segs)).toBe(400);
    expect(cursorAt(segs, 50)).toMatchObject({ name: "a", t: 0.5, loop: 0 });
    expect(cursorAt(segs, 250)).toMatchObject({ name: "b", t: 0.5, loop: 0 });
    expect(cursorAt(segs, 850)).toMatchObject({ name: "a", t: 0.5, loop: 2 });
    expect(startOf(segs, "b")).toBe(100);
  });

  test("trapezoid runs 0 to 1 without ever going backwards", () => {
    expect(trapezoid(0)).toBe(0);
    expect(trapezoid(1)).toBe(1);
    let last = 0;
    for (let t = 0; t <= 1; t += 0.01) {
      expect(trapezoid(t)).toBeGreaterThanOrEqual(last);
      last = trapezoid(t);
    }
  });
});

describe("hero", () => {
  test("lines confirm in order during the lap and never un-confirm before the reset", () => {
    let done = 0;
    for (const ms of sample(HERO_TOTAL_MS)) {
      const s = heroStateAt(ms);
      const count = s.lines.filter((l) => l === "done").length;
      expect(s.lines.slice(0, count).every((l) => l === "done")).toBe(true);
      expect(count).toBeGreaterThanOrEqual(done);
      done = count;
    }
    expect(done).toBe(HERO_GATES.length);
  });

  test("he only travels while lapping, starts and ends at the front", () => {
    const lapStart = startOf(HERO_SEGS, "lap");
    expect(heroStateAt(lapStart - 1)).toMatchObject({ walk: 0, bubble: "hello" });
    const mid = heroStateAt(lapStart + HERO_SEGS[1]!.ms / 2);
    expect(mid.walk).toBe(1);
    expect(mid.z).toBeLessThan(0);
    const cheer = heroStateAt(startOf(HERO_SEGS, "cheer") + 10);
    expect(cheer).toMatchObject({ walk: 0, bubble: "sold", heading: 0 });
    expect(cheer.x).toBeCloseTo(0, 6);
  });

  test("resting state shows the finished order", () => {
    expect(heroStateAt(HERO_REST_MS).lines).toEqual(["done", "done", "done", "done"]);
  });
});

describe("chat: no chat left unanswered", () => {
  test("every question gets its reply before the next one arrives", () => {
    for (let loop = 0; loop < CHANNELS.length; loop++) {
      const end = chatStateAt((loop + 1) * CHAT_TOTAL_MS - 1);
      expect(end).toMatchObject({ channel: loop, reply: "shown", pending: 0 });
    }
  });

  test("pending is 1 only between the question and the reply", () => {
    for (const ms of sample(CHAT_TOTAL_MS)) {
      const s = chatStateAt(ms);
      expect(s.pending).toBe(s.asked && s.reply !== "shown" ? 1 : 0);
    }
    expect(chatStateAt(CHAT_REST_MS).reply).toBe("shown");
  });

  test("channels rotate WhatsApp, Instagram, Messenger, Telegram", () => {
    expect(CHANNELS).toEqual(["whatsapp", "instagram", "messenger", "telegram"]);
    expect(chatStateAt(CHAT_TOTAL_MS * 5 + 10).channel).toBe(1);
  });
});

describe("stock: never sell what is not in stock", () => {
  test("the count only goes down one unit at a time until the restock", () => {
    let last = STOCK_UNITS;
    const seen = new Set<number>();
    for (const ms of sample(STOCK_TOTAL_MS)) {
      const s = stockStateAt(ms);
      expect(s.onShelf).toBeGreaterThanOrEqual(0);
      if (s.seg !== "restock") expect(last - s.onShelf === 0 || last - s.onShelf === 1).toBe(true);
      last = s.onShelf;
      seen.add(s.onShelf);
    }
    expect([...seen].sort()).toEqual([0, 1, 2, 3]);
    expect(stockStateAt(STOCK_REST_MS).onShelf).toBe(STOCK_UNITS);
  });

  test("a unit leaves the shelf only when Flashi grabs it", () => {
    for (const ms of sample(STOCK_TOTAL_MS)) {
      const s = stockStateAt(ms);
      if (s.carry === "holding" || s.carry === "lowering") expect(s.onShelf).toBe(STOCK_UNITS - s.fetch - 1);
      if (s.carry === "reaching") expect(s.onShelf).toBe(STOCK_UNITS - s.fetch);
    }
  });

  test("two orders for the last unit: the first reserves it, the second waits until the restock", () => {
    let held = false;
    for (const ms of sample(STOCK_TOTAL_MS)) {
      const s = stockStateAt(ms);
      if (s.second === "flag") {
        held = true;
        expect(s.first).toBe("done");
      }
      // The waiting order is never confirmed while the shelf is empty.
      if (s.second === "done") expect(s.onShelf).toBe(STOCK_UNITS);
    }
    expect(held).toBe(true);
    expect(stockStateAt(STOCK_TOTAL_MS - 1).second).toBe("done");
  });

  test("he walks between the shelf and the pad and nowhere else", () => {
    for (const ms of sample(STOCK_TOTAL_MS)) {
      const s = stockStateAt(ms);
      expect(s.x).toBeGreaterThanOrEqual(STOCK_SHELF_X - 1e-9);
      expect(s.x).toBeLessThanOrEqual(STOCK_PAD_X + 1e-9);
      if (s.walk > 0) expect(["toShelf", "toPad"]).toContain(s.seg);
    }
  });
});

describe("paid: never count as paid what the bank does not show", () => {
  test("no verdict before the bank has been searched", () => {
    for (const ms of sample(PAID_TOTAL_MS * OUTCOMES.length)) {
      const s = paidStateAt(ms);
      if (s.settled) {
        expect(s.read).toBe("done");
        expect(s.bank).toBe("done");
      }
      if (s.verdict === "done") expect(s.outcome).toBe("paid");
      if (s.verdict === "flag") expect(s.outcome).not.toBe("paid");
    }
  });

  test("outcomes cycle: paid, short, paid, reused", () => {
    expect(OUTCOMES.map((_, i) => paidStateAt(i * PAID_TOTAL_MS + PAID_REST_MS).outcome)).toEqual(["paid", "short", "paid", "reused"]);
    expect(paidStateAt(PAID_REST_MS)).toMatchObject({ settled: true, verdict: "done" });
    expect(paidStateAt(PAID_TOTAL_MS + PAID_REST_MS).verdict).toBe("flag");
  });

  test("the scan beam only runs while reading and the link only around the bank search", () => {
    for (const ms of sample(PAID_TOTAL_MS)) {
      const s = paidStateAt(ms);
      if (s.scan !== null) expect(s.seg).toBe("read");
      if (s.link > 0) expect(["bank", "verdict"]).toContain(s.seg);
    }
  });
});

describe("delivery: the cash is recorded when the courier collects it", () => {
  test("lines confirm in order: assigned, on the way, collected", () => {
    const rank = { wait: 0, dots: 1, done: 2, flag: 3 } as const;
    for (const ms of sample(DELIVERY_TOTAL_MS)) {
      const s = deliveryStateAt(ms);
      expect(rank[s.assigned]).toBeGreaterThanOrEqual(rank[s.route]);
      expect(rank[s.route]).toBeGreaterThanOrEqual(rank[s.collected]);
      expect([s.assigned, s.route, s.collected]).not.toContain("flag");
    }
  });

  test("nothing is collected before the unit has left with the courier", () => {
    for (const ms of sample(DELIVERY_TOTAL_MS)) {
      const s = deliveryStateAt(ms);
      if (s.seg === "load" || s.seg === "ride" || s.seg === "away") {
        expect(s.collected).toBe("wait");
        expect(s.cash).toBeNull();
      }
      if (s.cash !== null) expect(s.scooter).toBe(false);
    }
  });

  test("the scooter leaves from where it parks and comes back to the same spot", () => {
    const ride = deliveryStateAt(1500);
    expect(ride).toMatchObject({ seg: "ride", scooterX: PARK_X, scooterZ: PARK_Z });
    expect(deliveryStateAt(1500 + 1699).scooterX).toBeCloseTo(EXIT_X, 1);
    const home = deliveryStateAt(DELIVERY_TOTAL_MS - 1);
    expect(home.scooterX).toBeCloseTo(PARK_X, 2);
    expect(home.scooterZ).toBeCloseTo(PARK_Z, 2);
    expect(home.parcel).toBe("new");
    expect(deliveryStateAt(DELIVERY_TOTAL_MS).parcel).toBe("hands");
  });

  test("the scooter never jumps: each 20 ms step moves it less than 12 cm while on stage", () => {
    let last = deliveryStateAt(0);
    for (const ms of sample(DELIVERY_TOTAL_MS)) {
      const s = deliveryStateAt(ms);
      if (s.scooter && last.scooter && s.seg === last.seg) expect(Math.hypot(s.scooterX - last.scooterX, s.scooterZ - last.scooterZ)).toBeLessThan(0.12);
      last = s;
    }
  });

  test("resting state shows the order delivered and collected", () => {
    expect(deliveryStateAt(DELIVERY_REST_MS)).toMatchObject({ assigned: "done", route: "done", collected: "done", seg: "settle" });
  });
});
