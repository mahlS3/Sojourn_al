// Source of src/app/opengraph-image.png. To change the home link preview, copy this back to
// src/app/opengraph-image.tsx, run the site, save /opengraph-image as that PNG, and move it back here.
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt = "Sojournal: a travel journal for every taste, over a sunrise in Bangkok";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The link preview for the home page, built once at build time. */
export default async function Image() {
  const photo = await readFile(join(process.cwd(), "public/images/story/bangkok-sunrise.jpg"));
  const src = `data:image/jpeg;base64,${photo.toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#FBF7F0" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" width={560} height={630} style={{ width: 560, height: 630, objectFit: "cover" }} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 64px" }}>
          <div style={{ display: "flex", fontSize: 96, color: "#14253D", fontStyle: "italic", letterSpacing: 0 }}>
            <span>Sojourn</span>
            <span style={{ color: "#B8322A", marginLeft: -5 }}>al</span>
          </div>
          <div style={{ marginTop: 18, fontSize: 40, lineHeight: 1.2, color: "#14253D" }}>A travel journal for every taste</div>
          <div style={{ marginTop: 28, display: "flex", padding: "10px 22px", borderRadius: 999, background: "#B8322A", color: "#F3E6D0", fontSize: 26, alignSelf: "flex-start" }}>
            Free printable pages &amp; stickers
          </div>
          <div style={{ marginTop: 40, fontSize: 24, color: "#5A6A80" }}>Vintage · Minimalist · Emo · Anime · Party</div>
        </div>
      </div>
    ),
    size,
  );
}
