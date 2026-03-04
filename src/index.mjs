import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { ListToolsRequestSchema, CallToolRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { config } from './core/config.mjs';
import { FileStore } from './core/file-store.mjs';
import { Base64Codec } from './core/base64-codec.mjs';
import { RasterImageService } from './tools/raster-image-service.mjs';
import { SvgService } from './tools/svg-service.mjs';
import { ImageToolController } from './tools/image-tool-controller.mjs';

const controller = new ImageToolController({
  fileStore: new FileStore(config.outDir),
  base64Codec: new Base64Codec(),
  rasterImageService: new RasterImageService(),
  svgService: new SvgService()
});

const server = new Server({ name: 'image-processing-mcp', version: '0.2.0' }, { capabilities: { tools: {} } });

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: 'base64_to_image',
      description: 'Decode base64 image and save to file',
      inputSchema: {
        type: 'object',
        properties: { base64: { type: 'string' }, filename: { type: 'string' } },
        required: ['base64']
      }
    },
    {
      name: 'base64_to_svg',
      description: 'Decode base64 SVG and save to .svg file',
      inputSchema: {
        type: 'object',
        properties: { base64: { type: 'string' }, filename: { type: 'string' } },
        required: ['base64']
      }
    },
    {
      name: 'image_to_base64',
      description: 'Encode image file to base64',
      inputSchema: {
        type: 'object',
        properties: { filePath: { type: 'string' } },
        required: ['filePath']
      }
    },
    {
      name: 'convert_image',
      description: 'Convert image format using sharp',
      inputSchema: {
        type: 'object',
        properties: {
          inputPath: { type: 'string' },
          format: { type: 'string', enum: ['png', 'jpeg', 'webp'] },
          outputName: { type: 'string' }
        },
        required: ['inputPath', 'format']
      }
    },
    {
      name: 'svg_to_png',
      description: 'Render SVG to PNG',
      inputSchema: {
        type: 'object',
        properties: {
          svg: { type: 'string' },
          width: { type: 'number' },
          height: { type: 'number' },
          outputName: { type: 'string' }
        },
        required: ['svg']
      }
    },
    {
      name: 'svg_optimize',
      description: 'Optimize SVG text using SVGO',
      inputSchema: {
        type: 'object',
        properties: { svg: { type: 'string' } },
        required: ['svg']
      }
    }
  ]
}));

const handlers = {
  base64_to_image: (args) => controller.base64ToImage(args),
  base64_to_svg: (args) => controller.base64ToSvg(args),
  image_to_base64: (args) => controller.imageToBase64(args),
  convert_image: (args) => controller.convertImage(args),
  svg_to_png: (args) => controller.svgToPng(args),
  svg_optimize: (args) => controller.svgOptimize(args)
};

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args = {} } = req.params;
  const handler = handlers[name];
  if (!handler) {
    return { content: [{ type: 'text', text: `Unknown tool: ${name}` }], isError: true };
  }

  try {
    const result = await handler(args);
    return { content: [{ type: 'text', text: JSON.stringify(result) }] };
  } catch (e) {
    return { content: [{ type: 'text', text: `Error: ${e.message}` }], isError: true };
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);
