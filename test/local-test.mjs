import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { optimize } from 'svgo';

const root = path.resolve(process.cwd());
const outDir = path.join(root, 'output');
fs.mkdirSync(outDir, { recursive: true });

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="100%" height="100%" fill="#0f172a"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#22d3ee" font-size="36" font-family="Arial">MCP SVG TEST</text></svg>`;

const optimized = optimize(svg, { multipass: true }).data;
const pngPath = path.join(outDir, 'mcp-svg-test.png');
await sharp(Buffer.from(optimized)).png().toFile(pngPath);

const b64 = fs.readFileSync(pngPath).toString('base64');
const fromB64 = path.join(outDir, 'mcp-from-base64.png');
fs.writeFileSync(fromB64, Buffer.from(b64, 'base64'));

const svgB64 = Buffer.from(optimized).toString('base64');
const svgFromB64 = path.join(outDir, 'mcp-from-base64.svg');
fs.writeFileSync(svgFromB64, Buffer.from(svgB64, 'base64'));

const webpPath = path.join(outDir, 'mcp-svg-test.webp');
await sharp(fromB64).webp().toFile(webpPath);

console.log(JSON.stringify({ ok: true, files: [pngPath, fromB64, svgFromB64, webpPath] }, null, 2));
