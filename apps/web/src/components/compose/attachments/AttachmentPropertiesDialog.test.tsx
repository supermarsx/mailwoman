import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@solidjs/testing-library';
import type { AttachmentPolicy } from '../../../api/attachmentPolicy.ts';
import { resetFileHashForTests } from '../../../files/hash/fileHash.ts';
import { formatBytes, formatDateTime, formatNumber } from '../../../i18n/format.ts';
import catalog from '../../../../locales/en/compose-attachments.ftl?raw';
import { AttachmentPropertiesDialog, type AttachmentPropertiesProps } from './AttachmentPropertiesDialog.tsx';
import dialogSource from './AttachmentPropertiesDialog.tsx?raw';
import factsSource from './facts.ts?raw';
import { loadBlob } from './facts.ts';
import { encodedEstimate } from './model.ts';
import type { ComposeAttachment } from './origin.ts';

vi.mock('./facts.ts', async importOriginal => ({ ...await importOriginal<typeof import('./facts.ts')>(), loadBlob: vi.fn() }));

const MIB = 1024 * 1024;
const PNG_1X1 = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='), letter => letter.charCodeAt(0));
/** Stands in for a Blob: jsdom's has no `arrayBuffer`. */
const fakeBlob = (data: Uint8Array): Blob => ({ size: data.length, slice: (a: number, b: number) => ({ arrayBuffer: async () => data.slice(a, b).buffer }) }) as unknown as Blob;
const file = (name: string, size = 1024, blobId = `blob-${name}`, contentType: string | null = 'application/pdf'): ComposeAttachment => ({ name, size, blobId, contentType });
const policy = (over: Partial<AttachmentPolicy> = {}): AttachmentPolicy => ({
  previewAllowed: true, downloadAllowed: true, maxBytes: 0, allowedExtensions: [], blockedExtensions: [], warnExtensions: [],
  allowedMimeTypes: [], blockedMimeTypes: [], warnMimeTypes: [], ...over,
});
function open(files: ComposeAttachment[], indices: number[], extra: Partial<AttachmentPropertiesProps> = {}): { onClose: ReturnType<typeof vi.fn> } {
  const onClose = vi.fn();
  render(() => <AttachmentPropertiesDialog files={files} indices={indices} readable={true} accountId="acct" downloadUrl="/download" onClose={onClose} {...extra}/>);
  return { onClose };
}
const fact = (id: string): string => screen.getByTestId(`compose-attachment-properties-${id}`).textContent ?? '';
const facts = (): Record<string, string> => {
  const terms = [...screen.getByRole('dialog').querySelectorAll('dt')];
  return Object.fromEntries(terms.map(term => [term.textContent ?? '', term.nextElementSibling?.textContent ?? '']));
};

beforeEach(() => { resetFileHashForTests(() => null); vi.mocked(loadBlob).mockReset(); vi.mocked(loadBlob).mockRejectedValue(new Error('unavailable')); });
afterEach(() => { cleanup(); resetFileHashForTests(); vi.unstubAllGlobals(); });

