import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { pool } from "./db";
import { sendPasswordResetEmail } from "./email";

/**
 * Accounts, on the same Supabase Postgres as the live site.
 * Production sets BETTER_AUTH_URL. Previews don't, so there the address is read from each
 * request, limited to this deployment's own Vercel hosts (and localhost for development).
 */
const hosts = [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, "localhost:3000", "127.0.0.1:3000"].filter(
  (h): h is string => !!h,
);

export const auth = betterAuth({
  database: pool,
  baseURL: process.env.BETTER_AUTH_URL ?? { allowedHosts: hosts },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      await sendPasswordResetEmail(user.email, url);
    },
  },
  plugins: [nextCookies()],
});
