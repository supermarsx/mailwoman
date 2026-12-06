import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@solidjs/testing-library';
import { createSignal } from 'solid-js';
import { activateAccountPreferences, preferenceAccount, suspendAccountPreferences } from '../../../api/accountPreferenceLifecycle.ts';
import type { AttachmentPolicy } from '../../../api/attachmentPolicy.ts';
import { uploadBlob } from '../../../api/jmap.ts';
import { formatBytes } from '../../../i18n/format.ts';
import { toasts } from '../../toast/index.ts';
import { dragCarriesContent } from '../insert/dropPolicy.ts';
import { downloadComposeArchive } from './archive.ts';
import { COMPOSE_ATTACHMENT_DRAG_TYPE, ComposeAttachments, VIEW_STORAGE_KEY, type ComposeAttachmentsProps } from './ComposeAttachments.tsx';
import listSource from './ComposeAttachments.tsx?raw';
import rowSource from './AttachmentRow.tsx?raw';
import { COMPOSE_TOTAL_LIMIT_BYTES } from './model.ts';
import type { ComposeAttachment } from './origin.ts';

vi.mock('./archive.ts', async importOriginal => ({ ...await importOriginal<typeof import('./archive.ts')>(), downloadComposeArchive: vi.fn() }));
// The Properties dialog reads the file through loadBlob: no network in tests.
vi.mock('./facts.ts', async importOriginal => ({ ...await importOriginal<typeof import('./facts.ts')>(), loadBlob: vi.fn(() => Promise.reject(new Error('not available in tests'))) }));
vi.mock('../../../api/jmap.ts', async importOriginal => ({ ...await importOriginal<typeof import('../../../api/jmap.ts')>(), uploadBlob: vi.fn() }));

const MIB = 1024 * 1024;
const file = (name: string, size = 1024, blobId = `blob-${name}`, contentType: string | null = 'application/octet-stream'): ComposeAttachment => ({ name, size, blobId, contentType });
const three = (): ComposeAttachment[] => [file('a.pdf', 1024), file('b.txt', 2048), file('c.png', 4096)];
const five = (): ComposeAttachment[] => [file('a.pdf'), file('b.txt'), file('c.png'), file('d.doc'), file('e.zip')];
const policy = (over: Partial<AttachmentPolicy> = {}): AttachmentPolicy => ({
  previewAllowed: true, downloadAllowed: true, maxBytes: 0, allowedExtensions: [], blockedExtensions: [], warnExtensions: [],
  allowedMimeTypes: [], blockedMimeTypes: [], warnMimeTypes: [], ...over,
});

interface Mounted {
  files: () => ComposeAttachment[];
  setFiles: (next: ComposeAttachment[]) => void;
  setDisabled: (value: boolean) => void;
  changes: ComposeAttachment[][];
  onOpen: ReturnType<typeof vi.fn>;
  onDownload: ReturnType<typeof vi.fn>;
  onAttach: ReturnType<typeof vi.fn>;
}
function mount(initial: ComposeAttachment[], extra: Partial<ComposeAttachmentsProps> & { dir?: 'rtl' | 'ltr'; noOpen?: boolean } = {}): Mounted {
  const [files, setFiles] = createSignal(initial);
  const [disabled, setDisabled] = createSignal(extra.disabled === true);
  const changes: ComposeAttachment[][] = [];
  const onOpen = vi.fn(), onDownload = vi.fn(), onAttach = vi.fn();
  const { dir, noOpen, ...props } = extra;
  render(() => (
    <div dir={dir}>
      <input aria-label="Subject" data-testid="subject"/>
      <div contentEditable={true} tabIndex={0} data-testid="body"/>
      <ComposeAttachments
        files={files()} onChange={(next) => { changes.push(next); setFiles(next); }}
        owner={preferenceAccount()} accountId="acct" downloadUrl="/download/{accountId}/{blobId}" uploadUrl="/upload/{accountId}" maxUploadSize={50_000_000}
        readable={true} subject="Quarterly report" onAttachFiles={onAttach} onOpenAttachment={noOpen ? undefined : onOpen} onDownloadAttachment={onDownload}
        {...props} disabled={disabled()}
      />
    </div>
  ));
  return { files, setFiles, setDisabled, changes, onOpen, onDownload, onAttach };
}
const list = (): HTMLElement => screen.getByTestId('compose-attachments');
const rows = (): HTMLElement[] => within(list()).queryAllByRole('listitem');
const names = (): string[] => rows().map(row => row.querySelector('span[title]')?.textContent ?? '<editing>');
const status = (): string => screen.getByTestId('compose-attachments-status').textContent ?? '';
const selected = (): number[] => rows().flatMap((row, index) => (row.dataset['selected'] === 'true' ? [index] : []));
const key = (target: Element, name: string, modifiers: KeyboardEventInit = {}): boolean => fireEvent.keyDown(target, { key: name, ...modifiers });
const menuIds = (): string[] => [...document.querySelectorAll<HTMLElement>('[role="menu"] [data-action-id]')].map(item => item.dataset['actionId']!);
const menuItem = (id: string): HTMLElement => {
  const found = document.querySelector<HTMLElement>(`[role="menu"] [data-action-id="${id}"]`);
  if (!found) throw new Error(`no menu item ${id}; have ${menuIds().join(', ')}`);
  return found;
};
const choose = (id: string): void => { fireEvent.click(menuItem(id)); };
const renameInput = (): HTMLInputElement => within(screen.getByTestId('compose-attachment-rename')).getByRole('textbox') as HTMLInputElement;
const undo = (): void => { void toasts().at(-1)!.action!.run(); };
const flush = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 0));
/** A minimal DataTransfer: jsdom has none. */
function transfer(): DataTransfer {
  const data = new Map<string, string>();
  return {
    setData: (type: string, value: string) => { data.set(type, value); },
    getData: (type: string) => data.get(type) ?? '',
    get types() { return [...data.keys()]; },
    effectAllowed: 'uninitialized', dropEffect: 'none',
  } as unknown as DataTransfer;
}

/** Drag events with pointer coordinates (jsdom has no DragEvent to carry them). */
function drag(type: 'dragstart' | 'dragover' | 'drop' | 'dragend', target: Element, dataTransfer: DataTransfer, clientX = 0): void {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX });
  Object.defineProperty(event, 'dataTransfer', { value: dataTransfer });
  fireEvent(target, event);
}

