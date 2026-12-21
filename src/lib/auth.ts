import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { pool } from "./db";
import { sendPasswordResetEmail } from "./email";

/**
 * Accounts, on the same Supabase Postgres as the live site.
 * The main address is sojournal-studio.vercel.app. The older sojourn-al-studio.vercel.app and
 * sojournal-six.vercel.app forward to it, but stay listed in case one is reached directly. The
 * address is read from each request, limited to the
 * live addresses, this deployment's own Vercel hosts, and localhost for development.
 */
const hostOf = (u?: string) => (u ? u.replace(/^https?:\/\//, "").replace(/\/.*$/, "") : undefined);
const hosts = [
  "sojournal-studio.vercel.app",
  "sojourn-al-studio.vercel.app",
  "sojournal-six.vercel.app",
  hostOf(process.env.BETTER_AUTH_URL),
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
  process.env.VERCEL_URL,
  process.env.VERCEL_BRANCH_URL,
  "localhost:3000",
  "127.0.0.1:3000",
].filter((h): h is string => !!h);

export const auth = betterAuth({
  database: pool,
  baseURL: { allowedHosts: hosts },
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
