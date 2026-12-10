import { createMemo, type Accessor } from 'solid-js';
import { lazyLayer } from '../../components/lazyLayers.ts';

const qrModule = lazyLayer(() => import('./qr.ts'));

export function createQrSvg(value: Accessor<string | undefined>): Accessor<string | undefined> {
  return createMemo(() => {
    const text = value();
    if (text === undefined) return undefined;
    const qr = qrModule();
    if (qr === undefined) return undefined;
    try {
      return qr.qrToSvg(qr.encodeQr(text));
    } catch {
      return undefined;
    }
  });
}