beforeEach(() => { activateAccountPreferences('acct', 'authority'); });
afterEach(() => { cleanup(); suspendAccountPreferences(); vi.clearAllMocks(); vi.restoreAllMocks(); vi.unstubAllGlobals(); try { localStorage.removeItem(VIEW_STORAGE_KEY); } catch { /* storage stubbed */ } });

describe('rows and sizes', () => {
  it('renders nothing for an empty list', () => {
    mount([]);
    expect(screen.queryByTestId('compose-attachments')).toBeNull();
    expect(screen.queryByTestId('compose-attachments-root')).toBeNull();
  });
  it('has one list item per file, the name alone in its element, and the size beside every name', () => {
    mount([...three(), file('mystery.bin', 0)]);
    expect(list().getAttribute('aria-label')).toBe('Attachments');
    expect(list().querySelectorAll('li')).toHaveLength(4);
    for (const name of ['a.pdf', 'b.txt', 'c.png', 'mystery.bin']) expect(within(list()).getByText(name).tagName).toBe('SPAN');
    expect(rows().map(row => within(row).getByTestId('compose-attachment-size').textContent)).toEqual([formatBytes(1024), formatBytes(2048), formatBytes(4096), 'size unknown']);
    expect(within(rows()[0]!).getByRole('button', { name: /Remove.*a\.pdf/ })).toBeTruthy();
  });
  it('is one tab stop: only the focused row and its controls are reachable by Tab', async () => {
    mount(three());
    await flush();
    expect(rows().map(row => row.tabIndex)).toEqual([0, -1, -1]);
    expect([...rows()[0]!.querySelectorAll<HTMLElement>('button, input')].every(control => control.tabIndex === 0)).toBe(true);
    expect([...rows()[1]!.querySelectorAll<HTMLElement>('button, input')].every(control => control.tabIndex === -1)).toBe(true);
  });
});

describe('summary line', () => {
  it('states the count and the total against the limit', () => {
    mount(three());
    expect(screen.getByTestId('compose-attachments-summary').textContent).toBe(`3 files · ${formatBytes(7168)} of ${formatBytes(COMPOSE_TOTAL_LIMIT_BYTES)}`);
    expect(screen.queryByTestId('compose-attachments-limit')).toBeNull();
    expect(screen.getByTestId('compose-attachments-root').dataset['limit']).toBe('ok');
  });
  it('uses the singular, says "at least" for an unknown size, and counts images in the body', () => {
    const view = mount([file('a.pdf', 1024)], { inline: [{ size: 100 }, { size: 200 }] });
    expect(screen.getByTestId('compose-attachments-summary').textContent).toBe(`1 file · ${formatBytes(1024)} of ${formatBytes(COMPOSE_TOTAL_LIMIT_BYTES)} · Images in the body: 2 (${formatBytes(300)})`);
    view.setFiles([file('a.pdf', 1024), file('b.bin', 0)]);
    expect(screen.getByTestId('compose-attachments-summary').textContent).toContain(`2 files · at least ${formatBytes(1024)} of`);
  });
  it('warns from 80 % and says sending will be refused over the limit, without disabling anything', () => {
    const view = mount([file('big.bin', 26 * MIB)]);
    expect(screen.getByTestId('compose-attachments-limit').textContent).toBe(`Close to the ${formatBytes(COMPOSE_TOTAL_LIMIT_BYTES)} message limit.`);
    expect(screen.getByTestId('compose-attachments-root').dataset['limit']).toBe('near');
    view.setFiles([file('big.bin', 26 * MIB), file('more.bin', 7 * MIB)]);
    expect(screen.getByTestId('compose-attachments-limit').textContent).toBe(`Over the ${formatBytes(COMPOSE_TOTAL_LIMIT_BYTES)} message limit; sending will be refused.`);
    expect(screen.getByTestId('compose-attachments-root').dataset['limit']).toBe('over');
    expect(rows().every(row => row.dataset['over'] === undefined)).toBe(true);
  });
  it('marks a row that is over the limit on its own', () => {
    mount([file('huge.iso', 40 * MIB), file('small.txt', 10)]);
    expect(rows()[0]!.dataset['over']).toBe('true');
    expect(rows()[0]!.textContent).toContain(`Larger than the ${formatBytes(COMPOSE_TOTAL_LIMIT_BYTES)} message limit on its own.`);
    expect(rows()[1]!.dataset['over']).toBeUndefined();
  });
});

