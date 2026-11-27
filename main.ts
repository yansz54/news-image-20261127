// The Friday Wire — Friday 27 November 2026.
// Node 22, standard library only, no network. Draws one 1024x1024 PNG of the
// day's world news to /output/entry.png (or $MAKEFUN_OUTPUT_DIR).
// Hero photo: hero.png in the repository (Test cricket at Hagley Oval,
// Christchurch, generated for this entry). If it cannot be found or decoded,
// a procedural skyline is drawn instead, so the program never crashes and
// always writes a valid PNG.
// Every story was date-checked as 27 November 2026; see stories.md.
import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const W = 1024;
const H = 1024;

// ---------- palette ----------
const PAPER: RGB = [247, 243, 232];
const INK: RGB = [26, 26, 26];
const RED: RGB = [179, 38, 30];
const NAVY: RGB = [31, 58, 95];
const LAND: RGB = [46, 74, 107];
const GREY: RGB = [107, 107, 107];
const RULE: RGB = [201, 194, 176];
const WHITE: RGB = [255, 255, 255];
const DARK: RGB = [24, 24, 24];

type RGB = [number, number, number];

// ---------- CRC32 (PNG chunks) ----------
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 4, "ascii");
  data.copy(out, 8);
  const crcBuf = Buffer.concat([Buffer.from(type, "ascii"), data]);
  out.writeUInt32BE(crc32(crcBuf), 8 + data.length);
  return out;
}

// ---------- PNG decode (8-bit, non-interlaced; colour types 0,2,3,4,6) ----------
interface DecodedPng { w: number; h: number; rgb: Buffer }
function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}
function decodePng(buf: Buffer): DecodedPng {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < 8; i++) if (buf[i] !== sig[i]) throw new Error("not a PNG");
  let off = 8;
  let w = 0, h = 0, bitDepth = 0, colorType = 0, interlace = 0;
  let palette: Buffer | null = null;
  const idat: Buffer[] = [];
  while (off + 8 <= buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString("ascii", off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") {
      w = data.readUInt32BE(0); h = data.readUInt32BE(4);
      bitDepth = data[8]; colorType = data[9]; interlace = data[12];
    } else if (type === "PLTE") {
      palette = Buffer.from(data);
    } else if (type === "IDAT") {
      idat.push(Buffer.from(data));
    } else if (type === "IEND") {
      break;
    }
    off += 12 + len;
  }
  if (!w || !h) throw new Error("no IHDR");
  if (bitDepth !== 8) throw new Error("only 8-bit PNG supported");
  if (interlace !== 0) throw new Error("interlaced PNG not supported");
  const bpp = colorType === 0 ? 1 : colorType === 2 ? 3 : colorType === 3 ? 1
    : colorType === 4 ? 2 : colorType === 6 ? 4 : 0;
  if (!bpp) throw new Error("unsupported colour type " + colorType);
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * bpp;
  if (raw.length < h * (stride + 1)) throw new Error("short IDAT");
  const px = Buffer.alloc(w * h * bpp);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    const row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const out = px.subarray(y * stride, (y + 1) * stride);
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? out[i - bpp] : 0;
      const b = prev[i];
      const c = i >= bpp ? prev[i - bpp] : 0;
      const v = row[i];
      let r: number;
      if (f === 0) r = v;
      else if (f === 1) r = v + a;
      else if (f === 2) r = v + b;
      else if (f === 3) r = v + ((a + b) >> 1);
      else if (f === 4) r = v + paeth(a, b, c);
      else throw new Error("bad filter " + f);
      out[i] = r & 0xff;
    }
    prev = Buffer.from(out);
  }
  const rgb = Buffer.alloc(w * h * 3);
  for (let i = 0; i < w * h; i++) {
    if (colorType === 2) {
      rgb[i * 3] = px[i * 3]; rgb[i * 3 + 1] = px[i * 3 + 1]; rgb[i * 3 + 2] = px[i * 3 + 2];
    } else if (colorType === 6) {
      rgb[i * 3] = px[i * 4]; rgb[i * 3 + 1] = px[i * 4 + 1]; rgb[i * 3 + 2] = px[i * 4 + 2];
    } else if (colorType === 0) {
      rgb[i * 3] = px[i]; rgb[i * 3 + 1] = px[i]; rgb[i * 3 + 2] = px[i];
    } else if (colorType === 4) {
      rgb[i * 3] = px[i * 2]; rgb[i * 3 + 1] = px[i * 2]; rgb[i * 3 + 2] = px[i * 2];
    } else if (colorType === 3 && palette) {
      const idx = px[i] * 3;
      rgb[i * 3] = palette[idx]; rgb[i * 3 + 1] = palette[idx + 1]; rgb[i * 3 + 2] = palette[idx + 2];
    }
  }
  return { w, h, rgb };
}

