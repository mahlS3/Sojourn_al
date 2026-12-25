/**
 * Reads the text out of a booking PDF on the phone, with Mozilla's PDF.js (pdfjs-dist).
 * Nothing is uploaded. A scanned PDF (a picture of a page) has no text, so it comes back empty
 * and the traveller fills the booking in by hand, with the file still attached.
 */
export async function pdfText(file: File, maxPages = 6): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const doc = await task.promise;
    let out = "";
    for (let i = 1; i <= Math.min(doc.numPages, maxPages); i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      for (const it of content.items) {
        if ("str" in it) out += it.str + (it.hasEOL ? "\n" : " ");
      }
      out += "\n";
    }
    return out.replace(/[ \t]+\n/g, "\n").trim();
  } finally {
    await task.destroy();
  }
}

export const isPdf = (f: File) => f.type === "application/pdf" || /\.pdf$/i.test(f.name);

/** A PDF shared into Sojournal from another app, waiting for the trip's Trip documents page to read it. */
let waiting: File | null = null;
export function holdSharedPdf(f: File) {
  waiting = f;
}
export function takeSharedPdf(): File | null {
  const f = waiting;
  waiting = null;
  return f;
}
