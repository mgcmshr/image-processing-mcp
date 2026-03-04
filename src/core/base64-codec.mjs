export class Base64Codec {
  decode(input) {
    const raw = String(input || '');
    const m = raw.match(/^data:(.+?);base64,(.*)$/);
    const b64 = m ? m[2] : raw;
    return Buffer.from(b64, 'base64');
  }

  encode(buffer) {
    return Buffer.from(buffer).toString('base64');
  }
}
