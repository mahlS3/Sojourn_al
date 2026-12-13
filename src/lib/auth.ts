import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "./db";

/**
 * Better Auth, set up but not used by any page yet.
 * Create its tables once with: npx @better-auth/cli migrate
 * Sign-in pages come later, when the editor and trip capture open.
 */
export const auth = betterAuth({
  database: getDb(),
  emailAndPassword: { enabled: true },
  plugins: [nextCookies()],
});
