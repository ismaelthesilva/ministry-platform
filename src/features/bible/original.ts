import { getBook } from "./canon";

/** Greek for the New Testament, Hebrew for the Old. */
export type OriginalLang = "grc" | "hbo";

export function originalLangOf(book: string): OriginalLang | null {
  const b = getBook(book);
  if (!b) return null;
  return b.testament === "NT" ? "grc" : "hbo";
}

/** "g976" -> "G0976", "h7225g" -> "H7225G". Null if it is not a Strong's number. */
export function normalizeStrongs(input: string): string | null {
  const m = /^([GgHh])0*(\d{1,4})([A-Za-z]?)$/.exec(input.trim());
  if (!m) return null;
  return `${m[1].toUpperCase()}${m[2].padStart(4, "0")}${m[3].toUpperCase()}`;
}

/** "G2424G" -> "G2424": the traditional Strong's number without STEP's suffix. */
export function baseStrongs(strongs: string): string {
  return strongs.replace(/[A-Za-z]$/, (c, i) => (i === 0 ? c : ""));
}

/**
 * Lookup candidates for a Hebrew grammar part. Some codes (adjectives such as
 * "Aamsa") are stored with a leading "H" that the word's own tag omits.
 */
export function morphCandidates(code: string): string[] {
  return /^H/.test(code) ? [code] : [code, `H${code}`];
}

/**
 * STEP Hebrew grammar can describe a word with prefixes: "HR/Ncfsa" is a
 * preposition plus a noun. Each part is looked up on its own, and parts after
 * the first inherit the language letter ("H" Hebrew, "A" Aramaic).
 */
export function morphParts(morph: string, lang: OriginalLang): string[] {
  if (lang === "grc") {
    // Merged words read "P-1NS + G2532": keep the grammar codes, drop Strong's tags.
    const codes = morph
      .split("+")
      .map((p) => p.trim())
      .filter((p) => p && !/^G\d/.test(p));
    return codes.length ? codes : [morph];
  }
  const parts = morph.split("/").filter(Boolean);
  const prefix = /^[HA]/.test(parts[0] ?? "") ? parts[0][0] : "";
  return parts.map((p, i) => (i === 0 || /^[HA]/.test(p) ? p : prefix + p));
}

/** "Function=Noun; Case=Nominative" -> [["Function","Noun"],["Case","Nominative"]]. */
export function expansionPairs(expansion: string): [string, string][] {
  return expansion
    .replace(/\s*\(hence[^)]*\)/g, "")
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const i = s.indexOf("=");
      return (
        i < 0 ? ["", s] : [s.slice(0, i).trim(), s.slice(i + 1).trim()]
      ) as [string, string];
    });
}
