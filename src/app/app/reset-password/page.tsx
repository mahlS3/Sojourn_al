import type { Metadata } from "next";
import ResetPassword from "./ResetPassword";

export const metadata: Metadata = { title: "New password · Sojournal", robots: { index: false }, referrer: "no-referrer" };

export default function ResetPasswordPage() {
  return <ResetPassword />;
}
