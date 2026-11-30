import { createEffect, createSignal, onCleanup, Show, type JSX } from 'solid-js';
import { apiFetch } from '../api/http.ts';
import { MessageLoading } from '../components/MessageLoading.tsx';
import { OFFICE_MAX_BYTES, officeFormatFor, type OfficeFormat } from '../contracts/office.ts';
import type { ViewerProps } from '../contracts/viewer.ts';
import { filePreviews } from './filePreviewPreferences.ts';
import type { OfficeDocument } from './officeDocument.ts';
import { escapeHtml, SANDBOX_TOKENS } from './sandbox.ts';
import UnsupportedViewer from './UnsupportedViewer.tsx';

/** The opaque srcdoc inherits the shell's strict style policy. Use native table
 * borders and section breaks so the preview needs neither inline CSS nor resources. */
export function officeFrame(doc: OfficeDocument, format: OfficeFormat, name: string): string | undefined {
  if (!doc.sections.some(section => section.title || section.blocks.length)) return undefined;
  const text = (value: string) => escapeHtml(value).replace(/\r\n?|\n/g, '<br>');
  const sections = doc.sections.map(section => {
    const title = section.title ? `<h1 dir="auto">${text(section.title)}</h1>` : '';
    const blocks = section.blocks.map(block => {
      if (block.kind === 'table') {
        const rows = block.rows.map(row => `<tr>${row.map(cell => `<td dir="auto">${text(cell)}</td>`).join('')}</tr>`).join('');
        return `<table border="1" cellpadding="5" cellspacing="0"><tbody>${rows}</tbody></table>`;
      }
      const tag = block.kind === 'heading' ? 'h2' : 'p';
      return `<${tag} dir="auto">${text(block.text)}</${tag}>`;
    }).join('');
    return `<section>${title}${blocks}</section>`;
  }).join('<hr>');
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; base-uri 'none'; form-action 'none'"><meta name="color-scheme" content="light dark"><meta name="referrer" content="no-referrer"><title>${escapeHtml(name)}</title></head><body><main class="${format}">${sections}</main></body></html>`;
}

async function readDocument(url: string, format: OfficeFormat, maxBytes: number, signal: AbortSignal): Promise<OfficeDocument> {
  if (!url.startsWith('blob:')) throw new Error('Expected local attachment');
  const response = await apiFetch(url, { signal });
  if (!response.ok) throw new Error('Attachment unavailable');
  const blob = await response.blob();
  if (blob.size > maxBytes) throw new Error('Office preview size limit');
  const bytes = await blob.arrayBuffer();
  signal.throwIfAborted();
  const worker = new Worker(new URL('./officePreview.worker.ts', import.meta.url), { type: 'module' });
  let timer: ReturnType<typeof setTimeout> | undefined;
  let abort: (() => void) | undefined;
  try {
    return await new Promise<OfficeDocument>((resolve, reject) => {
      const failed = () => reject(new Error('Office preview unavailable'));
      abort = failed;
      signal.addEventListener('abort', abort, { once: true });
      timer = setTimeout(failed, 12_000);
      worker.onerror = failed;
      worker.onmessageerror = failed;
      worker.onmessage = ({ data }: MessageEvent<OfficeDocument | null>) => data ? resolve(data) : failed();
      worker.postMessage({ bytes, format }, [bytes]);
    });
  } finally {
    worker.terminate();
    clearTimeout(timer);
    if (abort) signal.removeEventListener('abort', abort);
  }
}

export default function OfficeViewer(props: ViewerProps): JSX.Element {
  const [frame, setFrame] = createSignal<string>();
  const [loading, setLoading] = createSignal(true);
  createEffect(() => {
    const url = props.blobUrl, name = props.name, format = officeFormatFor(props.mime, name);
    const maxBytes = Math.min(OFFICE_MAX_BYTES, filePreviews().maxBytes);
    const request = new AbortController();
    onCleanup(() => request.abort());
    setFrame(undefined);
    if (!format || props.part.size > maxBytes) { setLoading(false); return; }
    setLoading(true);
    void readDocument(url, format, maxBytes, request.signal)
      .then(doc => { if (!request.signal.aborted) setFrame(officeFrame(doc, format, name)); })
      .catch(() => { /* The original remains available through the existing fallback. */ })
      .finally(() => { if (!request.signal.aborted) setLoading(false); });
  });
  return <Show when={!loading()} fallback={<MessageLoading/>}>
    <Show when={frame()} fallback={<UnsupportedViewer {...props}/>}>{source =>
      <iframe class="mw-viewer__frame" sandbox={SANDBOX_TOKENS} referrerPolicy="no-referrer" title={props.name} srcdoc={source()}/>
    }</Show>
  </Show>;
}
