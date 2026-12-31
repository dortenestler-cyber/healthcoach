// Serverseitiger JPEG-Bereiniger: prüft Aufbau und Pixelgrenze, entfernt alle Metadaten
// (APP0–APP15 inkl. EXIF/XMP/ICC, Kommentare) und liefert base64 nur mit Bild-Segmenten.
export function cleanJPEG(base64, { maxBytes = 800_000, maxPixels = 4_000_000 } = {}) {
  if (typeof base64 !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) return null;
  const b = Buffer.from(base64, "base64");
  if (b.length < 4 || b.length > maxBytes || b[0] !== 0xff || b[1] !== 0xd8) return null;
  const out = [b.subarray(0, 2)];
  let i = 2, frame = false;
  while (i < b.length) {
    if (b[i] !== 0xff) return null;
    while (b[i] === 0xff) i++;
    const m = b[i++];
    if (m === 0xd9) { out.push(Buffer.from([0xff, 0xd9])); return frame ? Buffer.concat(out).toString("base64") : null; }
    if (m === 0x00 || (m >= 0xd0 && m <= 0xd7) || m === 0x01) return null;
    if (i + 2 > b.length) return null;
    const len = b.readUInt16BE(i);
    if (len < 2 || i + len > b.length) return null;
    const seg = b.subarray(i - 2, i + len);
    if (m === 0xc0 || m === 0xc1 || m === 0xc2) {
      if (len < 8) return null;
      const h = b.readUInt16BE(i + 3), w = b.readUInt16BE(i + 5);
      if (!h || !w || h * w > maxPixels) return null;
      frame = true;
    } else if (m >= 0xc3 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return null; // andere Verfahren
    if (m >= 0xe0 && m <= 0xef || m === 0xfe) { i += len; continue; } // Metadaten verwerfen
    out.push(seg);
    i += len;
    if (m === 0xda) {
      // Bilddaten bis zum nächsten echten Marker unverändert übernehmen
      let j = i;
      while (j < b.length - 1 && !(b[j] === 0xff && b[j + 1] !== 0x00 && !(b[j + 1] >= 0xd0 && b[j + 1] <= 0xd7))) j++;
      if (j >= b.length - 1) return null;
      out.push(b.subarray(i, j));
      i = j;
    }
  }
  return null;
}
