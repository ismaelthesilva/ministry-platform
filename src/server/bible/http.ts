import { NextResponse } from "next/server";
import { langSchema } from "./schemas";
import type { Lang } from "@/features/bible";

export const CACHE = "public, s-maxage=3600, stale-while-revalidate=86400";

export function parseLang(value: string): Lang | null {
  const r = langSchema.safeParse(value);
  return r.success ? r.data : null;
}

export function jsonError(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

export function jsonOk<T>(body: T, cache = true) {
  return NextResponse.json(
    body,
    cache ? { headers: { "Cache-Control": CACHE } } : undefined
  );
}
