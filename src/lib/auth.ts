import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { LibsqlDialect } from "@libsql/kysely-libsql";
import { dbConfig } from "./db";

/**
 * Better Auth, set up but not used by any page yet.
 * Create its tables once with: npm run db:migrate
 * Sign-in pages come later, when the editor and trip capture open.
 */
export const auth = betterAuth({
  database: { dialect: new LibsqlDialect(dbConfig), type: "sqlite" },
  emailAndPassword: { enabled: true },
  plugins: [nextCookies()],
});
