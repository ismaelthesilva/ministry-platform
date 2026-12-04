/**
 * Where to go after signing in. Only paths inside the Veni app are honoured
 * (a query string is allowed, so a search or a reader link survives the
 * sign-in); everything else, including other sites, falls back to the Veni
 * home page.
 */
export function afterSignIn(callbackUrl: unknown): string {
  return typeof callbackUrl === "string" &&
    /^\/bible(\/[\w\-./]*)?(\?[\w\-.=&%+]*)?$/.test(callbackUrl) &&
    !callbackUrl.includes("..")
    ? callbackUrl
    : "/bible";
}
