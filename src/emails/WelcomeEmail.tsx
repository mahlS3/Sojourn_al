import { Button, Text } from "@react-email/components";
import { Layout, SITE_URL, styles } from "./brand";

/** Sent once, right after someone joins the waitlist. */
export default function WelcomeEmail({ unsubscribeUrl }: { unsubscribeUrl?: string }) {
  return (
    <Layout unsubscribeUrl={unsubscribeUrl} preview="You're on the list. Here's a little something while you wait.">
      <Text style={styles.hand}>dropped in</Text>
      <Text style={styles.h1}>Welcome to Sojournal</Text>
      <Text style={styles.p}>
        Thank you for joining. Sojournal is a travel journal for every taste: vintage, minimalist, emo, anime, party
        and more. It keeps the small moments of a trip, in the style that feels like you.
      </Text>
      <Text style={styles.p}>
        While the journal is being made, the printable pages and sticker packs are free to download. Print a page,
        stick things in and make it yours.
      </Text>
      <Button href={`${SITE_URL}/templates`} style={styles.button}>
        Get the free pages
      </Button>
      <Text style={{ ...styles.p, marginTop: "24px" }}>
        We&apos;ll write once more, when Sojournal opens. No spam, no pile-up.
      </Text>
      <Text style={{ ...styles.hand, fontSize: "20px", marginBottom: "16px" }}>Mahlet, at Sojournal</Text>
    </Layout>
  );
}
