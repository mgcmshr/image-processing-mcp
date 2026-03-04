import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { optimize } from 'svgo';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { ListToolsRequestSchema, CallToolRequestSchema } from '@modelcontextprotocol/sdk/types.js';

const OUT_DIR = process.env.IMG_MCP_OUT_DIR || path.resolve(process.cwd(), 'output');
fs.mkdirSync(OUT_DIR, { recursive: true });

function safeName(name, fallback = 'file') {
  return String(name || fallback).replace(/[^a-zA-Z0-9._-]/g, '_');
}

function decodeBase64(input) {
  const raw = String(input || '');
  const m = raw.match(/^data:(.+?);base64,(.*)$/);
  const b64 = m ? m[2] : raw;
  return Buffer.from(b64, 'base64');
}

const server = new Server({ name: 'image-processing-mcp', version: '0.1.0' }, { capabilities: { tools: {} } });

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    { name: 'base64_to_image', description: 'Decode base64 image and save to file', inputSchema: { type: 'object', properties: { base64: { type: 'string' }, filename: { type: 'string' } }, required: ['base64'] } },
    { name: 'image_to_base64', description: 'Encode image file to base64', inputSchema: { type: 'object', properties: { filePath: { type: 'string' } }, required: ['filePath'] } },
    { name: 'convert_image', description: 'Convert image format using sharp', inputSchema: { type: 'object', properties: { inputPath: { type: 'string' }, format: { type: 'string', enum: ['png', 'jpeg', 'webp'] }, outputName: { type: 'string' } }, required: ['inputPath', 'format'] } },
    { name: 'svg_to_png', description: 'Render SVG to PNG', inputSchema: { type: 'object', properties: { svg: { type: 'string' }, width: { type: 'number' }, height: { type: 'number' }, outputName: { type: 'string' } }, required: ['svg'] } },
    { name: 'svg_optimize', description: 'Optimize SVG text using SVGO', inputSchema: { type: 'object', properties: { svg: { type: 'string' } }, required: ['svg'] } }
  ]
}));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args = {} } = req.params;
  try {
    if (name === 'base64_to_image') {
      const buf = decodeBase64(args.base64);
      const filename = safeName(args.filename || `decoded-${Date.now()}.png`);
      const out = path.join(OUT_DIR, filename);
      fs.writeFileSync(out, buf);
      return { content: [{ type: 'text', text: JSON.stringify({ ok: true, filePath: out, sizeBytes: buf.length }) }] };
    }

    if (name === 'image_to_base64') {
      const p = path.resolve(String(args.filePath));
      const buf = fs.readFileSync(p);
      return { content: [{ type: 'text', text: JSON.stringify({ ok: true, base64: buf.toString('base64'), sizeBytes: buf.length }) }] };
    }

    if (name === 'convert_image') {
      const input = path.resolve(String(args.inputPath));
      const fmt = String(args.format);
      const outputName = safeName(args.outputName || `${path.parse(input).name}.${fmt}`);
      const out = path.join(OUT_DIR, outputName);
      await sharp(input).toFormat(fmt).toFile(out);
      return { content: [{ type: 'text', text: JSON.stringify({ ok: true, filePath: out, format: fmt }) }] };
    }

    if (name === 'svg_to_png') {
      const svg = String(args.svg);
      const outputName = safeName(args.outputName || `svg-${Date.now()}.png`);
      const out = path.join(OUT_DIR, outputName);
      let img = sharp(Buffer.from(svg));
      if (Number.isFinite(args.width) || Number.isFinite(args.height)) {
        img = img.resize(args.width ? Number(args.width) : null, args.height ? Number(args.height) : null);
      }
      await img.png().toFile(out);
      return { content: [{ type: 'text', text: JSON.stringify({ ok: true, filePath: out, format: 'png' }) }] };
    }

    if (name === 'svg_optimize') {
      const svg = String(args.svg);
      const result = optimize(svg, { multipass: true });
      return { content: [{ type: 'text', text: JSON.stringify({ ok: true, svg: result.data }) }] };
    }

    return { content: [{ type: 'text', text: `Unknown tool: ${name}` }], isError: true };
  } catch (e) {
    return { content: [{ type: 'text', text: `Error: ${e.message}` }], isError: true };
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);
