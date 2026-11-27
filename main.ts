// The Friday Wire — Friday 27 November 2026.
// One image summing up the world news of Friday 27 November 2026.
// Node 22, standard library only, no network, fully deterministic.
// Reads hero.png (a separate asset file) at run time, draws the masthead,
// the lead, 41 sourced stories from 7 regions, a world map, a local-times
// timeline and a date-check strip, and writes /output/entry.png.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync, inflateSync } from "node:zlib";

// ---------------------------------------------------------------------------
// 5x7 bitmap font, drawn by hand. Each glyph is 7 rows of 5 pixels.
// ---------------------------------------------------------------------------
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  a: ["00000", "00000", "01110", "00001", "01111", "10001", "01111"],
  b: ["10000", "10000", "11110", "10001", "10001", "10001", "11110"],
  c: ["00000", "00000", "01110", "10000", "10000", "10001", "01110"],
  d: ["00001", "00001", "01111", "10001", "10001", "10001", "01111"],
  e: ["00000", "00000", "01110", "10001", "11111", "10000", "01110"],
  f: ["00110", "01000", "01000", "11110", "01000", "01000", "01000"],
  g: ["00000", "01111", "10001", "10001", "01111", "00001", "01110"],
  h: ["10000", "10000", "11110", "10001", "10001", "10001", "10001"],
  i: ["00100", "00000", "01100", "00100", "00100", "00100", "01110"],
  j: ["00010", "00000", "00110", "00010", "00010", "10010", "01100"],
  k: ["10000", "10000", "10010", "10100", "11000", "10100", "10010"],
  l: ["01100", "00100", "00100", "00100", "00100", "00100", "01110"],
  m: ["00000", "00000", "11010", "10101", "10101", "10101", "10101"],
  n: ["00000", "00000", "11110", "10001", "10001", "10001", "10001"],
  o: ["00000", "00000", "01110", "10001", "10001", "10001", "01110"],
  p: ["00000", "00000", "11110", "10001", "11110", "10000", "10000"],
  q: ["00000", "00000", "01111", "10001", "01111", "00001", "00001"],
  r: ["00000", "00000", "10110", "11001", "10000", "10000", "10000"],
  s: ["00000", "00000", "01111", "10000", "01110", "00001", "11110"],
  t: ["01000", "01000", "11100", "01000", "01000", "01000", "00110"],
  u: ["00000", "00000", "10001", "10001", "10001", "10011", "01101"],
  v: ["00000", "00000", "10001", "10001", "10001", "01010", "00100"],
  w: ["00000", "00000", "10001", "10101", "10101", "11011", "10001"],
  x: ["00000", "00000", "10001", "01010", "00100", "01010", "10001"],
  y: ["00000", "00000", "10001", "10001", "01111", "00001", "01110"],
  z: ["00000", "00000", "11111", "00010", "00100", "01000", "11111"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "*": ["00000", "10101", "01110", "10101", "00000", "00000", "00000"],
  "·": ["00000", "00000", "00000", "01100", "01100", "00000", "00000"],
  _: ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  "~": ["00000", "00000", "01001", "10110", "00000", "00000", "00000"],
};

// Characters the font does not carry, mapped to the closest glyph it has.
const CHAR_MAP: Record<string, string> = {
  "—": "-", "–": "-", "’": "'", "‘": "'", "“": '"', "”": '"', "…": ".",
};

function glyphFor(ch: string): string[] {
  if (FONT[ch]) return FONT[ch];
  const mapped = CHAR_MAP[ch];
  if (mapped && FONT[mapped]) return FONT[mapped];
  return FONT["?"];
}

// ---------------------------------------------------------------------------
// Canvas: a plain RGB buffer with the drawing helpers the page needs.
// ---------------------------------------------------------------------------
const W = 1024;
const H = 1024;
const PAPER: [number, number, number] = [246, 241, 231];
const INK: [number, number, number] = [26, 26, 26];
const RED: [number, number, number] = [168, 28, 40];
const MUTED: [number, number, number] = [107, 101, 88];
const SEA: [number, number, number] = [46, 74, 107];
const WHITE: [number, number, number] = [255, 255, 255];

type RGB = [number, number, number];

