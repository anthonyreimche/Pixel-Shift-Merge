// Pixel Shift Merge in the interface's language (Safelight 3.2.11, #326). Its
// only text is its Preferences section, which it registers in English and
// Safelight translates under the same keys from the locale files. Every locale
// file translates every key it registers.

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import manifest from "../safelight.json";
import type { DecoderRuntime } from "../src/decoder";
import { activate } from "../src/index";
import { fakeApi } from "./support/fake-api";

const LOCALES = join(dirname(fileURLToPath(import.meta.url)), "..", "locales");
const locale = (code: string): Record<string, string> =>
  JSON.parse(readFileSync(join(LOCALES, `${code}.json`), "utf8"));
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

const runtime: DecoderRuntime = {
  libraw: () => {
    throw new Error("LibRaw isn't started at activation");
  },
  merge: () => Promise.reject(new Error("no merge at activation")),
};

/** Every key it shows: its name and what its Preferences section registers. */
function shownKeys(): string[] {
  const keys = new Set<string>([manifest.name]);
  const rig = fakeApi();
  activate(rig.api, runtime);
  for (const s of rig.settingsSections) {
    if (s.title) keys.add(s.title);
    for (const f of s.fields) {
      keys.add(f.label);
      if (f.hint) keys.add(f.hint);
      if (f.type === "select") for (const o of f.options) keys.add(o.label);
    }
  }
  return [...keys].sort();
}

describe("Pixel Shift Merge in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = readdirSync(LOCALES).map((f) => f.replace(/\.json$/, "")).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("translates every key it registers, in every language, with the same placeholders", () => {
    const keys = shownKeys();
    for (const code of manifest.languages.available) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
      for (const k of keys) expect(table[k], `${code} ${k}`).not.toBe("");
    }
  });

  it("names each frame by its number in every language", () => {
    for (const code of manifest.languages.available) {
      const table = locale(code);
      for (const n of [1, 2, 3, 4]) expect(table[`Frame ${n}`], code).toContain(String(n));
    }
  });
});
