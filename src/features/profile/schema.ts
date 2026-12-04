import { z } from "zod";
import { BOOKS, parseReference, formatReference } from "@/features/bible";
import {
  COUNTRY_CODES,
  FAITH_BACKGROUNDS,
  GENDERS,
  HOW_HEARD,
} from "./options";

/** "+55 (11) 91234-5678" → "+5511912345678"; null when not E.164. */
export function normalizePhone(value: string): string | null {
  let v = value.replace(/[\s().-]/g, "");
  if (v.startsWith("00")) v = `+${v.slice(2)}`;
  return /^\+[1-9]\d{7,14}$/.test(v) ? v : null;
}

const BOOK_IDS = new Set<string>(BOOKS.map((b) => b.id));

/** Empty strings mean "cleared": they become null. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v ?? null),
    schema.nullable()
  );

const text = (max: number) => z.string().trim().max(max);

export function profileSchema(now: Date = new Date()) {
  const year = now.getUTCFullYear();
  return z.object({
    name: z.string().trim().min(1, "Please enter your name.").max(100),
    firstName: optional(text(60)),
    lastName: optional(text(60)),
    country: optional(
      z
        .string()
        .trim()
        .toUpperCase()
        .refine(
          (c) => COUNTRY_CODES.includes(c),
          "Choose a country from the list."
        )
    ),
    birthYear: optional(
      z.coerce
        .number()
        .int()
        .min(year - 110, "Please check your birth year.")
        .max(year - 13, "Veni is for readers 13 and older.")
    ),
    phone: optional(
      z.string().transform((v, ctx) => {
        const n = normalizePhone(v);
        if (!n) {
          ctx.addIssue({
            code: "custom",
            message: "Use the international format, like +64 21 123 4567.",
          });
          return z.NEVER;
        }
        return n;
      })
    ),
    gender: optional(z.enum(GENDERS)),
    faithBackground: optional(z.enum(FAITH_BACKGROUNDS)),
    denomination: optional(text(80)),
    favBook: optional(
      z.string().refine((b) => BOOK_IDS.has(b), "Choose a book from the list.")
    ),
    favVerse: optional(
      text(60).transform((v, ctx) => {
        const ref = parseReference(v, { lang: "en" });
        if (!ref) {
          ctx.addIssue({
            code: "custom",
            message: "Use a reference like John 3:16.",
          });
          return z.NEVER;
        }
        return formatReference(ref, "en");
      })
    ),
    howHeard: optional(z.enum(HOW_HEARD)),
    marketingConsent: z.preprocess(
      (v) => v === "on" || v === "true" || v === true,
      z.boolean()
    ),
  });
}

export type ProfileInput = z.infer<ReturnType<typeof profileSchema>>;

/** The first message for each field that failed. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}
