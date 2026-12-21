// Genera los iconos PNG de la PWA a partir de un SVG. Uso: node scripts/generate-icons.mjs
import sharp from "sharp";

const svg = (pad) => `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#09090b"/>
  <g transform="translate(256 220) scale(${1 - pad})">
    <rect x="-150" y="-14" width="300" height="28" rx="8" fill="#a3e635"/>
    <rect x="-185" y="-70" width="40" height="140" rx="12" fill="#a3e635"/>
    <rect x="145" y="-70" width="40" height="140" rx="12" fill="#a3e635"/>
    <rect x="-130" y="-50" width="30" height="100" rx="10" fill="#a3e635"/>
    <rect x="100" y="-50" width="30" height="100" rx="10" fill="#a3e635"/>
  </g>
  <text x="256" y="${400 - pad * 60}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-weight="900"
        font-size="${92 * (1 - pad)}" fill="#ffffff">MY GYM</text>
</svg>`;

const out = [
  ["public/icon-192.png", 192, 0],
  ["public/icon-512.png", 512, 0],
  ["public/icon-maskable-512.png", 512, 0.2],
  ["public/apple-touch-icon.png", 180, 0],
  ["public/favicon-48.png", 48, 0],
];
for (const [file, size, pad] of out) {
  const img = sharp(Buffer.from(svg(pad))).resize(size, size);
  await img.png().toFile(file);
  console.log("ok", file);
}
