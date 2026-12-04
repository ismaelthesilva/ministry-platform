import NextAuth from "next-auth";
import { authConfig } from "./auth.config";

// Edge-safe: only the JWT is checked here. The `authorized` callback in
// auth.config.ts redirects /bible/** to sign-up and answers 401 on /api/v1/me/**.
// @ts-expect-error — next-auth v5 beta default import not callable under TS 5.9 + moduleResolution:bundler
const { auth } = NextAuth(authConfig);

export const proxy = auth;

export const config = {
  // Skip Next internals, static files and images.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpe?g|gif|svg|webp|avif|ico|css|js|map|txt|xml|woff2?|ttf|json)$).*)",
  ],
};
