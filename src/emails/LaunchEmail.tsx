import { Button, Text } from "@react-email/components";
import { Layout, SITE_URL, styles } from "./brand";

/**
 * The "we're open" note for everyone on the waitlist. Not sent anywhere yet:
 * send it on launch day (for example with sendLaunchEmail in src/lib/email.ts).
 */
export default function LaunchEmail({ unsubscribeUrl }: { unsubscribeUrl?: string }) {
  return (
    <Layout unsubscribeUrl={unsubscribeUrl} preview="Sojournal is open. Your journal is waiting.">
      <Text style={styles.hand}>it&apos;s open</Text>
      <Text style={styles.h1}>Your journal is ready</Text>
      <Text style={styles.p}>
        You asked us to write when Sojournal opened, so here we are. Start a trip, drop in photos, stickers and notes,
        and pick the style that feels like you.
      </Text>
      <Button href={SITE_URL} style={styles.button}>
        Start your first trip
      </Button>
      <Text style={{ ...styles.p, marginTop: "24px" }}>
        Thank you for waiting with us. We can&apos;t wait to see where you go.
      </Text>
      <Text style={{ ...styles.hand, fontSize: "20px", marginBottom: "16px" }}>Mahlet, at Sojournal</Text>
    </Layout>
  );
}