describe('context menu', () => {
  const ROW = ['open', 'download', 'archive', 'rename', 'replace', 'copy-name', 'move', 'sort', 'select', 'select-all', 'remove', 'remove-all', 'properties'];
  it('opens on right-click, the Menu key, Shift+F10 and the row button, with the row item set', () => {
    mount(three());
    fireEvent.contextMenu(rows()[1]!);
    expect(menuIds()).toEqual(ROW);
    expect(screen.getByRole('menu').getAttribute('aria-label')).toBe('Attachment actions');
    key(screen.getByRole('menu'), 'Escape');
    expect(screen.queryByRole('menu')).toBeNull();
    key(rows()[1]!, 'ContextMenu');
    expect(menuIds()).toEqual(ROW);
    key(screen.getByRole('menu'), 'Escape');
    key(rows()[2]!, 'F10', { shiftKey: true });
    expect(menuIds()).toEqual(ROW);
    key(screen.getByRole('menu'), 'Escape');
    fireEvent.click(within(rows()[0]!).getByTestId('compose-attachment-menu'));
    expect(menuIds()).toEqual(ROW);
  });
  it('disables Move earlier on the first row and Move later on the last, with the reason', () => {
    mount(three());
    fireEvent.contextMenu(rows()[0]!);
    choose('move');
    expect(menuItem('move/earlier').getAttribute('aria-disabled')).toBe('true');
    expect(menuItem('move/earlier').title).toBe('Already first.');
    expect(menuItem('move/first').getAttribute('aria-disabled')).toBe('true');
    expect(menuItem('move/later').getAttribute('aria-disabled')).toBe('false');
    choose('move/last');
    expect(names()).toEqual(['b.txt', 'c.png', 'a.pdf']);
    expect(status()).toMatch(/a\.pdf.* moved to position 3 of 3\./);
  });
  it('hides Open, Download and the archive for a protected draft, and keeps the rest', () => {
    mount(three(), { readable: false });
    fireEvent.contextMenu(rows()[0]!);
    expect(menuIds()).toEqual(['rename', 'replace', 'copy-name', 'move', 'sort', 'select', 'select-all', 'remove', 'remove-all', 'properties']);
    expect(screen.queryByTestId('compose-attachments-archive')).toBeNull();
    expect(within(rows()[0]!).queryByRole('button', { name: /Preview/ })).toBeNull();
    expect(within(rows()[0]!).queryByRole('button', { name: /Download/ })).toBeNull();
  });
  it('shows Open disabled with a reason when the host gives no handler', () => {
    mount(three(), { noOpen: true });
    fireEvent.contextMenu(rows()[0]!);
    expect(menuItem('open').getAttribute('aria-disabled')).toBe('true');
    expect(menuItem('open').title).toBe('Not available for this file right now.');
  });
  it('opens and downloads through the host', () => {
    const view = mount(three());
    fireEvent.contextMenu(rows()[1]!);
    choose('open');
    expect(view.onOpen).toHaveBeenCalledExactlyOnceWith({ blobId: 'blob-b.txt', name: 'b.txt', size: 2048, mime: 'application/octet-stream' });
    fireEvent.contextMenu(rows()[1]!);
    choose('download');
    expect(view.onDownload).toHaveBeenCalledTimes(1);
    rows()[2]!.focus();
    key(rows()[2]!, 'Enter');
    expect(view.onOpen).toHaveBeenCalledTimes(2);
  });
  it('offers the list menu from the summary button and a right-click between rows', () => {
    const view = mount(three());
    fireEvent.click(screen.getByTestId('compose-attachments-list-menu'));
    expect(menuIds()).toEqual(['attach', 'archive', 'sort', 'view', 'select-all', 'remove-all']);
    choose('sort');
    choose('sort/size-desc');
    expect(names()).toEqual(['c.png', 'b.txt', 'a.pdf']);
    expect(status()).toBe('Sorted: Size, largest first.');
    undo();
    expect(names()).toEqual(['a.pdf', 'b.txt', 'c.png']);
    fireEvent.contextMenu(list());
    choose('remove-all');
    expect(view.files()).toEqual([]);
    undo();
    expect(view.files().map(item => item.name)).toEqual(['a.pdf', 'b.txt', 'c.png']);
  });
  it('shows "Order added" disabled until every row records when it was added', () => {
    const view = mount(three());
    fireEvent.click(screen.getByTestId('compose-attachments-list-menu'));
    choose('sort');
    expect(menuItem('sort/added').getAttribute('aria-disabled')).toBe('true');
    expect(menuItem('sort/added').title).toBe('Not every file records when it was added.');
    key(document.activeElement!, 'Escape');
    key(document.activeElement!, 'Escape');
    view.setFiles([{ ...file('late'), origin: { kind: 'upload', addedAt: 9 } }, { ...file('early'), origin: { kind: 'drop', addedAt: 1 } }]);
    fireEvent.click(screen.getByTestId('compose-attachments-list-menu'));
    choose('sort');
    choose('sort/added');
    expect(names()).toEqual(['early', 'late']);
  });
  it('copies the name and reports a refusal', async () => {
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('denied'));
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    mount(three());
    fireEvent.contextMenu(rows()[0]!);
    choose('copy-name');
    await waitFor(() => expect(status()).toBe('Copied.'));
    expect(writeText).toHaveBeenCalledWith('a.pdf');
    fireEvent.contextMenu(rows()[0]!);
    choose('copy-name');
    await waitFor(() => expect(status()).toBe('Could not copy to the clipboard.'));
    expect(toasts().at(-1)!.message).toBe('Could not copy to the clipboard.');
    vi.unstubAllGlobals();
  });
  it('attaches files through the host from the list menu', () => {
    const view = mount(three());
    const input = screen.getByTestId('compose-attachments-attach-input') as HTMLInputElement;
    const picked = new File(['x'], 'new.txt');
    Object.defineProperty(input, 'files', { configurable: true, value: [picked] });
    fireEvent.change(input);
    expect(view.onAttach).toHaveBeenCalledExactlyOnceWith([picked]);
  });
});

