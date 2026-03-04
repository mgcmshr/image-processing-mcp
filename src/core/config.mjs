import fs from 'node:fs';
import path from 'node:path';

export class Config {
  constructor() {
    this.outDir = process.env.IMG_MCP_OUT_DIR || path.resolve(process.cwd(), 'output');
    fs.mkdirSync(this.outDir, { recursive: true });
  }
}

export const config = new Config();
