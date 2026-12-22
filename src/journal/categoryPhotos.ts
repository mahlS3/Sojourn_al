/**
 * A photo behind each category card in the picker (Mahlet, 22 Dec: Pilvento's "Categories" grid).
 * Free Unsplash photos (Unsplash License), served by Unsplash's image server like ./photos.ts.
 * Your own categories have no photo and get the olive card instead.
 */
export const CATEGORY_PHOTOS: Record<string, { id: string; by: string }> = {
  food: { id: "photo-1784037076368-fb4a699076e5", by: "Alexander Kaufmann" },
  activities: {
    id: "photo-1758560762498-69c11c815903",
    by: "Guillaume de Germain",
  },
  stays: { id: "photo-1776876648949-63ccabf63b10", by: "Natacha Missakian" },
  spots: {
    id: "photo-1642355813487-b834a4bd07ed",
    by: "Jose Maria Garcia Garcia",
  },
  nightlife: { id: "photo-1793957737039-8ef90dbdf40b", by: "Matin Huseynzade" },
  nature: { id: "photo-1767601047963-5803e244da78", by: "Jacob Padilla" },
  shopping: { id: "photo-1763530054704-a2216f342310", by: "Rochelle Lee" },
  markets: {
    id: "photo-1775719842668-de7a71ff87ae",
    by: "Alexander Schimmeck",
  },
  daytrips: {
    id: "photo-1740166155036-3e77db8e6e96",
    by: "Micah & Sammie Chaffin",
  },
  events: { id: "photo-1470229722913-7c0e2dbbafd3", by: "Yvette de Wit" },
  wellness: { id: "photo-1600334089648-b0d9d3028eb2", by: "engin akyurt" },
};

export const categoryPhotoSrc = (id: string) =>
  `https://images.unsplash.com/${id}?w=420&q=70&auto=format&fit=crop`;
