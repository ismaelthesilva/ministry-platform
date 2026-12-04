/**
 * Which URLs need an account. Pure, so the edge proxy and the tests share it.
 * Everything under /bible (the Veni app) and /api/v1/me needs a signed-in
 * member. The Veni Bible Translation site (/venibible), the marketing pages,
 * /login and the password pages stay public.
 */
export const PROTECTED_PREFIXES = ["/bible", "/api/v1/me"] as const;

const under = (path: string, prefix: string) =>
  path === prefix || path.startsWith(`${prefix}/`);

export type RouteDecision =
  | { type: "allow" }
  | { type: "unauthorized" }
  | { type: "redirect"; to: string };

export function decideAccess(
  pathname: string,
  search: string,
  loggedIn: boolean
): RouteDecision {
  if (loggedIn || !PROTECTED_PREFIXES.some((p) => under(pathname, p)))
    return { type: "allow" };
  if (under(pathname, "/api/v1/me")) return { type: "unauthorized" };
  // New visitors are the common case, so they land on the sign-up form.
  const params = new URLSearchParams({
    mode: "register",
    callbackUrl: pathname + search,
  });
  return { type: "redirect", to: `/login?${params}` };
}
