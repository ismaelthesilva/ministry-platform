import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { consentChange } from "./consent";
import {
  CONTACT_COLUMNS,
  contactsCsv,
  contactsWhere,
  csvCell,
  isContactable,
} from "./contacts";
import { normalizePhone, profileSchema } from "./schema";

const now = new Date("2026-12-04T12:00:00Z");
const parse = (input: Record<string, unknown>) =>
  profileSchema(now).safeParse({ name: "Ann", ...input });
const errorsOf = (input: Record<string, unknown>) => {
  const r = parse(input);
  return r.success ? [] : r.error.issues.map((i) => String(i.path[0]));
};

describe("profile schema", () => {
  it("works with only a name; empty fields become null", () => {
    const r = parse({ phone: "", country: "", birthYear: "", favVerse: "" });
    expect(r.success).toBe(true);
    if (!r.success) return;
    expect(r.data).toMatchObject({
      name: "Ann",
      phone: null,
      country: null,
      birthYear: null,
      favVerse: null,
      faithBackground: null,
      marketingConsent: false,
    });
  });

  it("requires a name", () => {
    expect(errorsOf({ name: "  " })).toEqual(["name"]);
  });

  it("normalizes valid phones to E.164 and rejects the rest", () => {
    expect(normalizePhone("+64 21 123 4567")).toBe("+64211234567");
    expect(normalizePhone("+55 (11) 91234-5678")).toBe("+5511912345678");
    expect(normalizePhone("0064211234567")).toBe("+64211234567");
    for (const bad of [
      "021 123 4567",
      "+0123456789",
      "+12",
      "abc",
      "+64 21 123 4567 89012345",
    ])
      expect(normalizePhone(bad)).toBeNull();
    expect(parse({ phone: "+64 21 123 4567" })).toMatchObject({
      success: true,
      data: { phone: "+64211234567" },
    });
    expect(errorsOf({ phone: "021 123 4567" })).toEqual(["phone"]);
  });

  it("validates country as ISO 3166-1 alpha-2", () => {
    expect(parse({ country: "nz" })).toMatchObject({
      success: true,
      data: { country: "NZ" },
    });
    expect(errorsOf({ country: "NZL" })).toEqual(["country"]);
    expect(errorsOf({ country: "ZZ" })).toEqual(["country"]);
  });

  it("limits birth year to 13-110 years ago", () => {
    expect(errorsOf({ birthYear: "1990" })).toEqual([]);
    expect(errorsOf({ birthYear: "2013" })).toEqual([]); // 13 this year
    expect(errorsOf({ birthYear: "2014" })).toEqual(["birthYear"]); // 12
    expect(errorsOf({ birthYear: "1915" })).toEqual(["birthYear"]); // 111
    expect(errorsOf({ birthYear: "abc" })).toEqual(["birthYear"]);
  });

  it("accepts only canon book ids", () => {
    expect(errorsOf({ favBook: "JHN" })).toEqual([]);
    expect(errorsOf({ favBook: "John" })).toEqual(["favBook"]);
    expect(errorsOf({ favBook: "XXX" })).toEqual(["favBook"]);
  });

  it("parses the favorite verse with the reference engine", () => {
    expect(parse({ favVerse: "jn 3:16" })).toMatchObject({
      success: true,
      data: { favVerse: "John 3:16" },
    });
    expect(parse({ favVerse: "Rev 21:3-4" })).toMatchObject({
      success: true,
      data: { favVerse: "Revelation 21:3-4" },
    });
    expect(errorsOf({ favVerse: "Hezekiah 3:16" })).toEqual(["favVerse"]);
    expect(errorsOf({ favVerse: "John 99:1" })).toEqual(["favVerse"]);
  });

  it("accepts only the controlled values", () => {
    expect(
      errorsOf({
        faithBackground: "christian",
        howHeard: "church",
        gender: "female",
      })
    ).toEqual([]);
    expect(errorsOf({ faithBackground: "Baptist" })).toEqual([
      "faithBackground",
    ]);
    expect(errorsOf({ howHeard: "radio" })).toEqual(["howHeard"]);
    expect(errorsOf({ denomination: "x".repeat(81) })).toEqual([
      "denomination",
    ]);
  });

  it("reads the consent checkbox", () => {
    expect(parse({ marketingConsent: "on" })).toMatchObject({
      data: { marketingConsent: true },
    });
    expect(parse({})).toMatchObject({ data: { marketingConsent: false } });
  });
});

describe("consentChange", () => {
  const v = "2026-12";
  it("records the time and policy version when granted", () => {
    expect(consentChange(false, true, now, v)).toEqual({
      marketingConsent: true,
      marketingConsentAt: now,
      consentVersion: v,
    });
  });
  it("records the time of withdrawal", () => {
    expect(consentChange(true, false, now, v)).toEqual({
      marketingConsent: false,
      marketingConsentAt: now,
    });
  });
  it("changes nothing when the answer is the same", () => {
    expect(consentChange(true, true, now, v)).toEqual({
      marketingConsent: true,
    });
    expect(consentChange(false, false, now, v)).toEqual({
      marketingConsent: false,
    });
  });
});

describe("contacts export", () => {
  it("has exactly four columns and no profile data", () => {
    expect(CONTACT_COLUMNS).toEqual([
      "email",
      "firstName",
      "country",
      "marketingConsentAt",
    ]);
    const csv = contactsCsv([
      // extra fields must be ignored even if a caller passes them
      {
        email: "a@b.co",
        firstName: "Ann",
        country: "NZ",
        marketingConsentAt: now,
        faithBackground: "christian",
      } as never,
    ]);
    expect(csv).toBe(
      "email,firstName,country,marketingConsentAt\na@b.co,Ann,NZ,2026-12-04T12:00:00.000Z\n"
    );
    expect(csv).not.toContain("christian");
  });
  it("quotes cells and defuses formulas", () => {
    expect(csvCell('Smith, "Jo"')).toBe('"Smith, ""Jo"""');
    expect(csvCell("=HYPERLINK(1)")).toBe("'=HYPERLINK(1)");
  });
});

describe("contacts: members under 18", () => {
  it("are excluded even with consent; unknown age is not", () => {
    expect(isContactable(2008, now)).toBe(false); // may still be 17 in 2026
    expect(isContactable(2013, now)).toBe(false);
    expect(isContactable(2007, now)).toBe(true); // 18 or 19 all year
    expect(isContactable(1980, now)).toBe(true);
    expect(isContactable(null, now)).toBe(true);
  });
  it("builds a query that requires consent and filters by birth year", () => {
    expect(contactsWhere(now)).toEqual({
      marketingConsent: true,
      email: { not: null },
      OR: [{ birthYear: null }, { birthYear: { lte: 2007 } }],
    });
  });
});

describe("account deletion", () => {
  it("every relation to User cascades, so deleting the user removes its rows", () => {
    const schema = readFileSync("prisma/schema.prisma", "utf8");
    const relations = [
      ...schema.matchAll(/^\s+\w+\s+User\??\s+@relation\(([^)]*)\)/gm),
    ];
    expect(relations.length).toBe(8);
    for (const [line, args] of relations) {
      expect(args, line.trim()).toContain("onDelete: Cascade");
    }
  });
});
