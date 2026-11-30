import type { OfficeFormat } from '../contracts/office.ts';
import { parseOfficeDocument } from './officeDocument.ts';

self.onmessage = async ({ data }: MessageEvent<{ bytes: ArrayBuffer; format: OfficeFormat }>) => {
  try {
    self.postMessage(await parseOfficeDocument(new Uint8Array(data.bytes), data.format));
  } catch {
    self.postMessage(null);
  }
};