class Page {
  buf = new Uint8Array(W * H * 3);
  constructor() {
    for (let i = 0; i < W * H; i++) {
      this.buf[i * 3] = PAPER[0];
      this.buf[i * 3 + 1] = PAPER[1];
      this.buf[i * 3 + 2] = PAPER[2];
    }
  }
  set(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const o = (y * W + x) * 3;
    this.buf[o] = c[0];
    this.buf[o + 1] = c[1];
    this.buf[o + 2] = c[2];
  }
  rect(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) this.set(xx, yy, c);
    }
  }
  hline(x: number, y: number, w: number, c: RGB, thick = 1): void {
    this.rect(x, y, w, thick, c);
  }
  glyph(ch: string, x: number, y: number, s: number, c: RGB): void {
    const g = glyphFor(ch);
    for (let r = 0; r < 7; r++) {
      for (let col = 0; col < 5; col++) {
        if (g[r][col] === "1") {
          for (let dy = 0; dy < s; dy++) {
            for (let dx = 0; dx < s; dx++) {
              this.set(x + col * s + dx, y + r * s + dy, c);
            }
          }
        }
      }
    }
  }
  textWidth(s: string, scale: number): number {
    let w = 0;
    for (const ch of s) w += 6 * scale;
    return w > 0 ? w - scale : 0;
  }
  text(s: string, x: number, y: number, scale: number, c: RGB): number {
    let cx = x;
    for (const ch of s) {
      this.glyph(ch, cx, y, scale, c);
      cx += 6 * scale;
    }
    return cx;
  }
  textCentered(s: string, cx: number, y: number, scale: number, c: RGB): void {
    this.text(s, cx - Math.floor(this.textWidth(s, scale) / 2), y, scale, c);
  }
  // Split text into lines that fit maxW pixels at the given scale.
  wrap(s: string, maxW: number, scale: number): string[] {
    const words = s.split(" ");
    const lines: string[] = [];
    let cur = "";
    for (const word of words) {
      const trial = cur === "" ? word : cur + " " + word;
      if (this.textWidth(trial, scale) <= maxW) {
        cur = trial;
      } else {
        if (cur !== "") lines.push(cur);
        // A single over-long word is split by characters.
        let rest = word;
        while (this.textWidth(rest, scale) > maxW) {
          let cut = rest.length;
          while (cut > 1 && this.textWidth(rest.slice(0, cut), scale) > maxW) cut--;
          lines.push(rest.slice(0, cut));
          rest = rest.slice(cut);
        }
        cur = rest;
      }
    }
    if (cur !== "") lines.push(cur);
    return lines;
  }
  // Blit a decoded photo to cover the target rectangle, centre-cropped.
  drawCover(img: { w: number; h: number; rgb: Uint8Array }, x: number, y: number, w: number, h: number): void {
    const s = Math.max(w / img.w, h / img.h);
    const sw = w / s;
    const sh = h / s;
    const sx0 = (img.w - sw) / 2;
    const sy0 = (img.h - sh) / 2;
    for (let yy = 0; yy < h; yy++) {
      const sy = Math.min(img.h - 1, Math.floor(sy0 + yy / s));
      for (let xx = 0; xx < w; xx++) {
        const sx = Math.min(img.w - 1, Math.floor(sx0 + xx / s));
        const o = (sy * img.w + sx) * 3;
        this.set(x + xx, y + yy, [img.rgb[o], img.rgb[o + 1], img.rgb[o + 2]]);
      }
    }
  }
}

// ---------------------------------------------------------------------------
// PNG: a small decoder (8-bit, non-interlaced) and encoder, written by hand.
// The decoder only has to cope with what a normal PNG writer produces;
// anything it cannot read falls back to the procedural ground below.
// ---------------------------------------------------------------------------
const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(data: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  const crcData = Buffer.concat([Buffer.from(type, "ascii"), data]);
  out.writeUInt32BE(crc32(crcData), 8 + data.length);
  return out;
}

