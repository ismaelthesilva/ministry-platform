import { listPlans } from "@/server/plans/service";
import { jsonOk } from "@/server/bible/http";

export const dynamic = "force-dynamic";

/** Release 1 is English only. */
export async function GET() {
  return jsonOk({ plans: await listPlans("en") });
}
