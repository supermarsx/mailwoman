// @vitest-environment node
// Node's own Blob is used here: the archive is built from Blobs and read back.
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AttachmentPolicy } from '../../../api/attachmentPolicy.ts';
import { apiFetch } from '../../../api/http.ts';
import type { AttachedFile } from '../../../modules/nextcloud/service.ts';
import { readLocalAttachment } from '../../../viewers/attachments.ts';
import { buildZip } from '../../../viewers/zipStore.ts';
import { ArchiveError, ZIP_MAX_BYTES, ZIP_MAX_FILES, archiveFileName, downloadComposeArchive, planArchive, safeEntryName, uniqueNames } from './archive.ts';

vi.mock('../../../api/http.ts', () => ({ apiFetch: vi.fn() }));
vi.mock('../../../api/transport.ts', () => ({ transportBase: () => '' }));
vi.mock('../../../viewers/attachments.ts', () => ({
  buildDownloadUrl: (_template: string, ref: { accountId: string; blobId: string }) => `https://mail.example/jmap/download/${ref.accountId}/${ref.blobId}`,
  readLocalAttachment: vi.fn(),
}));
afterEach(() => { vi.resetAllMocks(); });

const enc = new TextEncoder();
const file = (name: string, size = 3, blobId = `b-${name}`, contentType: string | null = null): AttachedFile => ({ name, size, blobId, contentType });
const policy = (over: Partial<AttachmentPolicy> = {}): AttachmentPolicy => ({
  previewAllowed: true, downloadAllowed: true, maxBytes: 0, allowedExtensions: [], blockedExtensions: [], warnExtensions: [],
  allowedMimeTypes: [], blockedMimeTypes: [], warnMimeTypes: [], ...over,
});
const source = { accountId: 'acct', downloadUrl: '/template' };
const respond = (text: string, status = 200): Response => new Response(text, { status });
function saver(): { save: (blob: Blob, name: string) => void; saved: { blob: Blob; name: string }[] } {
  const saved: { blob: Blob; name: string }[] = [];
  return { saved, save: (blob, name) => { saved.push({ blob, name }); } };
}