describe('one file', () => {
  it('shows what the list already knows at once', () => {
    open([file('a.pdf'), file('report final.pdf', 1_234_567), file('c.png')], [1], { policy: policy() });
    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(within(dialog).getByRole('heading', { name: 'Attachment properties' }).id).toBe(dialog.getAttribute('aria-labelledby'));
    expect(facts()).toMatchObject({
      Name: 'report final.pdf',
      Size: `${formatBytes(1_234_567)} (${formatNumber(1_234_567)} bytes)`,
      'Size in the message': `about ${formatBytes(encodedEstimate(1_234_567))} (estimate)`,
      'Declared type': 'application/pdf',
      Kind: 'Attachment',
      Position: '2 of 3',
      Storage: 'Stored on the server',
      'Attachment policy': 'Allowed',
      Source: 'Not recorded',
    });
  });
  it('states the policy verdict, a staged file, an unknown size and a file over the limit', () => {
    open([file('run.js', 0, 'mw-local:1', null)], [0], { policy: policy({ warnExtensions: ['js'] }) });
    expect(fact('policy')).toBe('Flagged');
    expect(fact('storage')).toBe('Staged on this device until online');
    expect(fact('size')).toBe('size unknown');
    expect(facts()).not.toHaveProperty('Size in the message');
    cleanup();
    open([file('setup.exe', 40 * MIB)], [0], { policy: policy({ blockedExtensions: ['exe'] }) });
    expect(fact('policy')).toBe('Blocked');
    expect(fact('size')).toContain(`Larger than the ${formatBytes(32 * MIB)} message limit on its own.`);
    cleanup();
    open([file('a.pdf')], [0]);
    expect(fact('policy')).toBe('Not available');
  });
  it('reads a small file by itself: detected type, image size, and a note when the content is not what the extension says', async () => {
    vi.mocked(loadBlob).mockResolvedValue(fakeBlob(PNG_1X1));
    open([file('picture.jpg', PNG_1X1.length, 'blob-1', 'image/jpeg')], [0]);
    await waitFor(() => expect(fact('detected')).toContain('PNG'));
    expect(screen.getByTestId('compose-attachment-properties-mismatch').textContent).toBe('The content does not match the extension .jpg.');
    expect(fact('dimensions')).toBe('1 × 1 pixels');
    expect(loadBlob).toHaveBeenCalledTimes(1);
    expect(vi.mocked(loadBlob).mock.calls[0]![0]).toMatchObject({ blobId: 'blob-1', name: 'picture.jpg' });
    expect(vi.mocked(loadBlob).mock.calls[0]![1]).toEqual({ accountId: 'acct', downloadUrl: '/download' });
  });
  it('renders the shared checksum section over the same bytes, without a second read', async () => {
    vi.mocked(loadBlob).mockResolvedValue(fakeBlob(PNG_1X1));
    open([file('picture.png', PNG_1X1.length, 'blob-1', 'image/png')], [0]);
    await screen.findByTestId('file-checksum', {}, { timeout: 5000 });
    await waitFor(() => expect(screen.getByTestId('file-checksum').dataset['state']).toBe('done'), { timeout: 5000 });
    expect((screen.getByTestId('file-checksum-value').textContent ?? '').replace(/\s/g, '')).toMatch(/^[0-9a-f]{64}$/);
    expect(loadBlob).toHaveBeenCalledTimes(1);
  });
  it('waits for "Show details" above 8 MiB and then reads the file once', async () => {
    vi.mocked(loadBlob).mockResolvedValue(fakeBlob(PNG_1X1));
    open([file('big.png', 9 * MIB, 'blob-big', 'image/png')], [0]);
    await screen.findByTestId('file-checksum', {}, { timeout: 5000 });
    expect(loadBlob).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: `Download and calculate (${formatBytes(9 * MIB)})` })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Show details' }));
    await waitFor(() => expect(fact('detected')).toContain('PNG'));
    await waitFor(() => expect(screen.getByTestId('file-checksum').dataset['state']).toBe('done'), { timeout: 5000 });
    expect(loadBlob).toHaveBeenCalledTimes(1);
  });
  it('says so when the file cannot be read', async () => {
    open([file('a.pdf')], [0]);
    await waitFor(() => expect(fact('detected')).toBe('Could not read the file.'));
  });
  it('stops reading when the dialog closes', async () => {
    let signal: AbortSignal | undefined;
    vi.mocked(loadBlob).mockImplementation((_file, _source, given) => { signal = given; return new Promise(() => {}); });
    open([file('a.pdf')], [0]);
    await waitFor(() => expect(signal).toBeDefined());
    expect(fact('detected')).toBe('Reading the file…');
    expect(signal!.aborted).toBe(false);
    cleanup();
    expect(signal!.aborted).toBe(true);
  });
  it('reads nothing and shows no checksum for a protected draft', async () => {
    open([file('a.pdf')], [0], { readable: false });
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(loadBlob).not.toHaveBeenCalled();
    expect(screen.queryByTestId('compose-attachment-properties-detected')).toBeNull();
    expect(screen.queryByTestId('file-checksum')).toBeNull();
  });
  it('copies the name and hands Rename to the list', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined), onRename = vi.fn();
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    open([file('a.pdf'), file('b.pdf')], [1], { onRename });
    fireEvent.click(screen.getByRole('button', { name: 'Copy name' }));
    await waitFor(() => expect(within(screen.getByRole('dialog')).getAllByRole('status').some(node => node.textContent === 'Copied.')).toBe(true));
    expect(writeText).toHaveBeenCalledWith('b.pdf');
    fireEvent.click(screen.getByRole('button', { name: 'Rename…' }));
    expect(onRename).toHaveBeenCalledExactlyOnceWith(1);
    cleanup();
    open([file('a.pdf')], [0]);
    expect(screen.queryByRole('button', { name: 'Rename…' })).toBeNull();
  });
});

