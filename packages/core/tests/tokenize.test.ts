// packages/core/tests/tokenize.test.ts
// run with: pnpm --filter @schismata/core test

import { describe, expect, it } from "vitest";
import { isSingleSymbol, tokenizeChars } from "../src/simulate/tokenize";

describe("tokenizeChars", () => {
  it("splits into one symbol per character", () => {
    expect(tokenizeChars("0110")).toEqual(["0", "1", "1", "0"]);
  });

  it("returns an empty array for empty input", () => {
    expect(tokenizeChars("")).toEqual([]);
  });

  it("keeps non-BMP characters whole", () => {
    expect(tokenizeChars("a😀b")).toEqual(["a", "😀", "b"]);
  });

  it("treats a space as an ordinary symbol", () => {
    expect(tokenizeChars("a b")).toEqual(["a", " ", "b"]);
  });

  it("normalizes to NFC so precomposed and decomposed forms match", () => {
    expect(tokenizeChars("\u00e9")).toEqual(["\u00e9"]);
    expect(tokenizeChars("e\u0301")).toEqual(["\u00e9"]);
  });

  it("splits combining sequences that have no precomposed form (known limitation)", () => {
    expect(tokenizeChars("q\u0301")).toEqual(["q", "\u0301"]);
  });
});

describe("isSingleSymbol", () => {
  it.each([
    ["a", true],
    ["0", true],
    ["😀", true],
    ["e\u0301", true], // normalizes to a single "é"
    ["", false],
    ["ab", false],
    ["q\u0301", false], // two code points even after normalization
  ])("%j -> %s", (symbol, expected) => {
    expect(isSingleSymbol(symbol)).toBe(expected);
  });
});