import sharp from 'sharp';

export class RasterImageService {
  async convertImage(inputPath, format, outputPath) {
    await sharp(inputPath).toFormat(format).toFile(outputPath);
    return { filePath: outputPath, format };
  }

  async svgToPng(svgText, outputPath, width, height) {
    let pipeline = sharp(Buffer.from(svgText));
    if (Number.isFinite(width) || Number.isFinite(height)) {
      pipeline = pipeline.resize(width ? Number(width) : null, height ? Number(height) : null);
    }
    await pipeline.png().toFile(outputPath);
    return { filePath: outputPath, format: 'png' };
  }
}