describe('rename', () => {
  it('starts on F2 with the stem selected, commits on Enter and changes only the name', () => {
    const view = mount(three());
    key(rows()[0]!, 'F2');
    const input = renameInput();
    expect(document.activeElement).toBe(input);
    expect([input.selectionStart, input.selectionEnd]).toEqual([0, 1]);
    expect(input.getAttribute('aria-label')).toMatch(/New name for .*a\.pdf/);
    fireEvent.input(input, { target: { value: 'Résumé final.pdf' } });
    key(input, 'Enter');
    expect(view.changes.at(-1)![0]).toEqual({ name: 'Résumé final.pdf', size: 1024, blobId: 'blob-a.pdf', contentType: 'application/octet-stream' });
    expect(names()).toEqual(['Résumé final.pdf', 'b.txt', 'c.png']);
    expect(status()).toMatch(/Renamed .*a\.pdf.* to .*Résumé final\.pdf.*\./);
    undo();
    expect(names()).toEqual(['a.pdf', 'b.txt', 'c.png']);
  });
  it('cancels on Escape and returns focus to the row', async () => {
    const view = mount(three());
    key(rows()[1]!, 'F2');
    fireEvent.input(renameInput(), { target: { value: 'other.txt' } });
    key(renameInput(), 'Escape');
    await flush();
    expect(view.changes).toEqual([]);
    expect(screen.queryByTestId('compose-attachment-rename')).toBeNull();
    expect(document.activeElement).toBe(rows()[1]);
  });
  it('starts from the menu and from a double click on the name', () => {
    mount(three());
    fireEvent.contextMenu(rows()[2]!);
    choose('rename');
    expect(renameInput().value).toBe('c.png');
    key(renameInput(), 'Escape');
    fireEvent.dblClick(within(list()).getByText('b.txt'));
    expect(renameInput().value).toBe('b.txt');
  });
  it.each([
    ['', 'Enter a name.'],
    ['a/b.pdf', 'The name cannot contain / or \\.'],
    ['what?.pdf', 'The name cannot contain : * ? " < > |'],
    ['invoice‮fdp.exe', 'The name contains a text-direction character that can hide the real extension.'],
    [`${'x'.repeat(260)}.pdf`, 'The name is longer than 255 bytes.'],
  ])('refuses %j, names the reason and keeps the field open', (value, reason) => {
    const view = mount(three());
    key(rows()[0]!, 'F2');
    fireEvent.input(renameInput(), { target: { value } });
    key(renameInput(), 'Enter');
    expect(screen.getByRole('alert').textContent).toBe(reason);
    expect(renameInput().getAttribute('aria-invalid')).toBe('true');
    expect(view.changes).toEqual([]);
  });
  it('refuses a name the attachment policy blocks', () => {
    const view = mount(three(), { policy: policy({ blockedExtensions: ['exe'] }) });
    key(rows()[1]!, 'F2');
    fireEvent.input(renameInput(), { target: { value: 'b.exe' } });
    key(renameInput(), 'Enter');
    expect(screen.getByRole('alert').textContent).toBe('This name is not allowed by the attachment policy.');
    expect(view.changes).toEqual([]);
  });
  it('asks before changing an extension: Enter keeps the old one, the button changes it', () => {
    const view = mount([file('photo.jpg', 10, 'b1', 'image/jpeg'), file('b.txt')]);
    key(rows()[0]!, 'F2');
    fireEvent.input(renameInput(), { target: { value: 'holiday.png' } });
    key(renameInput(), 'Enter');
    expect(screen.getByRole('alert').textContent).toContain('Changing the extension does not convert the file. The type stays image/jpeg.');
    expect(view.changes).toEqual([]);
    key(renameInput(), 'Enter');
    expect(names()[0]).toBe('holiday.jpg');
    key(rows()[0]!, 'F2');
    fireEvent.input(renameInput(), { target: { value: 'holiday.png' } });
    key(renameInput(), 'Enter');
    fireEvent.click(screen.getByRole('button', { name: 'Change to .png' }));
    expect(names()[0]).toBe('holiday.png');
    expect(view.files()[0]).toMatchObject({ blobId: 'b1', size: 10, contentType: 'image/jpeg' });
  });
  it('commits a valid name when the field is left and cancels an invalid one', () => {
    const view = mount(three());
    key(rows()[0]!, 'F2');
    fireEvent.input(renameInput(), { target: { value: 'left.pdf' } });
    fireEvent.focusOut(renameInput(), { relatedTarget: screen.getByTestId('subject') });
    expect(names()[0]).toBe('left.pdf');
    key(rows()[1]!, 'F2');
    fireEvent.input(renameInput(), { target: { value: 'bad:name.txt' } });
    fireEvent.focusOut(renameInput(), { relatedTarget: screen.getByTestId('subject') });
    expect(names()[1]).toBe('b.txt');
    expect(view.changes).toHaveLength(1);
  });
  it('notes a duplicate name and still renames', () => {
    mount([file('a.txt'), file('b.txt')]);
    key(rows()[0]!, 'F2');
    fireEvent.input(renameInput(), { target: { value: 'B.TXT' } });
    key(renameInput(), 'Enter');
    expect(names()).toEqual(['B.TXT', 'b.txt']);
    expect(status()).toContain('Another file in the list has this name.');
  });
  it('survives a blob-id rebind of the same position and renames that position', () => {
    const view = mount(three());
    key(rows()[1]!, 'F2');
    fireEvent.input(renameInput(), { target: { value: 'renamed.txt' } });
    view.setFiles(view.files().map(item => ({ ...item, blobId: `rebound-${item.blobId}` })));
    expect(renameInput().value).toBe('renamed.txt');
    key(renameInput(), 'Enter');
    expect(view.files()[1]).toEqual({ name: 'renamed.txt', size: 2048, blobId: 'rebound-blob-b.txt', contentType: 'application/octet-stream' });
  });
  it('closes the field when its row is no longer there', () => {
    const view = mount(three());
    key(rows()[1]!, 'F2');
    view.setFiles([file('a.pdf', 1024), file('zzz.bin', 5)]);
    expect(screen.queryByTestId('compose-attachment-rename')).toBeNull();
  });
});

describe('remove', () => {
  it('removes on Delete, focuses the row that took its place, and Undo restores it', async () => {
    const view = mount(three());
    rows()[1]!.focus();
    key(rows()[1]!, 'Delete');
    await flush();
    expect(names()).toEqual(['a.pdf', 'c.png']);
    expect(document.activeElement).toBe(rows()[1]);
    expect(status()).toMatch(/Removed .*b\.txt.*\./);
    expect(toasts().at(-1)!.action!.label).toBe('Undo');
    undo();
    expect(view.files().map(item => item.name)).toEqual(['a.pdf', 'b.txt', 'c.png']);
    expect(status()).toBe('Undone.');
  });
  it('removes the last row and moves focus to the new last row; Backspace works too', async () => {
    mount(three());
    rows()[2]!.focus();
    key(rows()[2]!, 'Backspace');
    await flush();
    expect(names()).toEqual(['a.pdf', 'b.txt']);
    expect(document.activeElement).toBe(rows()[1]);
  });
  it('removes by the row button, keyed by position: a twin with the same blob id stays', () => {
    const view = mount([file('one.txt', 1, 'same'), file('two.txt', 1, 'same')]);
    fireEvent.click(within(rows()[0]!).getByRole('button', { name: /Remove.*one\.txt/ }));
    expect(view.files().map(item => item.name)).toEqual(['two.txt']);
  });
  it('does not undo into a list that changed meanwhile', () => {
    const view = mount(three());
    key(rows()[0]!, 'Delete');
    view.setFiles([file('other.bin', 9)]);
    undo();
    expect(view.files().map(item => item.name)).toEqual(['other.bin']);
    expect(status()).toBe('The list changed; nothing was undone.');
  });
});

