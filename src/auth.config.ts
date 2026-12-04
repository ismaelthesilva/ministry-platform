import { decideAccess } from "@/lib/route-access";

// Edge-compatible config — no PrismaAdapter, no Node.js-only modules.
// Used by the proxy (src/proxy.ts) to verify the JWT session without hitting
// the DB. Which paths need an account is decided in src/lib/route-access.ts.
export const authConfig = {
  pages: {
    signIn: "/login",
    verifyRequest: "/login/verify",
  },
  callbacks: {
    authorized({
      auth,
      request: { nextUrl },
    }: {
      auth: { user?: unknown } | null;
      request: { nextUrl: URL };
    }) {
      const decision = decideAccess(
        nextUrl.pathname,
        nextUrl.search,
        !!auth?.user
      );
      if (decision.type === "unauthorized") {
        return Response.json(
          { error: "Sign in to continue." },
          { status: 401, headers: { "Cache-Control": "private, no-store" } }
        );
      }
      if (decision.type === "redirect") {
        return Response.redirect(new URL(decision.to, nextUrl.origin));
      }
      return true;
    },
  },
  providers: [], // providers added in auth.ts
};
