import { Body, Container, Head, Hr, Html, Img, Link, Preview, Section, Text } from "@react-email/components";
import type { ReactNode } from "react";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? process.env.BETTER_AUTH_URL ?? "https://sojournal-studio.vercel.app").replace(/\/$/, "");

export const colors = {
  paper: "#FBF7F0",
  cream: "#F3E6D0",
  navy: "#14253D",
  muted: "#5A6A80",
  red: "#B8322A",
  coral: "#E36A5E",
};

const serif = "Georgia, 'Times New Roman', serif";
const sans = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

export const styles = {
  h1: { fontFamily: serif, fontSize: "34px", lineHeight: "40px", color: colors.navy, margin: "0 0 16px", fontWeight: 500 },
  p: { fontFamily: sans, fontSize: "16px", lineHeight: "26px", color: colors.navy, margin: "0 0 16px" },
  small: { fontFamily: sans, fontSize: "13px", lineHeight: "20px", color: colors.muted, margin: "0" },
  hand: { fontFamily: serif, fontStyle: "italic" as const, fontSize: "18px", color: colors.red, margin: "0 0 4px" },
  button: {
    display: "inline-block",
    backgroundColor: colors.red,
    color: colors.cream,
    fontFamily: sans,
    fontSize: "15px",
    fontWeight: 600,
    textDecoration: "none",
    padding: "14px 26px",
    borderRadius: "999px",
  },
};

/** The shared frame: warm paper, the wordmark, a red ribbon and a navy footer. */
export function Layout({
  preview,
  unsubscribeUrl,
  footer,
  children,
}: {
  preview: string;
  unsubscribeUrl?: string;
  /** Replaces the waitlist footer, for account emails like a password reset. */
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: colors.paper, margin: 0, padding: "32px 0" }}>
        <Container style={{ maxWidth: "560px", margin: "0 auto", backgroundColor: "#ffffff", borderRadius: "20px", overflow: "hidden", border: `1px solid ${colors.cream}` }}>
          <Section style={{ padding: "28px 36px 8px" }}>
            <Text style={{ fontFamily: serif, fontStyle: "italic", fontSize: "26px", color: colors.navy, margin: 0 }}>
              Sojourn<span style={{ color: colors.red }}>al</span>
            </Text>
          </Section>
          <Section style={{ backgroundColor: colors.red, padding: "10px 36px" }}>
            <Text style={{ fontFamily: serif, fontStyle: "italic", fontSize: "15px", color: colors.cream, margin: 0, letterSpacing: "0.5px" }}>
              Vintage · Minimalist · Emo · Anime · Party animal
            </Text>
          </Section>
          <Img src={`${SITE_URL}/images/story/bangkok-sunrise.jpg`} alt="Sunrise over Bangkok" width="560" style={{ display: "block", width: "100%", height: "auto" }} />
          <Section style={{ padding: "32px 36px 12px" }}>{children}</Section>
          <Hr style={{ borderColor: colors.cream, margin: "8px 36px" }} />
          <Section style={{ backgroundColor: colors.navy, padding: "22px 36px" }}>
            {footer ? (
              <Text style={{ ...styles.small, color: colors.cream }}>{footer}</Text>
            ) : (
            <Text style={{ ...styles.small, color: colors.cream }}>
              Made in pursuit of small moments. You&apos;re getting this because you dropped your email in at{" "}
              <Link href={SITE_URL} style={{ color: colors.coral }}>Sojournal</Link>.{" "}
              {unsubscribeUrl ? (
                <Link href={unsubscribeUrl} style={{ color: colors.coral }}>Leave the list</Link>
              ) : (
                "Reply to leave the list"
              )}
              {" "}any time, or read how we look after your email in our{" "}
              <Link href={`${SITE_URL}/privacy`} style={{ color: colors.coral }}>privacy note</Link>.
            </Text>
            )}
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
