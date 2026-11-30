/**
 * Where to go after signing in. Only paths inside the Veni app are honoured;
 * everything else (including other sites) falls back to the tracker dashboard.
 */
export function afterSignIn(callbackUrl: unknown): string {
  return typeof callbackUrl === "string" &&
    /^\/bible(\/[\w\-./]*)?$/.test(callbackUrl) &&
    !callbackUrl.includes("..")
    ? callbackUrl
    : "/dashboard";
}
