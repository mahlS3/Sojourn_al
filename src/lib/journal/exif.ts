/**
 * A small EXIF reader for the fields capture needs: the capture date, its offset, GPS and the camera.
 * It reads the original bytes before any conversion (section 5.2), and works on JPEG and on HEIC,
 * because both carry the same TIFF block after an "Exif\0\0" marker.
 */

export interface ExifInfo {
  dateTimeOriginal?: string; // "YYYY:MM:DD HH:MM:SS"
  dateTimeDigitized?: string;
  offsetOriginal?: string; // "+07:00"
  offsetDigitized?: string;
  offset?: string;
  lat?: number;
  lng?: number;
  model?: string;
}

const MAX_SCAN = 4 * 1024 * 1024;

function findExif(bytes: Uint8Array): number {
  // "Exif\0\0" followed by a TIFF header ("II*\0" or "MM\0*")
  for (let i = 0; i < bytes.length - 10; i++) {
    if (
      bytes[i] === 0x45 && bytes[i + 1] === 0x78 && bytes[i + 2] === 0x69 && bytes[i + 3] === 0x66 &&
      bytes[i + 4] === 0 && bytes[i + 5] === 0
    ) {
      const t = i + 6;
      const ii = bytes[t] === 0x49 && bytes[t + 1] === 0x49 && bytes[t + 2] === 0x2a && bytes[t + 3] === 0;
      const mm = bytes[t] === 0x4d && bytes[t + 1] === 0x4d && bytes[t + 2] === 0 && bytes[t + 3] === 0x2a;
      if (ii || mm) return t;
    }
  }
  return -1;
}

export function readExif(buffer: ArrayBuffer): ExifInfo {
  const head = new Uint8Array(buffer, 0, Math.min(buffer.byteLength, MAX_SCAN));
  let tiff = findExif(head);
  if (tiff < 0 && buffer.byteLength > MAX_SCAN) {
    // HEIC can keep its metadata near the end
    const tailStart = Math.max(0, buffer.byteLength - MAX_SCAN);
    const t = findExif(new Uint8Array(buffer, tailStart));
    if (t >= 0) tiff = tailStart + t;
  }
  if (tiff < 0) return {};
  try {
    return parseTiff(new DataView(buffer), tiff);
  } catch {
    return {};
  }
}

function parseTiff(view: DataView, base: number): ExifInfo {
  const le = view.getUint16(base) === 0x4949;
  const u16 = (o: number) => view.getUint16(base + o, le);
  const u32 = (o: number) => view.getUint32(base + o, le);
  const len = view.byteLength - base;

  const ascii = (off: number, count: number) => {
    let s = "";
    for (let i = 0; i < count && off + i < len; i++) {
      const c = view.getUint8(base + off + i);
      if (c === 0) break;
      s += String.fromCharCode(c);
    }
    return s.trim();
  };

  type Entry = { tag: number; type: number; count: number; valueOff: number };
  const readIfd = (off: number): Entry[] => {
    if (off <= 0 || off + 2 > len) return [];
    const n = u16(off);
    const out: Entry[] = [];
    for (let i = 0; i < n && i < 500; i++) {
      const e = off + 2 + i * 12;
      if (e + 12 > len) break;
      const type = u16(e + 2);
      const count = u32(e + 4);
      const size = ({ 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 } as Record<number, number>)[type] ?? 1;
      const valueOff = size * count > 4 ? u32(e + 8) : e + 8;
      out.push({ tag: u16(e), type, count, valueOff });
    }
    return out;
  };
  const str = (e?: Entry) => (e && e.type === 2 ? ascii(e.valueOff, e.count) : undefined);
  const rationals = (e?: Entry) => {
    if (!e || e.type !== 5) return undefined;
    const vals: number[] = [];
    for (let i = 0; i < e.count; i++) {
      const num = u32(e.valueOff + i * 8);
      const den = u32(e.valueOff + i * 8 + 4);
      vals.push(den ? num / den : 0);
    }
    return vals;
  };

  const info: ExifInfo = {};
  const ifd0 = readIfd(u32(4));
  const byTag = (list: Entry[], tag: number) => list.find((e) => e.tag === tag);
  info.model = str(byTag(ifd0, 0x0110));
  const ifd0Date = str(byTag(ifd0, 0x0132));

  const exifPtr = byTag(ifd0, 0x8769);
  if (exifPtr) {
    const exif = readIfd(u32(exifPtr.valueOff));
    info.dateTimeOriginal = str(byTag(exif, 0x9003));
    info.dateTimeDigitized = str(byTag(exif, 0x9004));
    info.offset = str(byTag(exif, 0x9010));
    info.offsetOriginal = str(byTag(exif, 0x9011));
    info.offsetDigitized = str(byTag(exif, 0x9012));
  }
  if (!info.dateTimeOriginal && !info.dateTimeDigitized && ifd0Date) info.dateTimeDigitized = ifd0Date;

  const gpsPtr = byTag(ifd0, 0x8825);
  if (gpsPtr) {
    const gps = readIfd(u32(gpsPtr.valueOff));
    const latRef = str(byTag(gps, 1));
    const lat = rationals(byTag(gps, 2));
    const lngRef = str(byTag(gps, 3));
    const lng = rationals(byTag(gps, 4));
    if (lat?.length === 3 && lng?.length === 3) {
      let la = lat[0] + lat[1] / 60 + lat[2] / 3600;
      let lo = lng[0] + lng[1] / 60 + lng[2] / 3600;
      if (latRef === "S") la = -la;
      if (lngRef === "W") lo = -lo;
      if (la || lo) {
        info.lat = Math.round(la * 1e6) / 1e6;
        info.lng = Math.round(lo * 1e6) / 1e6;
      }
    }
  }
  return info;
}

/** "2026:12:08 20:27:01" → { date: "2026-12-08", time: "20:27:01" } */
export function exifDateParts(s?: string): { date: string; time: string } | null {
  if (!s) return null;
  const m = /^(\d{4})[:-](\d{2})[:-](\d{2})[ T](\d{2}):(\d{2}):?(\d{2})?/.exec(s);
  if (!m || m[1] === "0000") return null;
  return { date: `${m[1]}-${m[2]}-${m[3]}`, time: `${m[4]}:${m[5]}:${m[6] ?? "00"}` };
}

/**
 * Dates written into file names:
 *   Samsung / Android camera  20261208_202701.jpg, PXL_20261208_202701123.jpg
 *   Screenshots               Screenshot_20261208-202701.png, Screenshot 2026-12-08 at 20.27.01.png
 *   WhatsApp                  IMG-20261208-WA0012.jpg (date only)
 */
export function dateFromFileName(name: string): { date: string; time: string | null } | null {
  const full = /(20\d{2})[-_]?(0[1-9]|1[0-2])[-_]?([0-2]\d|3[01])[ _T-]?(?:at )?([01]\d|2[0-3])[.:_-]?([0-5]\d)[.:_-]?([0-5]\d)/.exec(name);
  if (full) return { date: `${full[1]}-${full[2]}-${full[3]}`, time: `${full[4]}:${full[5]}:${full[6]}` };
  const dateOnly = /(?:IMG|VID|PTT|AUD)-(20\d{2})(0[1-9]|1[0-2])([0-2]\d|3[01])-WA/i.exec(name);
  if (dateOnly) return { date: `${dateOnly[1]}-${dateOnly[2]}-${dateOnly[3]}`, time: null };
  return null;
}