describe('keyboard reordering', () => {
  it('moves the row with Alt+arrows in reading order and keeps focus on it', async () => {
    mount(three());
    rows()[0]!.focus();
    expect(key(rows()[0]!, 'ArrowRight', { altKey: true })).toBe(false);
    await flush();
    expect(names()).toEqual(['b.txt', 'a.pdf', 'c.png']);
    expect(document.activeElement).toBe(rows()[1]);
    expect(status()).toMatch(/a\.pdf.* moved to position 2 of 3\./);
    key(rows()[1]!, 'ArrowLeft', { altKey: true });
    expect(names()).toEqual(['a.pdf', 'b.txt', 'c.png']);
    key(rows()[0]!, 'ArrowDown', { altKey: true });
    expect(names()).toEqual(['b.txt', 'a.pdf', 'c.png']);
    key(rows()[1]!, 'ArrowUp', { altKey: true });
    expect(names()).toEqual(['a.pdf', 'b.txt', 'c.png']);
  });
  it('mirrors Left and Right in a right-to-left composer', () => {
    mount(three(), { dir: 'rtl' });
    key(rows()[0]!, 'ArrowLeft', { altKey: true });
    expect(names()).toEqual(['b.txt', 'a.pdf', 'c.png']);
    key(rows()[1]!, 'ArrowRight', { altKey: true });
    expect(names()).toEqual(['a.pdf', 'b.txt', 'c.png']);
    rows()[0]!.focus();
    key(rows()[0]!, 'ArrowLeft');
    expect(document.activeElement).toBe(rows()[1]);
  });
  it('moves to the first and last place with Alt+Home and Alt+End, and takes Alt+Left at the edge without leaving the page', () => {
    mount(three());
    key(rows()[2]!, 'Home', { altKey: true });
    expect(names()).toEqual(['c.png', 'a.pdf', 'b.txt']);
    key(rows()[0]!, 'End', { altKey: true });
    expect(names()).toEqual(['a.pdf', 'b.txt', 'c.png']);
    // Alt+Left is the browser's Back: it is prevented even when the row cannot move.
    expect(key(rows()[0]!, 'ArrowLeft', { altKey: true })).toBe(false);
    expect(names()).toEqual(['a.pdf', 'b.txt', 'c.png']);
  });
  it('moves focus with the arrows, Home and End without changing the order or the selection', () => {
    const view = mount(three());
    rows()[0]!.focus();
    key(rows()[0]!, 'ArrowRight');
    expect(document.activeElement).toBe(rows()[1]);
    key(rows()[1]!, 'End');
    expect(document.activeElement).toBe(rows()[2]);
    key(rows()[2]!, 'ArrowRight');
    expect(document.activeElement).toBe(rows()[2]);
    key(rows()[2]!, 'Home');
    expect(document.activeElement).toBe(rows()[0]);
    expect(view.changes).toEqual([]);
    expect(selected()).toEqual([]);
    expect(rows().map(row => row.tabIndex)).toEqual([0, -1, -1]);
  });
});

describe('drag and drop', () => {
  it('drops a row before or after the hovered row by pointer half', () => {
    mount(three());
    const data = transfer();
    drag('dragstart', rows()[0]!, data);
    expect(data.types).toEqual([COMPOSE_ATTACHMENT_DRAG_TYPE]);
    expect(rows()[0]!.dataset['dragging']).toBe('true');
    // jsdom rows have no size: clientX 5 is past the middle (after), clientX 0 is not (before).
    drag('dragover', rows()[2]!, data, 5);
    expect(rows()[2]!.dataset['drop']).toBe('after');
    drag('drop', rows()[2]!, data, 5);
    expect(names()).toEqual(['b.txt', 'c.png', 'a.pdf']);
    expect(rows().every(row => row.dataset['drop'] === undefined && row.dataset['dragging'] === undefined)).toBe(true);
    const second = transfer();
    drag('dragstart', rows()[2]!, second);
    drag('dragover', rows()[0]!, second, 0);
    expect(rows()[0]!.dataset['drop']).toBe('before');
    drag('drop', rows()[0]!, second, 0);
    expect(names()).toEqual(['a.pdf', 'b.txt', 'c.png']);
    expect(status()).toMatch(/a\.pdf.* moved to position 1 of 3\./);
  });
  it('ignores a row dragged from another composer and any other payload', () => {
    const view = mount(three());
    const foreign = transfer();
    foreign.setData(COMPOSE_ATTACHMENT_DRAG_TYPE, 'another-composer:0');
    drag('dragover', rows()[2]!, foreign, 5);
    expect(rows()[2]!.dataset['drop']).toBeUndefined();
    drag('drop', rows()[2]!, foreign, 5);
    const files = transfer();
    files.setData('Files', '');
    drag('drop', rows()[1]!, files);
    expect(view.changes).toEqual([]);
  });
  it('uses a drag type the composer drop zone does not treat as content', () => {
    expect(dragCarriesContent({ types: [COMPOSE_ATTACHMENT_DRAG_TYPE] })).toBe(false);
  });
  it('drags the selection as a block when a selected row is dragged', () => {
    mount(five());
    fireEvent.click(rows()[0]!);
    fireEvent.click(rows()[2]!, { ctrlKey: true });
    const data = transfer();
    drag('dragstart', rows()[2]!, data);
    expect(rows().map(row => row.dataset['dragging'])).toEqual(['true', undefined, 'true', undefined, undefined]);
    drag('drop', rows()[4]!, data, 5);
    expect(names()).toEqual(['b.txt', 'd.doc', 'e.zip', 'a.pdf', 'c.png']);
    expect(selected()).toEqual([3, 4]);
    expect(status()).toBe('Selection moved to positions 4 to 5 of 5.');
  });
});

