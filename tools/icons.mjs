// Generates crisp indigo-and-washi Kana Drill icons (180, 192, 512) using pure Node zlib.
// Artwork is derived from the project's original normalized 'あ' stroke polylines.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { STROKES_H } = createRequire(import.meta.url)('../kana-strokes.js');

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}
function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}
function smooth(pts, steps = 10) {
  const out = [];
  if (pts.length < 3) return pts;
  out.push(pts[0]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    const prev = out[out.length - 1];
    for (let s = 1; s <= steps; s++) {
      const t = s / steps, u = 1 - t;
      out.push([
        u * u * prev[0] + 2 * u * t * pts[i][0] + t * t * mx,
        u * u * prev[1] + 2 * u * t * pts[i][1] + t * t * my
      ]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
function mix(a, b, t) {
  return Math.round(a + (b - a) * Math.max(0, Math.min(1, t)));
}

const segments = [];
for (const stroke of STROKES_H.a) {
  const s = smooth(stroke, 12);
  for (let i = 0; i < s.length - 1; i++) segments.push([s[i], s[i + 1]]);
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const bg = [0x2c, 0x4a, 0x6e];     // Aizome indigo
  const grid = [0x3c, 0x5d, 0x85];   // Subtle genko-yoshi crosshairs
  const border = [0x4c, 0x6f, 0x99]; // Delicate inner frame
  const fg = [0xf6, 0xf3, 0xec];     // Warm washi ink
  const dot = [0xd4, 0x6a, 0x57];    // Soft vermilion hanko accent

  const pad = n * 0.14;
  const span = n - pad * 2;
  const strokeR = n * 0.038;
  const aa = Math.max(1.0, n / 128);
  const cx = n / 2, cy = n / 2;

  for (let y = 0; y < n; y++) {
    const rowOff = y * (n * 3 + 1) + 1;
    for (let x = 0; x < n; x++) {
      let r = bg[0], g = bg[1], b = bg[2];

      // Subtle inner practice frame & crosshairs
      const inBox = x >= pad && x <= n - pad && y >= pad && y <= n - pad;
      if (inBox) {
        const frameW = Math.max(1, n * 0.01);
        const onEdge = Math.abs(x - pad) < frameW || Math.abs(x - (n - pad)) < frameW ||
                       Math.abs(y - pad) < frameW || Math.abs(y - (n - pad)) < frameW;
        if (onEdge) { r = border[0]; g = border[1]; b = border[2]; }
        const dash = Math.floor((x + y) / Math.max(4, n * 0.03)) % 2 === 0;
        if (!onEdge && dash && (Math.abs(x - cx) < frameW * 0.6 || Math.abs(y - cy) < frameW * 0.6)) {
          r = grid[0]; g = grid[1]; b = grid[2];
        }
      }

      // Convert pixel to [0..100] glyph space inside inner box
      const gx = ((x - pad) / span) * 100;
      const gy = ((y - pad) / span) * 100;
      let minD = 999;
      for (const [p1, p2] of segments) {
        const d = distToSegment(gx, gy, p1[0], p1[1], p2[0], p2[1]);
        if (d < minD) minD = d;
      }
      const pxD = (minD / 100) * span;
      if (pxD < strokeR + aa) {
        const alpha = 1 - (pxD - (strokeR - aa)) / (2 * aa);
        r = mix(r, fg[0], alpha);
        g = mix(g, fg[1], alpha);
        b = mix(b, fg[2], alpha);
      }

      // Tiny vermilion hanko seal dot in bottom-right corner
      const hx = n * 0.77, hy = n * 0.79, hr = n * 0.042;
      const hd = Math.hypot(x - hx, y - hy);
      if (hd < hr + aa) {
        const ha = 1 - (hd - (hr - aa)) / (2 * aa);
        r = mix(r, dot[0], ha);
        g = mix(g, dot[1], ha);
        b = mix(b, dot[2], ha);
      }

      const off = rowOff + x * 3;
      data[off] = r; data[off + 1] = g; data[off + 2] = b;
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('Generated icons/app-{180,192,512}.png');