describe('planArchive', () => {
  it('keeps list order and names the archive after the subject', () => {
    const plan = planArchive([file('c.txt'), file('a.txt'), file('b.txt')], { subject: 'Q3 report: final?' });
    expect(plan.entries.map(entry => [entry.index, entry.name])).toEqual([[0, 'c.txt'], [1, 'a.txt'], [2, 'b.txt']]);
    expect(plan).toMatchObject({ blocked: 0, flagged: 0, bytes: 9, single: false, refusal: null, archiveName: 'Q3 report final attachments.zip' });
  });
  it('takes only the attachment rows it is given: images in the body are not rows and are never included', () => {
    // The composer keeps body images in a separate signal; planArchive has no parameter for them.
    expect(planArchive.length).toBeLessThanOrEqual(2);
    expect(planArchive([file('only.pdf')]).entries).toHaveLength(1);
  });
  it('leaves out and counts blocked and flagged rows', () => {
    const rules = policy({ blockedExtensions: ['exe'], warnExtensions: ['js'] });
    const plan = planArchive([file('a.txt'), file('setup.exe'), file('run.js'), file('b.txt')], { policy: rules });
    expect(plan.entries.map(entry => entry.name)).toEqual(['a.txt', 'b.txt']);
    expect(plan).toMatchObject({ blocked: 1, flagged: 1, refusal: null });
  });
  it('has nothing to save when downloads are off or every row is refused', () => {
    expect(planArchive([file('a.txt'), file('b.txt')], { policy: policy({ downloadAllowed: false }) })).toMatchObject({ entries: [], blocked: 2, refusal: 'none' });
    expect(planArchive([])).toMatchObject({ refusal: 'none' });
  });
  it('numbers duplicate names before the extension, without regard to case', () => {
    const plan = planArchive([file('Report.pdf'), file('report.PDF'), file('report.pdf'), file('notes'), file('notes'), file('report (2).pdf')]);
    expect(plan.entries.map(entry => entry.name)).toEqual(['Report.pdf', 'report (2).PDF', 'report (3).pdf', 'notes', 'notes (2)', 'report (2) (2).pdf']);
    expect(new Set(plan.entries.map(entry => entry.name.toLowerCase())).size).toBe(6);
  });
  it('plans a subset in list order with the same naming', () => {
    const plan = planArchive([file('a.txt'), file('b.txt'), file('a.txt'), file('d.txt')], { indices: [3, 2, 0] });
    expect(plan.entries.map(entry => [entry.index, entry.name])).toEqual([[0, 'a.txt'], [2, 'a (2).txt'], [3, 'd.txt']]);
  });
  it('marks one allowed file as a direct save', () => {
    expect(planArchive([file('a.txt'), file('setup.exe')], { policy: policy({ blockedExtensions: ['exe'] }) })).toMatchObject({ single: true, refusal: null });
  });
  it('refuses more than 200 files and more than 200 MiB, and accepts exactly the caps', () => {
    const many = Array.from({ length: ZIP_MAX_FILES + 1 }, (_, i) => file(`f${i}.txt`, 1));
    expect(planArchive(many).refusal).toBe('files');
    expect(planArchive(many.slice(0, ZIP_MAX_FILES)).refusal).toBeNull();
    expect(planArchive([file('a.bin', ZIP_MAX_BYTES), file('b.bin', 1)]).refusal).toBe('bytes');
    expect(planArchive([file('a.bin', ZIP_MAX_BYTES - 1), file('b.bin', 1)]).refusal).toBeNull();
    expect(ZIP_MAX_FILES).toBe(200);
    expect(ZIP_MAX_BYTES).toBe(200 * 1024 * 1024);
  });
  it('makes names safe', () => {
    expect(safeEntryName('a/b\\c:d*e?.txt')).toBe('a_b_c_d_e_.txt');
    expect(safeEntryName('line\nbreak.txt')).toBe('line_break.txt');
    expect(safeEntryName('')).toBe('attachment');
    expect(safeEntryName('..')).toBe('attachment');
    const long = safeEntryName(`${'x'.repeat(300)}.pdf`);
    expect(long).toHaveLength(120);
    expect(long.endsWith('.pdf')).toBe(true);
    expect(uniqueNames(['a', 'A', 'a'])).toEqual(['a', 'A (2)', 'a (3)']);
    expect(archiveFileName('')).toBe('attachments.zip');
    expect(archiveFileName(undefined)).toBe('attachments.zip');
    expect(archiveFileName('  ..\\..\\x  ')).toBe('x attachments.zip');
    expect(archiveFileName('s'.repeat(200))).toBe(`${'s'.repeat(80)} attachments.zip`);
  });
});