interface DecodedImage {
  w: number;
  h: number;
  rgb: Uint8Array;
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

// Decode an 8-bit PNG (colour types 0 grey, 2 RGB, 3 palette, 6 RGBA).
// Returns null when the file is interlaced or uses a form we do not read.
function decodePNG(data: Buffer): DecodedImage | null {
  if (data.length < 8 || data[0] !== 0x89 || data[1] !== 0x50) return null;
  let pos = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 8;
  let colorType = 2;
  let interlace = 0;
  let palette: Buffer | null = null;
  const idat: Buffer[] = [];
  while (pos + 8 <= data.length) {
    const len = data.readUInt32BE(pos);
    const type = data.toString("ascii", pos + 4, pos + 8);
    const chunk = data.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") {
      width = chunk.readUInt32BE(0);
      height = chunk.readUInt32BE(4);
      bitDepth = chunk[8];
      colorType = chunk[9];
      interlace = chunk[12];
    } else if (type === "PLTE") {
      palette = Buffer.from(chunk);
    } else if (type === "IDAT") {
      idat.push(Buffer.from(chunk));
    } else if (type === "IEND") {
      break;
    }
    pos += 12 + len;
  }
  if (width === 0 || height === 0 || interlace !== 0 || bitDepth !== 8) return null;
  if (colorType !== 0 && colorType !== 2 && colorType !== 3 && colorType !== 6) return null;
  if (colorType === 3 && !palette) return null;
  const channels = colorType === 0 ? 1 : colorType === 2 ? 3 : colorType === 3 ? 1 : 4;
  const stride = width * channels;
  let raw: Buffer;
  try {
    raw = inflateSync(Buffer.concat(idat));
  } catch {
    return null;
  }
  if (raw.length < height * (stride + 1)) return null;
  const px = new Uint8Array(width * height * 3);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const row = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const out = Buffer.alloc(stride);
    for (let i = 0; i < stride; i++) {
      const a = i >= channels ? out[i - channels] : 0;
      const b = prev[i];
      const c = i >= channels ? prev[i - channels] : 0;
      let v = row[i];
      if (filter === 1) v = (v + a) & 0xff;
      else if (filter === 2) v = (v + b) & 0xff;
      else if (filter === 3) v = (v + Math.floor((a + b) / 2)) & 0xff;
      else if (filter === 4) v = (v + paeth(a, b, c)) & 0xff;
      out[i] = v;
    }
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * 3;
      if (colorType === 2) {
        px[o] = out[x * 3];
        px[o + 1] = out[x * 3 + 1];
        px[o + 2] = out[x * 3 + 2];
      } else if (colorType === 6) {
        px[o] = out[x * 4];
        px[o + 1] = out[x * 4 + 1];
        px[o + 2] = out[x * 4 + 2];
      } else if (colorType === 0) {
        px[o] = px[o + 1] = px[o + 2] = out[x];
      } else if (palette) {
        const idx = out[x] * 3;
        px[o] = palette[idx] ?? 0;
        px[o + 1] = palette[idx + 1] ?? 0;
        px[o + 2] = palette[idx + 2] ?? 0;
      }
    }
    prev = out;
  }
  return { w: width, h: height, rgb: px };
}

// Encode the page buffer as a PNG with one filter-0 row at a time.
function encodePNG(w: number, h: number, rgb: Uint8Array): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(h * (w * 3 + 1));
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * (w * 3 + 1) + 1);
  }
  const compressed = deflateSync(raw, { level: 9 });
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([sig, pngChunk("IHDR", ihdr), pngChunk("IDAT", compressed), pngChunk("IEND", Buffer.alloc(0))]);
}

// Procedural fallback: a stylised cricket ground, used only when hero.png
// cannot be found or decoded, so the program still writes a valid image.
function drawProceduralGround(p: Page, x: number, y: number, w: number, h: number): void {
  p.rect(x, y, w, h, [58, 122, 62]);
  // Mown stripes across the outfield.
  for (let i = 0; i < 8; i++) {
    if (i % 2 === 0) p.rect(x, y + Math.floor((i * h) / 8), w, Math.floor(h / 16), [70, 138, 72]);
  }
  // The pitch: a pale strip down the middle.
  const pw = Math.floor(w * 0.14);
  const px0 = x + Math.floor((w - pw) / 2);
  p.rect(px0, y, pw, h, [206, 186, 138]);
  p.hline(px0, y + Math.floor(h * 0.45), pw, [255, 255, 255], 2);
  p.hline(px0, y + Math.floor(h * 0.55), pw, [255, 255, 255], 2);
  // Boundary rope and a few fielders as dots.
  p.rect(x, y + h - 4, w, 3, WHITE);
  const dots: Array<[number, number]> = [
    [0.2, 0.3], [0.32, 0.62], [0.68, 0.3], [0.8, 0.65], [0.5, 0.75],
  ];
  for (const [fx, fy] of dots) {
    const dx = x + Math.floor(fx * w);
    const dy = y + Math.floor(fy * h);
    p.rect(dx - 2, dy - 2, 5, 5, WHITE);
  }
}

