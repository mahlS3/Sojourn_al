// Free Unsplash photos (Unsplash License), loaded from Unsplash's image server.
export const PHOTOS = [
  { id: "photo-1621011563377-38ae7ac65701", alt: "A lone figure on a beach at sunset", by: "Sanket Deorukhkar" },
  { id: "photo-1761465064020-dbb7cf562748", alt: "A market set up along train tracks", by: "Jean Carlo Emer" },
  { id: "photo-1603477849227-705c424d1d80", alt: "A palm tree on a white sand beach", by: "Ittemaldiviano" },
  { id: "photo-1488646953014-85cb44e25828", alt: "A camera, a book and a bag laid out for a trip", by: "Annie Spratt" },
  { id: "photo-1759310347910-091a3f3c26e6", alt: "A winding road through a green forest toward a mountain", by: "Mathias Reding" },
  { id: "photo-1603270504031-4344a08b28b6", alt: "A waterfall seen through a train window", by: "Abby Rurenko" },
];
export const src = (id: string) => `https://images.unsplash.com/${id}?w=480&q=70&auto=format&fit=crop`;

/** A template photo as a file, so it can be stored like one of the person's own. */
export async function templatePhotoFile(index: number, name = "cover"): Promise<File | null> {
  const p = PHOTOS[index % PHOTOS.length];
  try {
    const res = await fetch(`https://images.unsplash.com/${p.id}?w=1200&q=75&auto=format&fit=crop`);
    if (res.ok) return new File([await res.blob()], `${name}.jpg`, { type: "image/jpeg" });
  } catch {
    // Offline or blocked: the trip starts without a cover.
  }
  return null;
}
