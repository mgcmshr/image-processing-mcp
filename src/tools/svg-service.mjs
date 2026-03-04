import { optimize } from 'svgo';

export class SvgService {
  optimize(svgText) {
    const result = optimize(String(svgText), { multipass: true });
    return result.data;
  }
}
