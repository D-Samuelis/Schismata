// packages/core/src/simulate/tokenize.ts

/**
 * Splits input text into DFA symbols: one symbol per Unicode code point
 * (JFLAP convention: every alphabet symbol is a single character).
 *
 * - The text is NFC-normalized first, so "é" typed precomposed or as "e" plus a
 *   combining accent gives the same symbol. Alphabet symbols must be
 *   NFC-normalized too, otherwise they will never match the input.
 * - Splitting is by code point, so characters outside the BMP (emoji) stay whole.
 * - Whitespace is not special: a space is a symbol like any other.
 * - Grapheme clusters are not kept together: a base letter plus a combining mark
 *   with no precomposed form becomes two symbols.
 *
 * @param input - The raw input text.
 * @returns The symbols of the input, in order.
 */
export function tokenizeChars(input: string): string[] {
  return Array.from(input.normalize("NFC"));
}

/**
 * Checks if a string is a single character (code point) after NFC normalization.
 * @param symbol - The candidate alphabet symbol.
 * @returns `true` if the symbol is a single character, `false` otherwise.
 */
export function isSingleSymbol(symbol: string): boolean {
  return Array.from(symbol.normalize("NFC")).length === 1;
}