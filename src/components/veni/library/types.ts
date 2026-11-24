import type { LiteratureGroup } from "@/features/bible";

/** A book as the home screen needs it: plain data, safe to pass to a client component. */
export interface LibraryBook {
  id: string;
  order: number;
  slug: string;
  name: string;
  abbr: string;
  testament: "OT" | "NT";
  chapters: number;
  group: LiteratureGroup;
  secondary?: LiteratureGroup;
  /** False until the book has published chapters. */
  available: boolean;
}

export type LibraryView = "canonical" | "type";