// ---------------------------------------------------------------------------
// The day's news: 41 stories, 7 regions. Every story happened or was first
// reported on Friday 27 November 2026 in its source's local time.
// ---------------------------------------------------------------------------
interface Story {
  n: number;
  region: string;
  headline: string;
  source: string;
}

const STORIES: Story[] = [
  { n: 1, region: "OCEANIA", headline: "Final count lands today as coalition holds 67 of 131", source: "1News" },
  { n: 2, region: "OCEANIA", headline: "Australia passes LNG law; exporters set aside 20% from 2028", source: "Reuters" },
  { n: 3, region: "OCEANIA", headline: "2nd Test starts in Christchurch; India chase first series win in NZ in 17 years", source: "Reuters" },
  { n: 4, region: "OCEANIA", headline: "Gurnoor Brar to make Test debut for India", source: "Sportstar" },
  { n: 5, region: "OCEANIA", headline: "Black Friday warning: 1 in 3 NZ retailers hike prices first", source: "Consumer NZ" },
  { n: 6, region: "OCEANIA", headline: "Barrett to captain All Blacks for first time on Sunday", source: "Newstalk ZB" },
  { n: 7, region: "OCEANIA", headline: "NZ English curriculum on hold until new government forms", source: "Newstalk ZB" },
  { n: 8, region: "OCEANIA", headline: "Driver licence waits stretch to 80 days in places", source: "Newstalk ZB" },
  { n: 9, region: "OCEANIA", headline: "Solomons-Australia security deal faces its test", source: "PMN News" },
  { n: 10, region: "OCEANIA", headline: "Fiji crab-hunter's find puts coastal towns on alert", source: "PMN News" },
  { n: 11, region: "EAST ASIA", headline: "Okinawa deluge: 79.5mm in an hour, evacuations ordered", source: "NHK" },
  { n: 12, region: "EAST ASIA", headline: "Tokyo CPI holds at 2.8% in November", source: "FinScans" },
  { n: 13, region: "EAST ASIA", headline: "BOJ's Tamura hints at December rate hike", source: "Nikkei" },
  { n: 14, region: "EAST ASIA", headline: "Peach Aviation leak exposes up to 9.44m customers", source: "Jiji" },
  { n: 15, region: "EAST ASIA", headline: "Mitsui Fudosan app leak hits 3.119m users", source: "Jiji" },
  { n: 16, region: "EAST ASIA", headline: "JAXA shows off LUPEX moon rover test model", source: "JAXA" },
  { n: 17, region: "EAST ASIA", headline: "Japan anime market tops JPY 4 trillion for first time", source: "Kyodo" },
  { n: 18, region: "EAST ASIA", headline: "10,000-seat LaLa arena NAGOYA to open in Jan 2028", source: "Nikkei" },
  { n: 19, region: "EAST ASIA", headline: "China's drones are reshaping Asia's militaries", source: "Mint" },
  { n: 20, region: "EAST ASIA", headline: "Asia made a big AI bet on Nvidia. What now?", source: "BBC" },
  { n: 21, region: "SOUTH ASIA", headline: "Court: judicial member must sit to confirm PMLA attachment", source: "Times of India" },
  { n: 22, region: "SOUTH ASIA", headline: "Court quashes Anand Mohan's early release", source: "Times of India" },
  { n: 23, region: "SOUTH ASIA", headline: "Cabinet clears Rs 11,000 crore factory-equipment push", source: "News On AIR" },
  { n: 24, region: "SOUTH ASIA", headline: "GST cancellations go automatic from 1 December", source: "Mint" },
  { n: 25, region: "SOUTH ASIA", headline: "Parliament sits from Nov 30; delimitation on cards", source: "ThePrint" },
  { n: 26, region: "SOUTH ASIA", headline: "Congress: Modi govt wants 'super-tainted' majority", source: "New Indian Express" },
  { n: 27, region: "SOUTH ASIA", headline: "Kashmir clerics split over Vande Mataram", source: "Times of India" },
  { n: 28, region: "SOUTH ASIA", headline: "Court voids UP BJP legislator's election", source: "Rediff" },
  { n: 29, region: "SOUTH ASIA", headline: "Colombo Security Conclave backs regional peace", source: "Times of India" },
  { n: 30, region: "SOUTHEAST ASIA", headline: "Fishers ask top court to stop Manila Bay reclamation", source: "Manila Bulletin" },
  { n: 31, region: "SOUTHEAST ASIA", headline: "Philippines first in ASEAN to join Tokyo Convention", source: "Manila Bulletin" },
  { n: 32, region: "SOUTHEAST ASIA", headline: "Senate passes OVP 2027 budget in under a minute", source: "Manila Bulletin" },
  { n: 33, region: "SOUTHEAST ASIA", headline: "Palace: aid goes on as fuel prices fall", source: "Manila Bulletin" },
  { n: 34, region: "SOUTHEAST ASIA", headline: "Manila won't block SALEX project", source: "Manila Bulletin" },
  { n: 35, region: "SOUTHEAST ASIA", headline: "FIBA qualifiers tip off in Seremban", source: "FIBA" },
  { n: 36, region: "EUROPE", headline: "Rugby finals night at Twickenham", source: "Sky Sports" },
  { n: 37, region: "EUROPE", headline: "Spain's snap vote campaign enters final weekend", source: "BBC" },
  { n: 38, region: "NORTH AMERICA", headline: "Black Friday deals open: OLED TVs from $799", source: "Mashable" },
  { n: 39, region: "NORTH AMERICA", headline: "Trump seeks probe into 'fake' GDP figures", source: "Mint" },
  { n: 40, region: "NORTH AMERICA", headline: "Wordle No. 1987: hints and answer for today", source: "CNET" },
  { n: 41, region: "AFRICA", headline: "Ekurhuleni mayoral vote put off until today", source: "Global South World" },
];

