import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { pool } from "./db";

/**
 * Better Auth, set up but not used by any page yet.
 * Its tables are created automatically on first use (see src/lib/schema.ts),
 * or by hand with: npm run db:migrate
 * Sign-in pages come later, when the editor and trip capture open.
 */
export const auth = betterAuth({
  database: pool,
  emailAndPassword: { enabled: true },
  plugins: [nextCookies()],
});
