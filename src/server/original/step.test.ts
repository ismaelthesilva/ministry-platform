import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import {
  definitionToText,
  parseLexicon,
  parseMorphCodes,
  parseTagnt,
  parseTahot,
} from "./step";

const greek = [
  "Mat.1.1#01=NKO\tΒίβλος (Biblos)\t[The] book\tG0976=N-NSF\tβίβλος=book\tNA28+NA27+Tyn+SBL+WH+Treg+TR+Byz\t\t\tLibro",
  "Mat.1.1#02=K\tΧ (X)\tonly TR\tG1111=N-NSF\tχ=x\tTR+Byz\t\t\t",
  "Mat.15.6{15.5}#02=NKO\tτὸν (ton)\tthe\tG3588=T-ASM\tὁ=the\tNA28+SBL\t\t\t",
].join("\n");

const hebrew = [
  "Gen.1.1#01=L\tבְּ/רֵאשִׁ֖ית\tbe./re.Shit\tin/ beginning\tH9003/{H7225G}\tHR/Ncfsa\t\t\tH7225G\t\t\tH9003=ב=in/{H7225G=רֵאשִׁית=: beginning»first:1_beginning}",
  "Gen.1.1#02=Q(K)\tאחר\tx\ty\t{H1}\tHN\t\t\t\t\t\t{H1=א=x}",
  "Gen.31.55(32.1)#01=L\tוַ/יַּשְׁכֵּ֨ם\tva/i.yash.Kem\tand/ he rose early\tH9001/{H7925}\tHc/Vhw3ms\t\t\t\t\t\t{H7925=שָׁכַם=to rise}",
].join("\n");

describe("STEP parsers", () => {
  it("keeps only SBL Greek words and splits text and transliteration", () => {
    const w = parseTagnt(greek);
    expect(w).toHaveLength(2);
    expect(w[0]).toMatchObject({
      book: "MAT",
      chapter: 1,
      verse: 1,
      position: 1,
      text: "Βίβλος",
      translit: "Biblos",
      strongs: "G0976",
      morph: "N-NSF",
      lemma: "βίβλος",
    });
    expect(w[1]).toMatchObject({ chapter: 15, verse: 6 });
  });

  it("keeps Leningrad Hebrew words and joins prefixes", () => {
    const w = parseTahot(hebrew);
    expect(w).toHaveLength(2);
    expect(w[0]).toMatchObject({
      book: "GEN",
      text: "בְּרֵאשִׁ֖ית",
      gloss: "in beginning",
      strongs: "H7225G",
      lemma: "רֵאשִׁית",
      morph: "HR/Ncfsa",
    });
    expect(w[1]).toMatchObject({ chapter: 31, verse: 55 });
  });

  it("converts definitions to plain text", () => {
    expect(
      definitionToText(
        "<b>book</b><BR /> a roll <ref='Mat.1.1'>Mat.1:1</ref> &amp; more"
      )
    ).toBe("book\n a roll Mat.1:1 & more");
  });

  it("parses lexicon rows by disambiguated Strong's", () => {
    const row = (cols: string[]) => cols.join("\t");
    const e = parseLexicon(
      [
        row([
          "G2424",
          "G2424G =",
          "G2424G",
          "Ἰησοῦς",
          "Iēsous",
          "N:N-M-P",
          "Jesus",
          "<b>x</b>",
        ]),
        row([
          "G2424",
          "G2424I = the Greek of",
          "H3091G",
          "Ἰησοῦς",
          "Iēsous",
          "N:N-M-P",
          "Joshua",
          "y",
        ]),
      ].join("\n")
    );
    expect(e.map((x) => x.strongs)).toEqual(["G2424G", "G2424I"]);
    expect(e[0].definition).toBe("x");
  });

  it("parses morphology expansions", () => {
    const m = parseMorphCodes(
      "N-NSF\tFunction=Noun; Case=Nominative; Number=Singular; Gender=Feminine\nG:A\tadj"
    );
    expect(m).toEqual([
      {
        code: "N-NSF",
        expansion:
          "Function=Noun; Case=Nominative; Number=Singular; Gender=Feminine",
      },
    ]);
  });
});

// Full-data checks, run with STEP_DIR=<folder with the downloaded files>.
const DIR = process.env.STEP_DIR;
describe.skipIf(!DIR)("full STEP data (set STEP_DIR to run)", () => {
  const read = (f: string) => fs.readFileSync(path.join(DIR!, f), "utf8");
  it("Greek NT covers 27 books and every chapter", () => {
    const w = [
      ...parseTagnt(read("tagnt1.txt")),
      ...parseTagnt(read("tagnt2.txt")),
    ];
    expect(new Set(w.map((x) => x.book)).size).toBe(27);
    expect(w.length).toBeGreaterThan(130000);
    expect(w.every((x) => x.strongs && x.morph)).toBe(true);
  });
  it("Hebrew OT covers 39 books", () => {
    const w = ["tahot1.txt", "tahot2.txt", "tahot3.txt", "tahot4.txt"].flatMap(
      (f) => parseTahot(read(f))
    );
    expect(new Set(w.map((x) => x.book)).size).toBe(39);
    expect(w.length).toBeGreaterThan(300000);
  });
  it("lexicons and morphology tables parse", () => {
    expect(parseLexicon(read("tbesg.txt")).length).toBeGreaterThan(5000);
    expect(parseLexicon(read("tbesh.txt")).length).toBeGreaterThan(5000);
    expect(parseMorphCodes(read("tegmc.txt")).length).toBeGreaterThan(1000);
    expect(parseMorphCodes(read("tehmc.txt")).length).toBeGreaterThan(900);
  });
});