describe('source', () => {
  const from = (origin: ComposeAttachment['origin'], extra: Partial<AttachmentPropertiesProps> = {}): void => { open([{ ...file('a.pdf'), ...(origin ? { origin } : {}) }], [0], { readable: false, ...extra }); };
  it.each([
    ['upload', 'Uploaded from this device'], ['drop', 'Dropped'], ['paste', 'Pasted'], ['cloud', 'From Nextcloud'], ['replace', 'Replaced file'], ['import', 'Imported draft'],
  ] as const)('words %s', (kind, text) => {
    from({ kind, addedAt: 1_796_000_000 });
    expect(fact('source')).toBe(text);
    expect(facts()['Added']).toBe(formatDateTime(1_796_000_000_000));
  });
  it('reads "Not recorded" without a record or with a malformed one, and shows no time', () => {
    from(undefined);
    expect(fact('source')).toBe('Not recorded');
    expect(facts()).not.toHaveProperty('Added');
    cleanup();
    from({ kind: 'teleport' } as unknown as ComposeAttachment['origin']);
    expect(fact('source')).toBe('Not recorded');
  });
  it('names the message a forwarded file came from and opens it', async () => {
    const messageSubject = vi.fn().mockResolvedValue('Invoice 2026'), onOpenMessage = vi.fn();
    from({ kind: 'forward', emailId: 'M7' }, { messageSubject, onOpenMessage });
    await waitFor(() => expect(fact('source')).toMatch(/^Forwarded from .*Invoice 2026/));
    expect(messageSubject).toHaveBeenCalledExactlyOnceWith('M7', expect.any(AbortSignal));
    fireEvent.click(screen.getByRole('button', { name: 'Open that message' }));
    expect(onOpenMessage).toHaveBeenCalledExactlyOnceWith('M7');
  });
  it('says when that message is gone, and offers no button to open it', async () => {
    from({ kind: 'message', emailId: 'M8' }, { messageSubject: vi.fn().mockResolvedValue(null), onOpenMessage: vi.fn() });
    await waitFor(() => expect(fact('source')).toBe('From the message a message that is no longer available'));
    expect(screen.queryByRole('button', { name: 'Open that message' })).toBeNull();
  });
  it('uses the plain wording when the host cannot look the message up', () => {
    from({ kind: 'forward', emailId: 'M7' });
    expect(fact('source')).toBe('Forwarded from a message');
    cleanup();
    from({ kind: 'message', emailId: 'M7' });
    expect(fact('source')).toBe('From a message');
  });
});

describe('a selection', () => {
  it('summarises count, sizes, types and names, and reads no file', async () => {
    open([file('a.pdf', 1000), file('skip.bin', 5), file('photo.png', 3000, 'b3', 'image/png'), file('notes', 0, 'b4', null)], [0, 2, 3]);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByRole('heading', { name: 'Properties of the selection (3)' })).toBeTruthy();
    expect(fact('count')).toBe('3');
    expect(fact('size')).toBe(`at least ${formatBytes(4000)}`);
    expect(fact('types')).toBe('Not recognised, application/pdf, image/png');
    const listed = [...screen.getByTestId('compose-attachment-properties-files').querySelectorAll('li')].map(row => [...row.children].map(cell => cell.textContent));
    expect(listed).toEqual([['a.pdf', formatBytes(1000)], ['photo.png', formatBytes(3000)], ['notes', 'size unknown']]);
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(loadBlob).not.toHaveBeenCalled();
    expect(screen.queryByTestId('file-checksum')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Rename…' })).toBeNull();
  });
  it('gives the exact total when every size is known', () => {
    open([file('a.pdf', 1000), file('b.pdf', 24)], [0, 1]);
    expect(fact('size')).toBe(`${formatBytes(1024)} (${formatNumber(1024)} bytes)`);
  });
});

describe('dialog behaviour', () => {
  it('takes focus, keeps Tab inside, closes on Escape and on Close, and returns focus to the opener', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    const { onClose } = open([file('a.pdf')], [0], { readable: false });
    const dialog = screen.getByRole('dialog');
    expect(dialog.contains(document.activeElement)).toBe(true);
    const controls = [...dialog.querySelectorAll<HTMLElement>('button')];
    controls.at(-1)!.focus();
    expect(fireEvent.keyDown(controls.at(-1)!, { key: 'Tab' })).toBe(false);
    expect(document.activeElement).toBe(controls[0]);
    expect(fireEvent.keyDown(controls[0]!, { key: 'Tab', shiftKey: true })).toBe(false);
    expect(document.activeElement).toBe(controls.at(-1));
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(controls.at(-1)!);
    expect(onClose).toHaveBeenCalledTimes(2);
    cleanup();
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });
});

describe('no hashing of its own', () => {
  it('has no digest code and no checksum strings: both are the shared file-hash module', () => {
    for (const source of [dialogSource, factsSource]) {
      expect(source).not.toMatch(/crypto\.subtle|\.digest\(|sha-?256\s*\(/i);
    }
    expect(dialogSource).toMatch(/files\/hash\/ChecksumSection\.tsx/);
    expect(factsSource).toMatch(/export \{ hashBlob[^}]*\} from '..\/..\/..\/files\/hash\/fileHash\.ts'/);
    expect(catalog).not.toMatch(/^compose-attachments-[a-z-]*(checksum|hash|sha|fingerprint)/m);
    expect(catalog).not.toMatch(/=.*\b(checksum|SHA-256|fingerprint)\b/i);
  });
});
