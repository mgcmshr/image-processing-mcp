import path from 'node:path';

export class ImageToolController {
  constructor({ fileStore, base64Codec, rasterImageService, svgService }) {
    this.fileStore = fileStore;
    this.base64Codec = base64Codec;
    this.rasterImageService = rasterImageService;
    this.svgService = svgService;
  }

  async base64ToImage(args) {
    const buf = this.base64Codec.decode(args.base64);
    const out = this.fileStore.buildOutputPath(args.filename, `decoded-${Date.now()}.png`);
    this.fileStore.write(out, buf);
    return { ok: true, filePath: out, sizeBytes: buf.length };
  }

  async imageToBase64(args) {
    const p = this.fileStore.resolveInput(args.filePath);
    const buf = this.fileStore.read(p);
    return { ok: true, base64: this.base64Codec.encode(buf), sizeBytes: buf.length };
  }

  async convertImage(args) {
    const input = this.fileStore.resolveInput(args.inputPath);
    const fmt = String(args.format);
    const defaultName = `${path.parse(input).name}.${fmt}`;
    const out = this.fileStore.buildOutputPath(args.outputName, defaultName);
    const result = await this.rasterImageService.convertImage(input, fmt, out);
    return { ok: true, ...result };
  }

  async svgToPng(args) {
    const svg = String(args.svg);
    const out = this.fileStore.buildOutputPath(args.outputName, `svg-${Date.now()}.png`);
    const result = await this.rasterImageService.svgToPng(svg, out, args.width, args.height);
    return { ok: true, ...result };
  }

  async svgOptimize(args) {
    const optimized = this.svgService.optimize(args.svg);
    return { ok: true, svg: optimized };
  }

  async base64ToSvg(args) {
    const svgBuffer = this.base64Codec.decode(args.base64);
    const out = this.fileStore.buildOutputPath(args.filename, `decoded-${Date.now()}.svg`);
    this.fileStore.write(out, svgBuffer);
    return { ok: true, filePath: out, sizeBytes: svgBuffer.length };
  }
}