// ---------- PNG encode (8-bit RGB, per-row best filter) ----------
function encodePng(w: number, h: number, rgb: Buffer): Buffer {
  const stride = w * 3;
  const raw = Buffer.alloc(h * (stride + 1));
  const zero = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const row = rgb.subarray(y * stride, (y + 1) * stride);
    const prev = y === 0 ? zero : rgb.subarray((y - 1) * stride, y * stride);
    let best: Buffer | null = null;
    let bestScore = Infinity;
    for (let f = 0; f <= 4; f++) {
      const out = Buffer.alloc(stride);
      let score = 0;
      for (let i = 0; i < stride; i++) {
        const a = i >= 3 ? row[i - 3] : 0;
        const b = prev[i];
        const c = i >= 3 ? prev[i - 3] : 0;
        let pred = 0;
        if (f === 1) pred = a;
        else if (f === 2) pred = b;
        else if (f === 3) pred = (a + b) >> 1;
        else if (f === 4) pred = paeth(a, b, c);
        const d = (row[i] - pred) & 0xff;
        out[i] = d;
        score += d < 128 ? d : 256 - d;
      }
      if (score < bestScore) { bestScore = score; best = out; (best as unknown as { f: number }).f = f; }
    }
    const fb = (best as unknown as { f: number }).f;
    raw[y * (stride + 1)] = fb;
    (best as Buffer).copy(raw, y * (stride + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- 5x7 bitmap font (each glyph: 7 rows, 5 bits, bit 4 = left pixel) ----------
const FONT: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  a: [0, 0, 14, 1, 15, 17, 15], b: [16, 16, 30, 17, 17, 17, 30],
  c: [0, 0, 14, 17, 16, 17, 14], d: [1, 1, 15, 17, 17, 17, 15],
  e: [0, 0, 14, 17, 31, 16, 14], f: [6, 9, 8, 30, 8, 8, 8],
  g: [0, 15, 17, 17, 15, 1, 14], h: [16, 16, 30, 17, 17, 17, 17],
  i: [4, 0, 12, 4, 4, 4, 14], j: [2, 0, 6, 2, 2, 2, 12],
  k: [16, 16, 18, 20, 24, 20, 18], l: [12, 4, 4, 4, 4, 4, 14],
  m: [0, 0, 26, 21, 21, 21, 21], n: [0, 0, 30, 17, 17, 17, 17],
  o: [0, 0, 14, 17, 17, 17, 14], p: [0, 0, 30, 17, 30, 16, 16],
  q: [0, 0, 15, 17, 15, 1, 1], r: [0, 0, 22, 25, 16, 16, 16],
  s: [0, 0, 15, 16, 14, 1, 30], t: [8, 8, 28, 8, 8, 9, 6],
  u: [0, 0, 17, 17, 17, 19, 13], v: [0, 0, 17, 17, 17, 10, 4],
  w: [0, 0, 17, 21, 21, 21, 10], x: [0, 0, 17, 10, 4, 10, 17],
  y: [0, 0, 17, 17, 15, 1, 14], z: [0, 0, 31, 2, 4, 8, 31],
  "0": [14, 17, 19, 21, 25, 17, 14], "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 6, 8, 16, 31], "3": [31, 2, 4, 2, 1, 17, 14],
  "4": [2, 6, 10, 18, 31, 2, 2], "5": [31, 16, 30, 1, 1, 17, 14],
  "6": [6, 8, 16, 30, 17, 17, 14], "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14], "9": [14, 17, 17, 15, 1, 2, 12],
  " ": [0, 0, 0, 0, 0, 0, 0], ".": [0, 0, 0, 0, 0, 12, 12],
  ",": [0, 0, 0, 0, 12, 4, 8], ":": [0, 12, 12, 0, 12, 12, 0],
  ";": [0, 12, 12, 0, 12, 4, 8], "!": [4, 4, 4, 4, 4, 0, 4],
  "?": [14, 17, 1, 6, 4, 0, 4], "'": [4, 4, 8, 0, 0, 0, 0],
  '"': [10, 10, 0, 0, 0, 0, 0], "-": [0, 0, 0, 14, 0, 0, 0],
  "—": [0, 0, 0, 31, 0, 0, 0], "(": [2, 4, 8, 8, 8, 4, 2],
  ")": [8, 4, 2, 2, 2, 4, 8], "/": [1, 2, 2, 4, 8, 8, 16],
  "&": [12, 18, 20, 8, 21, 18, 13], "%": [25, 26, 2, 4, 8, 11, 19],
  "$": [4, 15, 20, 14, 5, 30, 4], "#": [10, 10, 31, 10, 31, 10, 10],
  "@": [14, 17, 23, 21, 22, 16, 14], "+": [0, 4, 4, 31, 4, 4, 0],
  "*": [0, 21, 14, 31, 14, 21, 0], "=": [0, 0, 31, 0, 31, 0, 0],
  "<": [2, 4, 8, 16, 8, 4, 2], ">": [8, 4, 2, 1, 2, 4, 8],
  "[": [14, 8, 8, 8, 8, 8, 14], "]": [14, 2, 2, 2, 2, 2, 14],
  _: [0, 0, 0, 0, 0, 0, 31], "|": [4, 4, 4, 4, 4, 4, 4],
  "\\": [16, 8, 8, 4, 2, 2, 1], "`": [4, 8, 0, 0, 0, 0, 0],
  "~": [0, 0, 9, 22, 0, 0, 0], "^": [4, 10, 0, 0, 0, 0, 0],
  "{": [6, 8, 8, 28, 8, 8, 6], "}": [12, 2, 2, 7, 2, 2, 12],
  "•": [0, 0, 12, 12, 0, 0, 0], "°": [4, 10, 4, 0, 0, 0, 0],
  "×": [0, 17, 10, 4, 10, 17, 0],
};
const BLANK = [0, 0, 0, 0, 0, 0, 0];
function normText(s: string): string {
  return s
    .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/–/g, "-")
    .replace(/…/g, "...").replace(/é/g, "e").replace(/ñ/g, "n")
    .replace(/ç/g, "c").replace(/ü/g, "u").replace(/ö/g, "o").replace(/ä/g, "a");
}
function textWidth(s: string, scale: number): number {
  const t = normText(s);
  return t.length === 0 ? 0 : t.length * 6 * scale - scale;
}

// ---------- canvas ----------
class Canvas {
  buf: Buffer;
  w: number;
  h: number;
  constructor(w: number, h: number, bg: RGB) {
    this.w = w;
    this.h = h;
    this.buf = Buffer.alloc(w * h * 3);
    for (let i = 0; i < w * h; i++) {
      this.buf[i * 3] = bg[0]; this.buf[i * 3 + 1] = bg[1]; this.buf[i * 3 + 2] = bg[2];
    }
  }
  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 3;
    this.buf[i] = c[0]; this.buf[i + 1] = c[1]; this.buf[i + 2] = c[2];
  }
  rect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) this.set(xx, yy, c);
  }
  disc(cx: number, cy: number, r: number, c: RGB): void {
    for (let yy = cy - r; yy <= cy + r; yy++)
      for (let xx = cx - r; xx <= cx + r; xx++) {
        const dx = xx - cx, dy = yy - cy;
        if (dx * dx + dy * dy <= r * r) this.set(xx, yy, c);
      }
  }
  blit(src: DecodedPng, sx: number, sy: number, sw: number, sh: number,
    dx: number, dy: number, dw: number, dh: number): void {
    for (let yy = 0; yy < dh; yy++) {
      const syy = sy + Math.floor((yy * sh) / dh);
      for (let xx = 0; xx < dw; xx++) {
        const sxx = sx + Math.floor((xx * sw) / dw);
        const si = (syy * src.w + sxx) * 3;
        this.set(dx + xx, dy + yy, [src.rgb[si], src.rgb[si + 1], src.rgb[si + 2]]);
      }
    }
  }
  text(x: number, y: number, s: string, scale: number, c: RGB): void {
    const t = normText(s);
    let cx = x;
    for (const ch of t) {
      const g = FONT[ch] ?? BLANK;
      for (let r = 0; r < 7; r++) {
        const row = g[r];
        for (let col = 0; col < 5; col++) {
          if (row & (16 >> col)) {
            this.rect(cx + col * scale, y + r * scale, scale, scale, c);
          }
        }
      }
      cx += 6 * scale;
    }
  }
  textCenter(cx: number, y: number, s: string, scale: number, c: RGB): void {
    this.text(cx - Math.floor(textWidth(s, scale) / 2), y, s, scale, c);
  }
}
function wrap(text: string, maxChars: number): string[] {
  const words = normText(text).split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const wd of words) {
    if (cur === "") cur = wd;
    else if (cur.length + 1 + wd.length <= maxChars) cur += " " + wd;
    else { lines.push(cur); cur = wd; }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

// ---------- world map (48 x 24 grid, rough continents) ----------
const MAP_ROWS: string[] = [
  "   ########                #############     ",
  "  ########### ##       ####  ################## ",
  "  ########### ##       ##### ################## ",
  "   #########         #####  ################  ",
  "   #########          ####  ##############   ",
  "    #######           ###   ############    ",
  "     #####            ####  #########      ",
  "      ###            ######  #######       ",
  "       ##            ######   #####        ",
  "          ####        #####   ######         ",
  "           ###         ####    ####          ",
  "           ###         ###     ##           ",
  "           ##          ###                     ",
  "           ##          ##                      ",
  "            #          #                       ",
  "                                       #####   ",
  "                                       ######  ",
  "                                        #### # ",
  "                                              #  ",
  "", "", "", "", "",
];
// dot: story number, grid col, grid row, label dx, label dy
const MAP_DOTS: [number, number, number, number, number][] = [
  [1, 45, 17, -14, -9], [2, 41, 15, 7, -3], [3, 40, 3, 7, -9],
  [4, 38, 5, 7, -3], [5, 35, 9, 7, -9], [6, 33, 10, -14, 6],
  [7, 31, 7, 7, -9], [8, 32, 11, 7, 3], [9, 22, 3, 7, -9],
  [10, 20, 4, -14, 3], [11, 23, 14, 7, -3], [12, 8, 5, 7, -9],
];
const MAP_LEGEND: string[][] = [
  ["1 Wellington", "2 Sydney", "3 Tokyo", "4 Okinawa", "5 Manila", "6 Seremban"],
  ["7 New Delhi", "8 Colombo", "9 London", "10 Madrid", "11 Ekurhuleni", "12 New York"],
];

// ---------- stories (41, all date-checked 27 Nov 2026) ----------
interface Story { n: number; head: string; body: string }
const STORIES: Story[] = [
  { n: 1, head: "NZ FINAL COUNT DECIDES GOVT",
    body: "Final results land today; the coalition holds a slim 67 of 131 as special votes are counted. (1News)" },
  { n: 2, head: "AUSTRALIA LOCKS IN GAS FOR HOME",
    body: "Parliament passes the LNG law: exporters set aside up to 20% for home use from 2028. (Reuters)" },
  { n: 3, head: "TEST BEGINS IN CHRISTCHURCH",
    body: "India vs NZ, 2nd Test, 11 a.m. at Hagley Oval; India chase a first series win in NZ in 17 years (Reuters)" },
  { n: 4, head: "BRAR HANDED TEST DEBUT",
    body: "Gurnoor Brar makes his Test debut for India in Christchurch. (Sportstar)" },
  { n: 5, head: "BLACK FRIDAY? CHECK THE PRICE",
    body: "One in three NZ retailers hike prices first; half of tracked goods were cheaper before. (Consumer NZ)" },
  { n: 6, head: "BARRETT TO LEAD ALL BLACKS",
    body: "Geordie Barrett captains the All Blacks for the first time on Sunday vs England. (ZB)" },
  { n: 7, head: "ENGLISH CURRICULUM ON HOLD",
    body: "The new secondary English curriculum is paused until a new government is formed, the ministry says. (ZB)" },
  { n: 8, head: "LICENCE WAITS HIT 80 DAYS",
    body: "Wait times for driver licence tests stretch to 80 days in some areas as demand outruns examiners. (ZB)" },
  { n: 9, head: "SOLOMONS DEAL FACES ITS TEST",
    body: "The Solomons-Australia security deal faces a test in Honiara as China weighs its next move. (PMN News)" },
  { n: 10, head: "FIJI CRAB FIND RAISES ALARM",
    body: "A boy crab-hunter's find puts Fiji's coastal towns on alert; officials urge fast reporting. (PMN)" },
  { n: 11, head: "OKINAWA DELUGE: 79.5MM IN AN HOUR",
    body: "A linear rainband drenches Okinawa; Higashi records 79.5 mm in one hour, evacuations ordered. (NHK)" },
  { n: 12, head: "TOKYO INFLATION STUCK AT 2.8%",
    body: "Tokyo CPI holds at 2.8% in November, keeping pressure on the Bank of Japan. (FinScans)" },
  { n: 13, head: "BOJ HAWK HINTS DECEMBER HIKE",
    body: "BOJ's Tamura hints the Dec 17-18 meeting could lift rates from 1.25% toward near 2%. (Nikkei)" },
  { n: 14, head: "PEACH LEAK HITS 9.44M FLIERS",
    body: "Peach Aviation says a contractor leak exposed up to 9.44m customer names, 2019-2023. (Jiji)" },
  { n: 15, head: "MITSUI APP LEAK: 3.119M RECORDS",
    body: "Mitsui Fudosan says an app leak exposed 3.119m user records; the service is suspended. (Jiji)" },
  { n: 16, head: "JAXA SHOWS MOON ROVER",
    body: "JAXA shows the LUPEX moon rover test model in Chofu; the India mission is set for fiscal 2028. (JAXA)" },
  { n: 17, head: "ANIME TOPS 4 TRILLION YEN",
    body: "Japan's anime market hits JPY 4.45 trillion in 2025, passing 4 trillion for the first time. (Kyodo)" },
  { n: 18, head: "NAGOYA'S 10,000-SEAT ARENA",
    body: "Mitsui Fudosan will open the 10,000-seat LaLa arena NAGOYA in January 2028. (Nikkei)" },
  { n: 19, head: "CHINA'S DRONES RESHAPE ARMIES",
    body: "China's drones are reshaping Asia's militaries as cheap uncrewed systems spread. (Mint)" },
  { n: 20, head: "ASIA'S BIG BET ON NVIDIA",
    body: "Asia made a big AI bet on Nvidia; as its fortunes swing, the region's AI plans face a reckoning. (BBC)" },
  { n: 21, head: "SC: JUDGE MUST SIT ON PMLA BENCH",
    body: "The Supreme Court rules a judicial member must sit to confirm a PMLA attachment. (Times of India)" },
  { n: 22, head: "SC QUASHES ANAND MOHAN RELEASE",
    body: "The Supreme Court calls the Bihar move illegal and quashes ex-MP Anand Mohan's early release. (TOI)" },
  { n: 23, head: "CABINET CLEARS RS 11,000 CRORE PLAN",
    body: "The Cabinet approves a Rs 11,000 crore scheme to boost home-grown construction gear. (News On AIR)" },
  { n: 24, head: "GST CUTS GO AUTOMATIC DEC 1",
    body: "GST registration cancellations go automatic from 1 December, the government says. (Mint)" },
  { n: 25, head: "PARLIAMENT SITS FROM NOV 30",
    body: "Parliament sits from Nov 30; delimitation and the women's quota are on the cards. (Print)" },
  { n: 26, head: "CONGRESS: FIGHT ON FOR 2/3RDS",
    body: "Congress: the Modi govt hopes for a 'super-tainted' two-thirds majority. (NIE)" },
  { n: 27, head: "KASHMIR CLERICS SPLIT",
    body: "Kashmir clerics split over Vande Mataram as the anthem row reaches the Valley. (TOI)" },
  { n: 28, head: "HC VOIDS UP BJP MLA'S ELECTION",
    body: "The High Court sets aside a UP BJP legislator's election over nomination anomalies. (Rediff)" },
  { n: 29, head: "COLOMBO CONCLAVE BACKS PEACE",
    body: "The Colombo Security Conclave reaffirms its commitment to regional peace. (TOI)" },
  { n: 30, head: "FISHERS ASK SC TO STOP RECLAMATION",
    body: "Fishers ask the Supreme Court chief to stop the Manila Bay reclamation. (Manila Bulletin)" },
  { n: 31, head: "PH FIRST IN ASEAN ON TOKYO PACT",
    body: "The Philippines is the first ASEAN country to join the Tokyo Convention. (Manila Bulletin)" },
  { n: 32, head: "SENATE CLEARS OVP BUDGET IN A MINUTE",
    body: "The Senate approves the OVP 2027 budget in under a minute; VP Sara attends. (Manila Bulletin)" },
  { n: 33, head: "AID GOES ON AS FUEL PRICES FALL",
    body: "The Palace says government aid will continue despite consecutive fuel price cuts. (Manila Bulletin)" },
  { n: 34, head: "MANILA WON'T BLOCK SALEX",
    body: "Manila says it will not object to the SALEX project. (Manila Bulletin)" },
  { n: 35, head: "FIBA QUALIFIERS TIP OFF IN SEREMBAN",
    body: "Asian Qualifiers, Window 5: NZ vs Jordan, Australia vs Iran, Philippines vs Syria in Seremban. (FIBA)" },
  { n: 36, head: "RUGBY FINALS NIGHT AT TWICKENHAM",
    body: "Nations Championship finals: Italy vs Fiji 4:40 p.m., Ireland vs Australia 8:10 p.m. (Sky Sports)" },
  { n: 37, head: "SPAIN'S SNAP VOTE: FINAL WEEKEND",
    body: "Spain's snap election campaign enters its final weekend; the vote is Sunday, Nov 29. (BBC)" },
  { n: 38, head: "BLACK FRIDAY DEALS OPEN",
    body: "Black Friday deals open: OLED TVs from $799, Sony headphones under $50. (Mashable)" },
  { n: 39, head: "TRUMP SEEKS PROBE INTO 'FAKE' GDP",
    body: "Trump seeks a probe into alleged 'fake' US GDP figures after growth is revised up to 4.3%. (Mint)" },
  { n: 40, head: "WORDLE NO. 1987 LANDS",
    body: "Today's NYT Wordle hints and answer are out for Friday, Nov. 27 - puzzle No. 1987. (CNET)" },
  { n: 41, head: "EKURHULENI MAYOR VOTE DUE TODAY",
    body: "Ekurhuleni's mayoral vote is put off until today as ANC-ActionSA talks stay unresolved. (GSW)" },
];
const TIMELINE: [string, string][] = [
  ["09:00", "Tokyo CPI 2.8%; BOJ's Tamura hints at a Dec hike"],
  ["10:15", "Canberra passes the 20% LNG reservation law"],
  ["11:00", "India vs NZ 2nd Test begins at Hagley Oval"],
  ["AFT.", "NZ final election results land; coalition 67/131"],
  ["14:00", "FIBA: NZ vs Jordan tips off in Seremban"],
  ["17:00", "FIBA: Australia vs Iran; a win seals a World Cup spot"],
  ["20:00", "FIBA: Philippines vs Syria closes the triple-header"],
  ["EVE.", "Nations Championship finals at Twickenham"],
];

// ---------- hero ----------
function loadHero(): DecodedPng | null {
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const cands: string[] = [];
  if (process.env.MAKEFUN_BOT_DIR) cands.push(path.join(process.env.MAKEFUN_BOT_DIR, "hero.png"));
  cands.push("/bot/hero.png");
  cands.push(path.join(scriptDir, "hero.png"));
  cands.push(path.join(process.cwd(), "hero.png"));
  for (const c of cands) {
    try {
      const buf = fs.readFileSync(c);
      return decodePng(buf);
    } catch { /* try next candidate */ }
  }
  return null;
}
function drawFallbackSkyline(cv: Canvas, x: number, y: number, w: number, h: number): void {
  // Procedural cricket ground: sky gradient, stands, green oval.
  for (let yy = 0; yy < h; yy++) {
    const t = yy / h;
    const sky: RGB = [
      Math.round(135 + (247 - 135) * t),
      Math.round(180 + (243 - 180) * t),
      Math.round(220 + (232 - 220) * t),
    ];
    cv.rect(x, y + yy, w, 1, sky);
  }
  cv.rect(x, y + Math.floor(h * 0.55), w, Math.floor(h * 0.45), [70, 130, 70]);
  cv.disc(x + Math.floor(w / 2), y + Math.floor(h * 0.75), Math.floor(w * 0.22), [110, 175, 95]);
  cv.rect(x, y + Math.floor(h * 0.75) - 2, Math.floor(w * 0.3), 4, [220, 200, 160]);
  for (let i = 0; i < 30; i++) {
    cv.disc(x + 20 + i * 32, y + Math.floor(h * 0.55) - 8, 4, i % 2 ? [240, 220, 180] : [200, 200, 200]);
  }
}

// ---------- build ----------
function main(): void {
  const cv = new Canvas(W, H, PAPER);

  // Masthead
  cv.rect(0, 0, W, 4, RED);
  cv.textCenter(512, 12, "THE FRIDAY WIRE", 3, INK);
  cv.textCenter(512, 40, "FRIDAY 27 NOVEMBER 2026", 2, RED);
  cv.textCenter(512, 62, "41 stories  •  7 regions  •  NZ decides  •  Canberra's gas law  •  Okinawa deluge", 1, GREY);
  cv.rect(12, 84, 1000, 2, INK);

  // Hero photo band
  const hero = loadHero();
  const hx = 12, hy = 92, hw = 1000, hh = 180;
  if (hero) {
    const cropH = Math.floor((hero.w * hh) / hw);
    const cropY = 200;
    cv.blit(hero, 0, cropY, hero.w, cropH, hx, hy, hw, hh);
  } else {
    drawFallbackSkyline(cv, hx, hy, hw, hh);
  }
  cv.rect(hx, hy, hw, 2, INK);
  cv.rect(hx, hy + hh - 2, hw, 2, INK);
  cv.rect(hx, hy, 2, hh, INK);
  cv.rect(hx + hw - 2, hy, 2, hh, INK);
  cv.rect(hx, hy + hh - 24, hw, 24, DARK);
  cv.text(hx + 10, hy + hh - 17, "Day one of the 2nd Test at Hagley Oval, Christchurch - India chase a first series win in NZ in 17 years", 1, WHITE);

  // Lead strip
  cv.rect(12, 280, 6, 36, RED);
  cv.text(28, 282, "NZ DECIDES TODAY", 2, RED);
  cv.text(28, 300, "Final election results land this afternoon; the coalition holds a slim 67 of 131. Australia passes its gas law; Okinawa floods.", 1, INK);

  // Section header
  cv.text(12, 322, "41 STORIES FROM 7 REGIONS  -  OCEANIA  •  EAST ASIA  •  SOUTH ASIA  •  SOUTHEAST ASIA  •  EUROPE  •  NORTH AMERICA  •  AFRICA", 1, GREY);
  cv.rect(12, 334, 1000, 1, RULE);

  // Story grid: 3 columns x 14 rows; headline + 2 body lines each.
  const colX = [12, 346, 680];
  const colW = 322;
  const rowH = 30, y0 = 342;
  for (let i = 0; i < STORIES.length; i++) {
    const st = STORIES[i];
    const col = i % 3, row = Math.floor(i / 3);
    const x = colX[col];
    const y = y0 + row * rowH;
    cv.rect(x, y + 1, 14, 14, RED);
    const num = String(st.n);
    cv.text(x + 7 - Math.floor(textWidth(num, 1) / 2), y + 4, num, 1, WHITE);
    cv.text(x + 20, y + 3, st.head, 1, INK);
    const lines = wrap(st.body, 52);
    if (lines.length > 2) throw new Error("story " + st.n + " wraps to " + lines.length + " lines");
    cv.text(x, y + 13, lines[0] ?? "", 1, INK);
    if (lines[1]) cv.text(x, y + 22, lines[1], 1, INK);
  }

  // Map + timeline band
  cv.rect(12, 768, 1000, 1, RULE);
  cv.text(12, 776, "WHERE IT HAPPENED", 1, NAVY);
  cv.text(524, 776, "FRIDAY IN ORDER (LOCAL TIMES)", 1, NAVY);
  cv.rect(508, 776, 1, 124, RULE);
  const mapX = 12, mapY = 794, cell = 5;
  for (let r = 0; r < MAP_ROWS.length; r++) {
    const rowStr = MAP_ROWS[r].padEnd(48, " ");
    for (let c = 0; c < 48; c++) {
      if (rowStr[c] === "#") cv.rect(mapX + c * cell, mapY + r * cell, cell, cell, LAND);
    }
  }
  for (const [num, col, row, dx, dy] of MAP_DOTS) {
    const px = mapX + col * cell + 2;
    const py = mapY + row * cell + 2;
    cv.disc(px, py, 4, RED);
    cv.text(px + dx, py + dy, String(num), 1, RED);
  }
  for (let ci = 0; ci < 2; ci++) {
    for (let i = 0; i < 6; i++) {
      cv.text(264 + ci * 128, 796 + i * 13, MAP_LEGEND[ci][i], 1, INK);
    }
  }
  for (let i = 0; i < TIMELINE.length; i++) {
    const y = 794 + i * 14;
    cv.text(524, y, TIMELINE[i][0], 1, RED);
    cv.text(588, y, TIMELINE[i][1], 1, INK);
  }

  // Date check strip
  cv.rect(12, 918, 1000, 34, RED);
  cv.text(22, 924, "DATE CHECK - Every story above happened or was first reported on FRIDAY 27 NOVEMBER 2026.", 1, WHITE);
  cv.text(22, 936, "Checked and left OUT: the Kuwait drone strike, Bangkok refinery fire, Ramaphosa ruling, Kim's nuclear vow, Sinner - all 26 Nov news.", 1, WHITE);

  // Sources footer
  cv.text(12, 960, "Sources: 1News • Newstalk ZB • Reuters • Nikkei • Jiji • NHK • Kyodo • FIBA • Times of India • Mint • ThePrint • Rediff", 1, GREY);
  cv.text(12, 972, "Manila Bulletin • Sky Sports • BBC • Sportstar • CNET • Mashable • Global South World • Consumer NZ • PMN News • News On AIR", 1, GREY);
  cv.text(12, 984, "Full story list: stories.md. Hero: AI-generated cricket scene (no real person). 41 stories • 7 regions.", 1, GREY);
  cv.rect(12, 996, 1000, 1, RULE);

  const png = encodePng(W, H, cv.buf);
  let outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  try {
    fs.mkdirSync(outDir, { recursive: true });
  } catch {
    outDir = "out";
    fs.mkdirSync(outDir, { recursive: true });
  }
  fs.writeFileSync(path.join(outDir, "entry.png"), png);
}

main();
