import { Button, Text } from "@react-email/components";
import { Layout, styles } from "./brand";

/** Sent when someone asks to reset their Sojournal password. The link works once and expires in an hour. */
export default function ResetPasswordEmail({ url }: { url: string }) {
  return (
    <Layout
      preview="Here's the link to choose a new password."
      footer="You're getting this because someone asked to reset the password for this email on Sojournal. If it wasn't you, ignore this email and nothing changes."
    >
      <Text style={styles.hand}>no worries</Text>
      <Text style={styles.h1}>Choose a new password</Text>
      <Text style={styles.p}>Tap the button to set a new password for your Sojournal account. The link works once, for the next hour.</Text>
      <Button href={url} style={styles.button}>
        Set a new password
      </Button>
      <Text style={{ ...styles.p, marginTop: "24px" }}>If you didn&apos;t ask for this, you can ignore this email. Your password stays the same.</Text>
    </Layout>
  );
}