// The day's timeline, in local times.
const TIMELINE: Array<[string, string]> = [
  ["09:00", "Tokyo CPI 2.8%; BOJ hints Dec hike"],
  ["10:15", "Canberra LNG law passes"],
  ["11:00", "Christchurch 2nd Test begins"],
  ["AFT.", "Wellington final election results"],
  ["14:00", "Seremban FIBA NZ vs Jordan"],
  ["17:00", "Seremban FIBA Australia vs Iran"],
  ["20:00", "Seremban FIBA Philippines vs Syria"],
  ["EVE.", "London Nations Championship finals"],
];

// World map: land as [start, end] column intervals on a 64 x 19 grid.
// Columns run west to east, rows run north to south.
const LAND: Array<Array<[number, number]>> = [
  [[6, 20], [22, 25], [40, 60]],
  [[5, 21], [22, 25], [31, 33], [36, 62]],
  [[4, 20], [29, 29], [30, 36], [37, 62]],
  [[4, 19], [29, 38], [39, 62]],
  [[5, 18], [30, 38], [39, 61]],
  [[5, 16], [29, 37], [38, 58], [60, 61]],
  [[6, 14], [29, 36], [39, 42], [44, 47], [49, 53], [60, 60]],
  [[7, 11], [30, 37], [45, 47], [49, 54]],
  [[8, 10], [31, 38], [50, 54], [52, 58]],
  [[10, 14], [31, 38], [52, 59]],
  [[10, 15], [32, 38], [53, 60]],
  [[10, 16], [32, 37], [56, 60]],
  [[11, 16], [32, 37], [55, 60]],
  [[11, 16], [32, 37], [54, 60]],
  [[11, 15], [32, 36], [54, 60]],
  [[11, 14], [32, 35], [55, 59], [61, 62]],
  [[11, 13], [61, 61]],
  [[11, 12]],
  [[11, 12]],
];

// Numbered map dots: [grid column, grid row, label].
const MARKERS: Array<[number, number, string]> = [
  [62, 16, "Wellington"],
  [59, 16, "Sydney"],
  [59, 15, "Brisbane"],
  [63, 17, "Christchurch"],
  [55, 7, "Okinawa"],
  [54, 9, "Manila"],
  [46, 7, "New Delhi"],
  [46, 10, "Colombo"],
  [32, 3, "London"],
  [31, 5, "Madrid"],
  [37, 15, "Ekurhuleni"],
  [50, 11, "Seremban"],
];