describe('downloadComposeArchive', () => {
  it('fetches nothing and saves nothing when the plan is over a cap', async () => {
    const store = saver();
    for (const plan of [
      planArchive(Array.from({ length: ZIP_MAX_FILES + 1 }, (_, i) => file(`f${i}`, 1))),
      planArchive([file('a.bin', ZIP_MAX_BYTES), file('b.bin', 1)]),
      planArchive([]),
    ]) await expect(downloadComposeArchive(plan, { ...source, save: store.save })).rejects.toMatchObject({ name: 'ArchiveError', failure: 'refused' });
    expect(apiFetch).not.toHaveBeenCalled();
    expect(readLocalAttachment).not.toHaveBeenCalled();
    expect(store.saved).toEqual([]);
  });
  it('saves one ZIP with the planned names in list order, through the download=true URL', async () => {
    vi.mocked(apiFetch).mockImplementation(async (url) => respond(`bytes of ${String(url).split('/').pop()!.split('?')[0]}`));
    const store = saver();
    const result = await downloadComposeArchive(planArchive([file('b.txt'), file('Résumé.pdf'), file('b.txt', 3, 'other')], { subject: 'Hello' }), { ...source, save: store.save });
    expect(result).toEqual({ kind: 'zip', name: 'Hello attachments.zip', count: 3 });
    expect(vi.mocked(apiFetch).mock.calls.map(call => call[0])).toEqual([
      'https://mail.example/jmap/download/acct/b-b.txt?download=true',
      'https://mail.example/jmap/download/acct/b-R%C3%A9sum%C3%A9.pdf?download=true',
      'https://mail.example/jmap/download/acct/other?download=true',
    ]);
    expect(store.saved).toHaveLength(1);
    expect(store.saved[0]!.name).toBe('Hello attachments.zip');
    const expected = buildZip([
      { name: 'b.txt', data: enc.encode('bytes of b-b.txt') },
      { name: 'Résumé.pdf', data: enc.encode('bytes of b-R%C3%A9sum%C3%A9.pdf') },
      { name: 'b (2).txt', data: enc.encode('bytes of other') },
    ]);
    expect(Buffer.from(await store.saved[0]!.blob.arrayBuffer()).equals(Buffer.from(await expected.arrayBuffer()))).toBe(true);
  });
  it('saves a single allowed file as it is, under its own name', async () => {
    vi.mocked(apiFetch).mockResolvedValue(respond('one'));
    const store = saver();
    const result = await downloadComposeArchive(planArchive([file('a:b.txt')]), { ...source, save: store.save });
    expect(result).toEqual({ kind: 'file', name: 'a_b.txt', count: 1 });
    expect(await store.saved[0]!.blob.text()).toBe('one');
  });
  it('reads a file staged on this device without a request', async () => {
    vi.mocked(readLocalAttachment).mockResolvedValue(new Blob(['local bytes']));
    vi.mocked(apiFetch).mockResolvedValue(respond('server'));
    const store = saver();
    await downloadComposeArchive(planArchive([file('staged.txt', 11, 'mw-local:abc'), file('up.txt', 6)]), { ...source, save: store.save });
    expect(readLocalAttachment).toHaveBeenCalledTimes(1);
    expect(vi.mocked(readLocalAttachment).mock.calls[0]![0]).toBe('mw-local:abc');
    expect(apiFetch).toHaveBeenCalledTimes(1);
    expect(store.saved).toHaveLength(1);
  });
  it('names the file that failed and saves nothing', async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce(respond('ok')).mockResolvedValueOnce(respond('', 403)).mockResolvedValueOnce(respond('ok'));
    const store = saver();
    const error = await downloadComposeArchive(planArchive([file('a.txt'), file('b.txt'), file('c.txt')]), { ...source, save: store.save }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ArchiveError);
    expect(error).toMatchObject({ failure: 'file', fileName: 'b.txt' });
    expect(apiFetch).toHaveBeenCalledTimes(2);
    expect(store.saved).toEqual([]);
  });
  it('saves nothing without an account or a download URL', async () => {
    const store = saver();
    await expect(downloadComposeArchive(planArchive([file('a.txt'), file('b.txt')]), { accountId: null, downloadUrl: '/t', save: store.save })).rejects.toMatchObject({ failure: 'file', fileName: 'a.txt' });
    expect(apiFetch).not.toHaveBeenCalled();
    expect(store.saved).toEqual([]);
  });
  it('stops and saves nothing when aborted between files', async () => {
    const controller = new AbortController();
    vi.mocked(apiFetch).mockImplementation(async () => { const response = respond('abc'); controller.abort(); return response; });
    const store = saver();
    await expect(downloadComposeArchive(planArchive([file('a.txt'), file('b.txt')]), { ...source, signal: controller.signal, save: store.save })).rejects.toMatchObject({ name: 'AbortError' });
    expect(apiFetch).toHaveBeenCalledTimes(1);
    expect(store.saved).toEqual([]);
  });
  it('does not start when already aborted', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(downloadComposeArchive(planArchive([file('a.txt'), file('b.txt')]), { ...source, signal: controller.signal, save: saver().save })).rejects.toMatchObject({ name: 'AbortError' });
    expect(apiFetch).not.toHaveBeenCalled();
  });
  it('holds the byte cap for the bytes actually read when a declared size was unknown', async () => {
    vi.mocked(apiFetch).mockImplementation(async () => respond('123456'));
    const store = saver();
    const plan = planArchive([file('a.bin', 0), file('b.bin', 0)]);
    expect(plan.refusal).toBeNull();
    await expect(downloadComposeArchive(plan, { ...source, save: store.save, maxBytes: 10 })).rejects.toMatchObject({ failure: 'bytes' });
    expect(store.saved).toEqual([]);
  });
});
