import { For, Show, createMemo, createSignal, type JSX } from 'solid-js';
import { Portal } from 'solid-js/web';
import { loadCatalog, t } from '../i18n';
import { formatBytes } from '../i18n/format.ts';
import { createFocusTrap } from './a11y/focusTrap.ts';
import type { BarItem } from './attachmentsBarDownload.ts';
import { Icon } from './Icon.tsx';
import './attachmentTable.css';

export function filterAttachments(items: BarItem[], query: string): BarItem[] {
  const words = query.trim().toLowerCase().split(/\s+/);
  if (!words[0]) return items;
  return items.filter(item => {
    const text = (item.name + ' ' + item.mime).toLowerCase();
    return words.every(word => text.includes(word));
  });
}

export function AttachmentSearch(props: {
  query: string;
  onInput: (query: string) => void;
  count: number;
  total: number;
  focus?: boolean;
}): JSX.Element {
  return <label class="attachment-search" data-no-toggle="">
    <Icon name="search"/>
    <input type="search" aria-label={t('common-attach-search')} placeholder={t('common-attach-search')}
      ref={input => { if (props.focus) queueMicrotask(() => input.focus()); }}
      value={props.query} onInput={e => props.onInput(e.currentTarget.value)}/>
    <span role="status">{props.count} / {props.total}</span>
  </label>;
}

const columns = ['name', 'mime', 'size'] as const;
type Column = typeof columns[number];

const typeNames = new Map([
  ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'DOCX'],
  ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'XLSX'],
  ['application/vnd.openxmlformats-officedocument.presentationml.presentation', 'PPTX'],
  ['application/msword', 'DOC'], ['application/vnd.ms-excel', 'XLS'],
  ['application/vnd.ms-powerpoint', 'PPT'], ['message/rfc822', 'EML'],
]);

function typeName(mime: string): string {
  const type = mime.toLowerCase();
  return typeNames.get(type) ?? (/^(?:application|image|audio|video|text)\/[a-z0-9]{2,6}$/.test(type)
    ? type.slice(type.indexOf('/')+1).toUpperCase() : mime);
}

export function AttachmentTable(props: {
  items: BarItem[];
  initialQuery: string;
  onClose: () => void;
  onOpen: (item: BarItem) => void;
  download: (item: BarItem) => JSX.Element;
  canOpen: (item: BarItem) => boolean;
  ready: boolean;
  failed: boolean;
  retry: () => void;
}): JSX.Element {
  void loadCatalog('reader-actions');
  const [dialog, setDialog] = createSignal<HTMLElement>();
  createFocusTrap(dialog, { onEscape: props.onClose, initialFocus: () => dialog()?.querySelector('input') });
  const [query, setQuery] = createSignal(props.initialQuery);
  const [sort, setSort] = createSignal<{key:Column; descending:boolean}>();
  const rows = createMemo(() => {
    const list = filterAttachments(props.items, query());
    const order = sort();
    if (!order) return list;
    const {key, descending} = order;
    const compare = new Intl.Collator(undefined, {numeric:true, sensitivity:'base'}).compare;
    return [...list].sort((a,b) => (descending ? -1 : 1) * (key === 'size' ? a.size-b.size :
      key === 'mime' ? compare(typeName(a.mime),typeName(b.mime)) : compare(a.name,b.name)));
  });
  return <Portal>
    <div class="attachment-table-backdrop" onClick={e => { if (e.target === e.currentTarget) props.onClose(); }}>
      <section ref={setDialog} class="attachment-table" data-many={props.items.length>6} role="dialog" aria-modal="true" aria-label={t('reader-action-attachments')}>
        <header><Icon name="table"/><h2>{t('mail-attachments')}</h2>
          <button type="button" class="btn btn--ghost" aria-label={t('common-close')} onClick={props.onClose}><Icon name="close"/></button>
        </header>
        <AttachmentSearch query={query()} onInput={setQuery} count={rows().length} total={props.items.length}/>
        <Show when={!props.ready}>
          <div role="status">{t(props.failed?'mail-attachment-policy-unavailable':'mail-attachment-policy-loading')}
            <Show when={props.failed}><button type="button" class="btn" onClick={props.retry}>{t('common-retry')}</button></Show>
          </div>
        </Show>
        <div class="attachment-table-scroll">
          <table aria-label={t('mail-attachments')}>
            <thead><tr><For each={columns}>{key =>
              <th scope="col" aria-sort={sort()?.key===key ? sort()?.descending?'descending':'ascending' : 'none'}>
                <button type="button" onClick={()=>setSort(prev=>({key,descending:prev?.key===key&&!prev.descending}))}>
                  {t(key==='mime'?'common-attach-column-type':key==='size'?'common-attach-column-size':'common-attach-column-name')}
                  <span aria-hidden="true">{sort()?.key===key ? sort()?.descending?' ↓':' ↑':' ↕'}</span>
                </button>
              </th>
            }</For><th scope="col" aria-label={t('mail-more-actions')}/></tr></thead>
            <tbody><For each={rows()} fallback={<tr><td colspan="4">{t('common-attach-empty')}</td></tr>}>{item =>
              <tr>
                <td><button type="button" disabled={!props.canOpen(item)} onClick={()=>props.onOpen(item)}>
                  <Icon name={item.inline?'image':'file'}/><bdi>{item.name}</bdi>
                </button></td>
                <td><bdi title={item.mime}>{typeName(item.mime)}</bdi></td>
                <td>{formatBytes(item.size)}</td>
                <td>{props.download(item)}</td>
              </tr>
            }</For></tbody>
          </table>
        </div>
      </section>
    </div>
  </Portal>;
}