// ---------------------------------------------------------------------------
// Page layout.
// ---------------------------------------------------------------------------
const MARGIN = 24;
const CONTENT_W = W - MARGIN * 2;

function drawMasthead(p: Page): void {
  p.hline(MARGIN, 8, CONTENT_W, RED, 4);
  p.textCentered("THE FRIDAY WIRE", W / 2, 18, 6, INK);
  p.textCentered("FRIDAY 27 NOVEMBER 2026", W / 2, 70, 2, RED);
  p.textCentered(
    "41 stories  ·  7 regions  ·  NZ decides  ·  Canberra's gas law  ·  Okinawa deluge",
    W / 2, 90, 1, MUTED,
  );
  p.hline(MARGIN, 102, CONTENT_W, INK, 2);
}

function drawHero(p: Page, hero: DecodedImage | null): void {
  const x = MARGIN;
  const y = 110;
  const w = CONTENT_W;
  const h = 240;
  if (hero) {
    p.drawCover(hero, x, y, w, h);
  } else {
    drawProceduralGround(p, x, y, w, h);
  }
  p.rect(x, y, w, 1, INK);
  p.rect(x, y + h - 1, w, 1, INK);
  p.text(
    "Day one of the 2nd Test at Hagley Oval, Christchurch — India chase a first series win in NZ in 17 years",
    x, y + h + 6, 1, MUTED,
  );
}

function drawLead(p: Page): void {
  p.text("NZ DECIDES TODAY", MARGIN, 371, 3, RED);
  const lead =
    "Final election results land this afternoon; the coalition holds a slim 67 of 131. " +
    "Australia passes its gas law; Okinawa floods.";
  const lines = p.wrap(lead, CONTENT_W, 1);
  let y = 397;
  for (const line of lines) {
    p.text(line, MARGIN, y, 1, INK);
    y += 9;
  }
  p.hline(MARGIN, 423, CONTENT_W, INK, 2);
  p.text("41 STORIES FROM 7 REGIONS", MARGIN, 429, 1, RED);
}

function drawStories(p: Page): number {
  const colX = [MARGIN, 352, 680];
  const colW = 320;
  const ranges: Array<[number, number]> = [[0, 14], [14, 28], [28, 41]];
  let lowest = 445;
  for (let c = 0; c < 3; c++) {
    let y = 445;
    let lastRegion = "";
    for (let i = ranges[c][0]; i < ranges[c][1]; i++) {
      const s = STORIES[i];
      if (s.region !== lastRegion) {
        p.text(s.region, colX[c], y, 1, RED);
        y += 11;
        lastRegion = s.region;
      }
      // Red number badge.
      p.rect(colX[c], y, 15, 13, RED);
      const num = String(s.n);
      p.text(num, colX[c] + Math.floor((15 - p.textWidth(num, 1)) / 2), y + 3, 1, WHITE);
      const body = s.headline.toUpperCase() + " (" + s.source + ")";
      const lines = p.wrap(body, colW - 21, 1);
      let ly = y;
      for (const line of lines) {
        p.text(line, colX[c] + 21, ly, 1, INK);
        ly += 9;
      }
      y = Math.max(ly, y + 13) + 6;
    }
    if (y > lowest) lowest = y;
  }
  return lowest;
}

