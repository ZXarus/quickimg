/**
 * Detect the real file type from magic bytes. The browser-supplied MIME type
 * is user-controlled and must never be trusted on its own.
 */
export interface Sniffed {
  mime: string;
  ext: string;
  type: "image" | "audio" | "video" | "zip";
}

const ascii = (b: Uint8Array, start: number, len: number) =>
  String.fromCharCode(...b.slice(start, start + len));

export function sniffMedia(b: Uint8Array): Sniffed | null {
  if (b.length < 12) return null;

  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff)
    return { mime: "image/jpeg", ext: "jpg", type: "image" };

  if (b[0] === 0x89 && ascii(b, 1, 3) === "PNG")
    return { mime: "image/png", ext: "png", type: "image" };

  if (ascii(b, 0, 6) === "GIF87a" || ascii(b, 0, 6) === "GIF89a")
    return { mime: "image/gif", ext: "gif", type: "image" };

  if (ascii(b, 0, 4) === "RIFF") {
    const kind = ascii(b, 8, 4);
    if (kind === "WEBP") return { mime: "image/webp", ext: "webp", type: "image" };
    if (kind === "WAVE") return { mime: "audio/wav", ext: "wav", type: "audio" };
  }

  // MP3: ID3 tag or MPEG frame sync
  if (ascii(b, 0, 3) === "ID3" || (b[0] === 0xff && (b[1]! & 0xe0) === 0xe0))
    return { mime: "audio/mpeg", ext: "mp3", type: "audio" };

  // WebM (EBML header)
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3)
    return { mime: "audio/webm", ext: "webm", type: "audio" };

  if (ascii(b, 0, 4) === "OggS") return { mime: "audio/ogg", ext: "ogg", type: "audio" };

  // MP4 / M4A (Safari voice recordings)
  if (ascii(b, 4, 4) === "ftyp") {
    const brand = ascii(b, 8, 4);
    const videoBrands = ["mp41", "mp42", "isom", "avc1", "M4V ", "M4VP"];
    if (videoBrands.includes(brand)) return { mime: "video/mp4", ext: "mp4", type: "video" };
    return { mime: "audio/mp4", ext: "m4a", type: "audio" };
  }

  // WebM — could be video or audio; default to video (renderer handles both)
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3)
    return { mime: "video/webm", ext: "webm", type: "video" };

  return null;
}
