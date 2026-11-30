import { z } from "zod";
import { PLAN_SLUGS } from "@/features/library/types";

export const planSummarySchema = z.object({
  slug: z.enum(PLAN_SLUGS),
  title: z.string(),
  description: z.string().nullable(),
});
export type PlanSummary = z.infer<typeof planSummarySchema>;

export const planReadingSchema = z.object({
  day: z.number().int().positive(),
  date: z.string(),
  bible: z.string().nullable(),
  author: z.string().nullable(),
  book: z.string().nullable(),
  title: z.string().nullable(),
});
export type PlanReading = z.infer<typeof planReadingSchema>;

export const planSchema = planSummarySchema.extend({
  readings: z.array(planReadingSchema),
});
export type PlanDetail = z.infer<typeof planSchema>;