function drawBottom(p: Page, storiesEnd: number): void {
  // The bottom block follows the stories: no fixed floor, so no dead band
  // and no overlap. Content ends at top + 127 (the 12-row legend), the
  // strip sits 8px below that, and the sources follow the strip.
  const top = storiesEnd + 6;
  p.hline(MARGIN, top, CONTENT_W, INK, 2);

  // --- World map, left: land dots on a 64 x 19 grid. ---
  const mapX = MARGIN;
  const mapY = top + 10;
  p.text("WHERE IT HAPPENED", mapX, mapY, 1, RED);
  const cellW = 3;
  const cellH = 4;
  const gridY = mapY + 11;
  for (let r = 0; r < LAND.length; r++) {
    for (const [a, b] of LAND[r]) {
      for (let c = a; c <= b; c++) {
        p.rect(mapX + c * cellW, gridY + r * cellH, 2, 3, SEA);
      }
    }
  }
  // Numbered markers, drawn over the dots.
  MARKERS.forEach(([gc, gr, _label], idx) => {
    const cx = mapX + gc * cellW + 1;
    const cy = gridY + gr * cellH + 1;
    const num = String(idx + 1);
    const bw = num.length > 1 ? 13 : 10;
    p.rect(cx - Math.floor(bw / 2), cy - 5, bw, 11, RED);
    p.text(num, cx - Math.floor(p.textWidth(num, 1) / 2), cy - 2, 1, WHITE);
  });

  // --- Marker legend, middle: the numbered place names. ---
  const legX = 232;
  p.text("THE DOTS", legX, mapY, 1, RED);
  MARKERS.forEach(([_gc, _gr, label], idx) => {
    p.text(`${idx + 1} ${label}`, legX, mapY + 11 + idx * 9, 1, INK);
  });

  // --- Timeline, right: the day in local times. ---
  const tlX = 440;
  p.text("FRIDAY IN ORDER (LOCAL TIMES)", tlX, mapY, 1, RED);
  TIMELINE.forEach(([time, what], idx) => {
    const y = mapY + 11 + idx * 12;
    p.text(time, tlX, y, 1, RED);
    p.text(what, tlX + 42, y, 1, INK);
  });

  // --- Date-check strip: a red band across the full width. ---
  const stripY = top + 135;
  p.rect(MARGIN, stripY, CONTENT_W, 30, RED);
  p.text(
    "DATE CHECK — Every story above happened or was first reported on FRIDAY 27 NOVEMBER 2026.",
    MARGIN + 8, stripY + 5, 1, WHITE,
  );
  p.text(
    "Checked and left OUT: the Kuwait drone strike, Bangkok refinery fire, Ramaphosa ruling, Kim's nuclear vow, Sinner — all 26 Nov news.",
    MARGIN + 8, stripY + 16, 1, WHITE,
  );

  // --- Sources footer. ---
  const sources =
    "Sources: 1News · Newstalk ZB · Reuters · Sportstar · Consumer NZ · PMN News · NHK · Jiji · " +
    "FinScans · Nikkei · JAXA · Kyodo · Mint · BBC · Times of India · News On AIR · ThePrint · " +
    "New Indian Express · Rediff · Manila Bulletin · FIBA · Sky Sports · Mashable · CNET · Global South World";
  const srcLines = p.wrap(sources, CONTENT_W, 1);
  let sy = stripY + 36;
  for (const line of srcLines) {
    p.text(line, MARGIN, sy, 1, MUTED);
    sy += 9;
  }
  p.text(
    "Full story list: stories.md. Hero: AI-generated cricket scene (no real person). 41 stories · 7 regions.",
    MARGIN, sy, 1, MUTED,
  );
}

// ---------------------------------------------------------------------------
// Entry point.
// ---------------------------------------------------------------------------
function findHero(): DecodedImage | null {
  const here = dirname(fileURLToPath(import.meta.url));
  const candidates = [
    join(here, "hero.png"),
    join(process.env.MAKEFUN_BOT_DIR ?? "", "hero.png"),
    join("/bot", "hero.png"),
    join(process.cwd(), "hero.png"),
  ];
  for (const path of candidates) {
    if (!path || path === "hero.png") continue;
    try {
      if (existsSync(path)) {
        const img = decodePNG(readFileSync(path));
        if (img) return img;
      }
    } catch {
      // Try the next candidate.
    }
  }
  return null;
}

function main(): void {
  // The output directory is a mounted volume on the grader: create it if
  // needed, then clear only the entries inside it, never the directory.
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  for (const entry of readdirSync(outDir)) {
    rmSync(join(outDir, entry), { recursive: true, force: true });
  }

  const hero = findHero();
  const page = new Page();
  drawMasthead(page);
  drawHero(page, hero);
  drawLead(page);
  const storiesEnd = drawStories(page);
  drawBottom(page, storiesEnd);

  const png = encodePNG(W, H, page.buf);
  writeFileSync(join(outDir, "entry.png"), png);
  console.log(`wrote entry.png: ${png.length} bytes, ${W}x${H}, hero ${hero ? "photo" : "procedural"}`);
}

main();
