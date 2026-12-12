// The project icon and the top bar (landing-corety T31, L35): the "¡Vendió!" tiger-robot face in lime line art on a dark rounded square.
// It is the favicon, the header mark and a 1000x1000 PNG export.
import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { Logo } from "../src/atoms/Logo";
import { App } from "../src/App";

const root = join(import.meta.dir, "..");
const favicon = readFileSync(join(root, "public", "favicon.svg"), "utf8");
const png = join(root, "public", "brand", "chatgold-icon-1000.png");
const groupOf = (id: string) => favicon.match(new RegExp(`<g id="${id}"[^>]*>([\\s\\S]*?)</g>`))![1]!;

describe("the project icon (L35 T31)", () => {
  test("the favicon is the ¡Vendió! face in lime on a dark rounded square, not the old G tile", () => {
    expect(favicon).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 512 512">/);
    expect(favicon).toMatch(/<rect width="512" height="512" rx="\d+" fill="#0f1419"\/>/);
    expect(favicon).toContain('stroke="#b8f048"');
    expect(favicon).not.toContain("<text");
    expect(favicon).not.toContain(">G<");
    for (const part of ["ear-left", "ear-right", "side-left", "side-right", "head", "forehead", "eye-left", "eye-right", "smile"]) {
      expect(favicon, part).toContain(`<g id="${part}"`);
    }
  });

  test("the icon is shapes only: no style attributes and no font (the page's CSP is style-src 'self')", () => {
    expect(favicon).not.toMatch(/\sstyle=/);
    expect(favicon).not.toContain("font-family");
  });

  test("the forehead is three lines, the eyes are $ signs, the smile is one curve", () => {
    expect(groupOf("forehead").match(/<path /g)).toHaveLength(3);
    expect(groupOf("eye-left").match(/<path /g)).toHaveLength(2); // the S and its bar
    expect(groupOf("eye-right").match(/<path /g)).toHaveLength(2);
    expect(groupOf("smile").match(/<path /g)).toHaveLength(1);
  });

  test("the top bar's mark is the icon itself (an image of the favicon), not the G tile", () => {
    const logo = renderToString(createElement(Logo));
    expect(logo).toMatch(/<img class="logo-mark" src="\/favicon\.svg" width="40" height="40" alt=""\/>/);
    expect(logo).not.toContain(">G<");
    expect(renderToString(createElement(App, { initialLang: "es" }))).toContain('src="/favicon.svg"');
  });

  test("a 1000x1000 PNG export of the icon is in public/brand, so the build copies it", () => {
    expect(existsSync(png)).toBe(true);
    const bytes = readFileSync(png);
    expect([...bytes.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(bytes.subarray(12, 16).toString("latin1")).toBe("IHDR");
    expect(bytes.readUInt32BE(16)).toBe(1000);
    expect(bytes.readUInt32BE(20)).toBe(1000);
  });
});