describe('multi-select', () => {
  it('gives every row a named checkbox that is the selected state', () => {
    mount(three());
    const box = within(rows()[1]!).getByRole('checkbox', { name: /Select.*b\.txt/ }) as HTMLInputElement;
    expect(box.checked).toBe(false);
    fireEvent.click(box);
    expect(box.checked).toBe(true);
    expect(selected()).toEqual([1]);
    expect(status()).toBe('Selected: 1.');
    expect(screen.getByTestId('compose-attachments-selected').textContent).toContain(`Selected: 1 · ${formatBytes(2048)}`);
    fireEvent.click(box);
    expect(selected()).toEqual([]);
    expect(status()).toBe('Selection cleared.');
  });
  it('selects by click, Ctrl+click and Shift+click, and clears on the list background', () => {
    mount(five());
    fireEvent.click(rows()[1]!);
    expect(selected()).toEqual([1]);
    fireEvent.click(rows()[3]!, { ctrlKey: true });
    expect(selected()).toEqual([1, 3]);
    fireEvent.click(rows()[1]!, { metaKey: true });
    expect(selected()).toEqual([3]);
    // The row toggled last is the anchor, also when the toggle took it out of the selection.
    fireEvent.click(rows()[0]!, { shiftKey: true });
    expect(selected()).toEqual([0, 1]);
    fireEvent.click(rows()[3]!, { shiftKey: true });
    expect(selected()).toEqual([1, 2, 3]);
    fireEvent.click(rows()[4]!);
    expect(selected()).toEqual([4]);
    fireEvent.click(list());
    expect(selected()).toEqual([]);
  });
  it('toggles with Space, extends with Shift+arrows and Shift+End, selects all with Ctrl+A and clears with Escape', () => {
    mount(five());
    rows()[1]!.focus();
    expect(key(rows()[1]!, ' ')).toBe(false);
    expect(selected()).toEqual([1]);
    key(rows()[1]!, 'ArrowRight', { shiftKey: true });
    expect(selected()).toEqual([1, 2]);
    expect(document.activeElement).toBe(rows()[2]);
    key(rows()[2]!, 'ArrowLeft', { shiftKey: true });
    key(rows()[1]!, 'ArrowLeft', { shiftKey: true });
    expect(selected()).toEqual([0, 1]);
    key(rows()[0]!, 'End', { shiftKey: true });
    expect(selected()).toEqual([1, 2, 3, 4]);
    expect(key(rows()[4]!, 'a', { ctrlKey: true })).toBe(false);
    expect(selected()).toEqual([0, 1, 2, 3, 4]);
    expect(status()).toBe('Selected: 5.');
    expect(key(rows()[4]!, 'Escape')).toBe(false);
    expect(selected()).toEqual([]);
    // With nothing selected Escape is left to the composer.
    expect(key(rows()[4]!, 'Escape')).toBe(true);
  });
  it('right-click on an unselected row makes it the selection; on a selected row it keeps the selection and shows the selection menu', () => {
    mount(five());
    fireEvent.click(rows()[0]!);
    fireEvent.click(rows()[1]!, { ctrlKey: true });
    fireEvent.contextMenu(rows()[1]!);
    expect(selected()).toEqual([0, 1]);
    expect(menuIds()).toEqual(['sel/archive', 'sel/move', 'sel/sort', 'sel/copy-names', 'select-all', 'clear-selection', 'sel/remove', 'sel/properties']);
    key(screen.getByRole('menu'), 'Escape');
    fireEvent.contextMenu(rows()[3]!);
    expect(selected()).toEqual([3]);
    expect(menuIds()).toContain('rename');
  });
  it('moves the selection as a block with Alt+arrows and announces the positions', () => {
    mount(five());
    fireEvent.click(rows()[1]!);
    fireEvent.click(rows()[2]!, { shiftKey: true });
    key(rows()[2]!, 'ArrowRight', { altKey: true });
    expect(names()).toEqual(['a.pdf', 'd.doc', 'b.txt', 'c.png', 'e.zip']);
    expect(selected()).toEqual([2, 3]);
    expect(status()).toBe('Selection moved to positions 3 to 4 of 5.');
    key(rows()[2]!, 'Home', { altKey: true });
    expect(names()).toEqual(['b.txt', 'c.png', 'a.pdf', 'd.doc', 'e.zip']);
    expect(selected()).toEqual([0, 1]);
  });
  it('sorts the selection within the positions it occupies', () => {
    mount([file('d'), file('x'), file('b'), file('y'), file('a')]);
    fireEvent.click(rows()[0]!);
    fireEvent.click(rows()[2]!, { ctrlKey: true });
    fireEvent.click(rows()[4]!, { ctrlKey: true });
    fireEvent.contextMenu(rows()[4]!);
    choose('sel/sort');
    choose('sel/sort/name-asc');
    expect(names()).toEqual(['a', 'x', 'b', 'y', 'd']);
    expect(selected()).toEqual([0, 2, 4]);
    expect(status()).toBe('Selection sorted: Name, A to Z.');
  });
  it('removes the selection on Delete and Undo restores list and selection', () => {
    const view = mount(five());
    fireEvent.click(rows()[1]!);
    fireEvent.click(rows()[3]!, { ctrlKey: true });
    key(rows()[3]!, 'Delete');
    expect(names()).toEqual(['a.pdf', 'c.png', 'e.zip']);
    expect(selected()).toEqual([]);
    expect(status()).toBe('Files removed: 2.');
    undo();
    expect(view.files().map(item => item.name)).toEqual(['a.pdf', 'b.txt', 'c.png', 'd.doc', 'e.zip']);
    expect(selected()).toEqual([1, 3]);
  });
  it('keeps the selection across a blob-id rebind and appended rows, and clears it when the list shrinks from outside', () => {
    const view = mount(three());
    fireEvent.click(rows()[0]!);
    fireEvent.click(rows()[2]!, { ctrlKey: true });
    view.setFiles(view.files().map(item => ({ ...item, blobId: `rebound-${item.blobId}` })));
    expect(selected()).toEqual([0, 2]);
    view.setFiles([...view.files(), file('uploaded.bin')]);
    expect(selected()).toEqual([0, 2]);
    view.setFiles(view.files().slice(0, 2));
    expect(selected()).toEqual([]);
  });
  it('copies the selected names one per line', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    mount(three());
    fireEvent.click(rows()[0]!);
    fireEvent.click(rows()[2]!, { ctrlKey: true });
    fireEvent.contextMenu(rows()[0]!);
    choose('sel/copy-names');
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('a.pdf\nc.png'));
    vi.unstubAllGlobals();
  });
});

