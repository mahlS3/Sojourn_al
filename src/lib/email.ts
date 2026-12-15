import "server-only";
import { Resend } from "resend";
import WelcomeEmail from "@/emails/WelcomeEmail";
import LaunchEmail from "@/emails/LaunchEmail";
import ResetPasswordEmail from "@/emails/ResetPasswordEmail";
import { oneClickUnsubscribeUrl, unsubscribeUrl } from "@/lib/unsubscribe";

/**
 * Email through Resend. Switched off until both are set in Vercel:
 *   RESEND_API_KEY  from resend.com (API keys)
 *   EMAIL_FROM      e.g. "Sojournal <hello@your-domain.com>", on a domain verified in Resend
 * Optional: EMAIL_REPLY_TO, where replies should go.
 * A failed email never breaks a signup: errors are logged and swallowed.
 */
function client() {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return null;
  return { resend: new Resend(key), from, replyTo: process.env.EMAIL_REPLY_TO };
}

export const emailEnabled = () => client() !== null;

type Template = (props: { unsubscribeUrl: string }) => React.ReactElement;

async function send(to: string, subject: string, Email: Template) {
  const c = client();
  if (!c) return { skipped: true as const };
  try {
    // Every email carries its own leave-the-list link, and the headers that let
    // Gmail and Apple Mail show their one-click "Unsubscribe" button.
    const headers = {
      "List-Unsubscribe": `<${oneClickUnsubscribeUrl(to)}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    };
    const react = Email({ unsubscribeUrl: unsubscribeUrl(to) });
    const { data, error } = await c.resend.emails.send({ from: c.from, to, subject, react, replyTo: c.replyTo, headers });
    if (error) console.error("email failed", subject, error.message);
    return { id: data?.id, error: error?.message };
  } catch (err) {
    console.error("email failed", subject, err);
    return { error: String(err) };
  }
}

export function sendWelcomeEmail(to: string) {
  return send(to, "Welcome to Sojournal", WelcomeEmail);
}

/** For launch day. Nothing calls this yet. */
export function sendLaunchEmail(to: string) {
  return send(to, "Sojournal is open", LaunchEmail);
}

/** Account email: no list footer or unsubscribe link, since it's not marketing. */
export async function sendPasswordResetEmail(to: string, url: string) {
  const c = client();
  if (!c) {
    console.warn("password reset asked for, but email isn't set up (RESEND_API_KEY and EMAIL_FROM)");
    return { skipped: true as const };
  }
  try {
    const { data, error } = await c.resend.emails.send({
      from: c.from,
      to,
      subject: "Reset your Sojournal password",
      react: ResetPasswordEmail({ url }),
      replyTo: c.replyTo,
    });
    if (error) console.error("email failed", "reset password", error.message);
    return { id: data?.id, error: error?.message };
  } catch (err) {
    console.error("email failed", "reset password", err);
    return { error: String(err) };
  }
}
