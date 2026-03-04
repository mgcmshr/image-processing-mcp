import fs from 'node:fs';
import path from 'node:path';

export class FileStore {
  constructor(outDir) {
    this.outDir = outDir;
  }

  safeName(name, fallback = 'file') {
    return String(name || fallback).replace(/[^a-zA-Z0-9._-]/g, '_');
  }

  resolveInput(inputPath) {
    return path.resolve(String(inputPath));
  }

  buildOutputPath(filename, fallback) {
    const safe = this.safeName(filename || fallback);
    return path.join(this.outDir, safe);
  }

  write(filePath, buffer) {
    fs.writeFileSync(filePath, buffer);
  }

  read(filePath) {
    return fs.readFileSync(filePath);
  }
}