describe('key bindings are scoped to the list', () => {
  const KEYS: [string, KeyboardEventInit][] = [
    ['a', { ctrlKey: true }], ['a', { metaKey: true }], ['ArrowLeft', { altKey: true }], ['ArrowRight', { altKey: true }], ['ArrowUp', { altKey: true }], ['ArrowDown', { altKey: true }],
    ['ArrowUp', { altKey: true, shiftKey: true }], ['ArrowDown', { altKey: true, shiftKey: true }], ['Home', { altKey: true }], ['End', { altKey: true }],
    ['Delete', {}], ['Backspace', {}], ['F2', {}], [' ', {}], ['Escape', {}], ['Enter', {}], ['Enter', { altKey: true }], ['ArrowLeft', {}], ['ArrowRight', { shiftKey: true }], ['ContextMenu', {}],
  ];
  it.each(['subject', 'body'])('does nothing for any list key while focus is in the %s', (where) => {
    const view = mount(five());
    fireEvent.click(rows()[1]!);
    fireEvent.click(rows()[2]!, { ctrlKey: true });
    const target = screen.getByTestId(where);
    target.focus();
    for (const [name, modifiers] of KEYS) {
      // Not prevented: the key stays the editor's (Ctrl+A selects the subject text, Alt+Shift+Up moves a paragraph).
      expect(key(target, name, modifiers), `${name} ${JSON.stringify(modifiers)}`).toBe(true);
    }
    expect(view.changes).toEqual([]);
    expect(selected()).toEqual([1, 2]);
    expect(names()).toEqual(['a.pdf', 'b.txt', 'c.png', 'd.doc', 'e.zip']);
    expect(screen.queryByTestId('compose-attachment-rename')).toBeNull();
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('has exactly one keydown listener, on the list element, and none on the document or the window', () => {
    const onDocument = vi.spyOn(document, 'addEventListener'), onWindow = vi.spyOn(window, 'addEventListener');
    mount(three());
    const keyListeners = [...onDocument.mock.calls, ...onWindow.mock.calls].filter(call => /^key/.test(String(call[0])));
    expect(keyListeners).toEqual([]);
    // Source guard: `onKeyDown` would be delegated to the document by the framework; `on:keydown` is bound to the element.
    expect(listSource.match(/on:keydown=/g)).toHaveLength(1);
    expect(listSource).toMatch(/<ul[^>]*on:keydown=\{onKeyDown\}/);
    for (const source of [listSource, rowSource]) {
      expect(source).not.toMatch(/onKey(Down|Up|Press)=/);
      expect(source).not.toMatch(/addEventListener\(/);
      expect(source).not.toMatch(/registerShortcut|shortcutRegistry/);
    }
    // The rename field's Enter and Escape are bound to its own input.
    expect(rowSource.match(/on:keydown=/g)).toHaveLength(1);
  });
  it('leaves keys typed in the rename field to the field', () => {
    const view = mount(three());
    fireEvent.click(rows()[1]!);
    key(rows()[0]!, 'F2');
    for (const [name, modifiers] of [['a', { ctrlKey: true }], ['Delete', {}], ['Backspace', {}], [' ', {}], ['ArrowLeft', { altKey: true }], ['Home', {}]] as [string, KeyboardEventInit][]) {
      expect(key(renameInput(), name, modifiers)).toBe(true);
    }
    expect(view.changes).toEqual([]);
    expect(selected()).toEqual([1]);
  });
});

describe('disabled while sending', () => {
  it('blocks every action and keeps focus movement', () => {
    const view = mount(three(), { disabled: true });
    rows()[0]!.focus();
    for (const [name, modifiers] of [['Delete', {}], ['F2', {}], [' ', {}], ['a', { ctrlKey: true }], ['ArrowRight', { altKey: true }], ['End', { altKey: true }], ['Enter', {}], ['Enter', { altKey: true }], ['ContextMenu', {}]] as [string, KeyboardEventInit][]) key(rows()[0]!, name, modifiers);
    fireEvent.contextMenu(rows()[0]!);
    fireEvent.click(rows()[1]!);
    fireEvent.dblClick(within(list()).getByText('a.pdf'));
    fireEvent.click(within(rows()[0]!).getByRole('button', { name: /Remove.*a\.pdf/ }));
    const data = transfer();
    drag('dragstart', rows()[0]!, data);
    drag('drop', rows()[2]!, data, 5);
    expect(view.changes).toEqual([]);
    expect(selected()).toEqual([]);
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByTestId('compose-attachment-rename')).toBeNull();
    expect(view.onOpen).not.toHaveBeenCalled();
    expect((within(rows()[0]!).getByRole('checkbox') as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByTestId('compose-attachments-list-menu') as HTMLButtonElement).disabled).toBe(true);
    key(rows()[0]!, 'ArrowRight');
    expect(document.activeElement).toBe(rows()[1]);
  });
  it('closes an open rename field when sending starts', () => {
    const view = mount(three());
    key(rows()[0]!, 'F2');
    view.setDisabled(true);
    expect(screen.queryByTestId('compose-attachment-rename')).toBeNull();
  });
});

describe('view', () => {
  it('switches between chips and list, remembers the choice on this device, and reads it back', () => {
    mount(three());
    const root = screen.getByTestId('compose-attachments-root'), toggleButton = screen.getByTestId('compose-attachments-view');
    expect(root.dataset['view']).toBe('chips');
    expect(toggleButton.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(toggleButton);
    expect(root.dataset['view']).toBe('list');
    expect(toggleButton.getAttribute('aria-pressed')).toBe('true');
    expect(localStorage.getItem(VIEW_STORAGE_KEY)).toBe('list');
    cleanup();
    mount(three());
    expect(screen.getByTestId('compose-attachments-root').dataset['view']).toBe('list');
  });
  it('works when storage throws', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    mount(three());
    expect(screen.getByTestId('compose-attachments-root').dataset['view']).toBe('chips');
    fireEvent.click(screen.getByTestId('compose-attachments-view'));
    expect(screen.getByTestId('compose-attachments-root').dataset['view']).toBe('list');
  });
});

describe('archive', () => {
  it('downloads every allowed row in list order and reports what was left out', async () => {
    vi.mocked(downloadComposeArchive).mockResolvedValue({ kind: 'zip', name: 'Quarterly report attachments.zip', count: 2 });
    mount([file('a.pdf'), file('setup.exe'), file('c.png')], { policy: policy({ blockedExtensions: ['exe'] }) });
    fireEvent.click(screen.getByTestId('compose-attachments-archive'));
    await waitFor(() => expect(downloadComposeArchive).toHaveBeenCalledTimes(1));
    const [plan, context] = vi.mocked(downloadComposeArchive).mock.calls[0]!;
    expect(plan.entries.map(entry => entry.name)).toEqual(['a.pdf', 'c.png']);
    expect(plan.archiveName).toBe('Quarterly report attachments.zip');
    expect(context).toMatchObject({ accountId: 'acct', downloadUrl: '/download/{accountId}/{blobId}' });
    await waitFor(() => expect(status()).toMatch(/Files saved in .*Quarterly report attachments\.zip.*: 2\. Left out by the attachment policy: 1\./));
  });
  it('downloads only the selection from the selection menu', async () => {
    vi.mocked(downloadComposeArchive).mockResolvedValue({ kind: 'zip', name: 'x.zip', count: 2 });
    mount(five());
    fireEvent.click(rows()[4]!);
    fireEvent.click(rows()[1]!, { ctrlKey: true });
    fireEvent.contextMenu(rows()[1]!);
    choose('sel/archive');
    await waitFor(() => expect(downloadComposeArchive).toHaveBeenCalledTimes(1));
    expect(vi.mocked(downloadComposeArchive).mock.calls[0]![0].entries.map(entry => entry.index)).toEqual([1, 4]);
  });
  it('refuses over the cap without starting a download, and says the limit', async () => {
    mount(Array.from({ length: 201 }, (_, i) => file(`f${i}.txt`, 1)));
    fireEvent.click(screen.getByTestId('compose-attachments-archive'));
    await waitFor(() => expect(status()).toBe('More than 200 files; nothing was downloaded.'));
    expect(downloadComposeArchive).not.toHaveBeenCalled();
    expect(toasts().at(-1)!.message).toBe('More than 200 files; nothing was downloaded.');
  });
  it('turns into Cancel while it runs and aborts the download', async () => {
    let seen: AbortSignal | undefined;
    vi.mocked(downloadComposeArchive).mockImplementation((_plan, context) => new Promise((_resolve, reject) => {
      seen = context.signal;
      context.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
    }));
    mount(three());
    const button = screen.getByTestId('compose-attachments-archive');
    fireEvent.click(button);
    await waitFor(() => expect(button.getAttribute('aria-label')).toBe('Cancel download'));
    await waitFor(() => expect(seen).toBeDefined());
    fireEvent.click(button);
    expect(seen!.aborted).toBe(true);
    await waitFor(() => expect(status()).toBe('Download cancelled.'));
    expect(button.getAttribute('aria-label')).toBe('Download all as archive');
  });
});

describe('replace file', () => {
  const pick = (picked: File): void => {
    const input = screen.getByTestId('compose-attachments-replace-input') as HTMLInputElement;
    Object.defineProperty(input, 'files', { configurable: true, value: [picked] });
    fireEvent.change(input);
  };
  it('swaps blob, size and type in place and keeps the name when the extension matches', async () => {
    vi.mocked(uploadBlob).mockResolvedValue({ accountId: 'acct', blobId: 'new-blob', type: 'application/pdf', size: 5 });
    const view = mount(three());
    fireEvent.contextMenu(rows()[0]!);
    choose('replace');
    pick(new File(['12345'], 'scan.PDF', { type: 'application/pdf' }));
    await waitFor(() => expect(view.changes).toHaveLength(1));
    expect(view.files()[0]).toEqual({ name: 'a.pdf', blobId: 'new-blob', size: 5, contentType: 'application/pdf' });
    expect(names()).toEqual(['a.pdf', 'b.txt', 'c.png']);
    expect(uploadBlob).toHaveBeenCalledWith('/upload/{accountId}', 'acct', expect.any(File));
  });
  it('takes the new file name when the extension differs', async () => {
    vi.mocked(uploadBlob).mockResolvedValue({ accountId: 'acct', blobId: 'new-blob', type: 'image/png', size: 3 });
    const view = mount(three());
    fireEvent.contextMenu(rows()[0]!);
    choose('replace');
    pick(new File(['123'], 'chart.png', { type: 'image/png' }));
    await waitFor(() => expect(view.files()[0]!.name).toBe('chart.png'));
  });
  it('keeps the row when the upload fails, when the file is refused, and when the row moved meanwhile', async () => {
    vi.mocked(uploadBlob).mockRejectedValueOnce(new Error('offline'));
    const view = mount(three(), { policy: policy({ blockedExtensions: ['exe'] }) });
    fireEvent.contextMenu(rows()[0]!);
    choose('replace');
    pick(new File(['1'], 'new.pdf'));
    await waitFor(() => expect(status()).toMatch(/Could not upload .*new\.pdf.*; the file was kept\./));
    fireEvent.contextMenu(rows()[0]!);
    choose('replace');
    pick(new File(['1'], 'setup.exe'));
    await waitFor(() => expect(status()).toMatch(/setup\.exe.* is not allowed by the attachment policy\./));
    fireEvent.contextMenu(rows()[0]!);
    choose('replace');
    pick(new File([], 'empty.pdf'));
    await waitFor(() => expect(status()).toMatch(/empty\.pdf.* is empty\./));
    expect(uploadBlob).toHaveBeenCalledTimes(1);
    let finish: (value: { accountId: string; blobId: string; type: string; size: number }) => void = () => {};
    vi.mocked(uploadBlob).mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    fireEvent.contextMenu(rows()[0]!);
    choose('replace');
    pick(new File(['1'], 'late.pdf'));
    await waitFor(() => expect(uploadBlob).toHaveBeenCalledTimes(2));
    view.setFiles([file('b.txt', 2048), file('a.pdf', 1024), file('c.png', 4096)]);
    finish({ accountId: 'acct', blobId: 'late-blob', type: 'application/pdf', size: 1 });
    await waitFor(() => expect(status()).toBe('The list changed; nothing was done.'));
    expect(view.changes).toEqual([]);
  });
});

describe('properties', () => {
  it('opens for the row on Alt+Enter and from the menu, and for the selection', async () => {
    mount(three());
    rows()[1]!.focus();
    key(rows()[1]!, 'Enter', { altKey: true });
    const dialog = await screen.findByRole('dialog', {}, { timeout: 5000 });
    expect(within(dialog).getByTestId('compose-attachment-properties-name').textContent).toBe('b.txt');
    fireEvent.click(within(dialog).getAllByRole('button', { name: 'Close' }).at(-1)!);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(rows()[0]!);
    fireEvent.click(rows()[2]!, { ctrlKey: true });
    fireEvent.contextMenu(rows()[2]!);
    choose('sel/properties');
    const second = await screen.findByRole('dialog', {}, { timeout: 5000 });
    expect(within(second).getByTestId('compose-attachment-properties-count').textContent).toBe('2');
  });
});
