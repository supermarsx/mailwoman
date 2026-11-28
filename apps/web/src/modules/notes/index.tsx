import {createRangeSelection} from '../../components/rangeSelection.ts';
import {RangeSelectionBar,RangeSelectionToggle} from '../../components/RangeSelectionBar.tsx';
import {SearchInput} from '../../components/SearchInput.tsx';
import { InlineLoading } from '../../components/InlineLoading.tsx';
import {createEntityContextMenu} from '../../components/entityContextMenu.ts';
import {handleModuleActions} from '../../state/moduleActions.ts';
import { Icon } from '../../components/Icon.tsx';
// Notes module (plan §2.5, §3 e6). A two-pane personal-notes surface mounted into
// the app shell beside Mail: a searchable/filterable list (pinned first, color
// chips, tag filter) on the left, and a detail editor (title, color, tags, pin,
// rich-text body, `mailwoman:` cross-links) on the right. It reads the frozen
// `Note/*` surface through the notes store slice (`state/slices/notes.ts`) via
// `useApp()`; the slice is mock-backed until e10 swaps in the real engine.
//
// Bodies are plaintext HTML on the client, allowlist-sanitized here before they
// leave the editor (see `sanitize.ts`); they are sealed only at rest server-side
// (plan §1.6). Reuses the V2 design tokens (`--bg`/`--surface`/… in app.css).

import { For, Show, createEffect, createMemo, createSignal, on, onMount, untrack, type JSX } from 'solid-js';
import { rawT, t, loadCatalog } from '../../i18n';
import { useApp } from '../../state/context.ts';
import { noteBodyText } from '../../state/slices/notes.ts';
import { ColorField } from '../../components/color/ColorPicker.tsx';
import type { Note, NoteLink } from '../../api/pim-types.ts';
import { NoteEditor } from './Editor.tsx';
import { LinkPicker, linkMeta } from './LinkPicker.tsx';
import { htmlToText } from './sanitize.ts';
import './notes.css';

/** A short plain-text snippet for the list row. */
function snippet(note: Note): string {
  const text = noteBodyText(note).replace(/<[^>]*>/g, ' ').trim();
  return text.length > 120 ? `${text.slice(0, 120)}…` : text;
}

export function NotesModule(): JSX.Element {
  const app = useApp();
  const [selectedId, setSelectedId] = createSignal<string | null>(null);

  onMount(() => {
    void loadCatalog('notes');
    void app.loadNotes();
  });

  const selected = createMemo(() => app.notes().find((n) => n.id === selectedId()) ?? null);
  // Set when the open note was deleted on another device or session; cleared
  // when another note is opened.
  const [goneNotice, setGoneNotice] = createSignal(false);

  createEffect(() => {
    const id = selectedId();
    if (id !== null && selected() === null && app.noteDeletedElsewhere(id)) {
      setSelectedId(null);
      setGoneNotice(true);
    }
  });

  function select(id: string): void {
    setGoneNotice(false);
    setSelectedId(id);
  }

  async function newNote(): Promise<void> {
    try {
      const note = await app.createNote({ title: rawT('notes-untitled') });
      select(note.id);
    } catch {
      // The slice has shown the error; there is no note to open.
    }
  }

  handleModuleActions('notes',action=>{if(action==='new')void newNote();});
  return (
    <section class="notes" aria-label={t('notes-title')} data-module="notes" data-range-selection-root>
      <NotesList
        selectedId={selectedId()}
        onSelect={select}
        onNew={() => void newNote()}
      />
      <Show when={selected()} fallback={<NotesEmpty gone={goneNotice()} />}>
        {(note) => <NoteDetail note={note()} onDeleted={() => setSelectedId(null)} />}
      </Show>
    </section>
  );
}

// ── List pane ────────────────────────────────────────────────────────────────

function NotesList(props: {
  selectedId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
}): JSX.Element {
  const app = useApp();
  const bulk=createRangeSelection({ids:()=>app.filteredNotes().map(note=>note.id),scope:()=>JSON.stringify([app.accountId?.(),app.noteSearch(),app.noteTagFilter()]),onError:()=>app.showToast('error',t('common-error'))});
  const rowMenu=createEntityContextMenu({preferenceKey:'notes',items:app.filteredNotes,id:note=>note.id,name:note=>note.title||t('notes-untitled'),scope:app.accountId,onError:()=>app.showToast('error',t('mail-context-failed')),actions:note=>[
    {id:'open',label:t('common-open'),icon:'edit',run:()=>props.onSelect(note.id)},
    {id:'pin',label:t(note.pinned?'notes-unpin':'notes-pin'),icon:'pin',run:()=>app.toggleNotePin(note.id)},
    {id:'duplicate',label:t('common-duplicate'),icon:'copy',run:async()=>{const copy=await app.createNote({title:note.title,bodyHtml:note.bodyHtml,bodyText:note.bodyText,tags:[...note.tags],color:note.color,notebookId:note.notebookId,links:[...note.links]});props.onSelect(copy.id);}},
    {id:'copy',label:t('common-copy'),icon:'copy',run:()=>navigator.clipboard.writeText(noteBodyText(note))},
    {id:'delete',label:t('notes-delete'),icon:'delete',separatorBefore:true,run:()=>app.deleteNote(note.id)},
  ]});
  return (
    <div class="notes__list" aria-label={t('notes-list')}>
      <div class="notes__toolbar">
        <button type="button" class="notes__new" onClick={props.onNew}>
          {t('notes-new')}
        </button>
        <RangeSelectionToggle selection={bulk}/>
        <SearchInput
          class="notes__search"
          
          placeholder={t('notes-search-placeholder')}
          aria-label={t('notes-search')}
          value={app.noteSearch()}
          onInput={(e) => app.setNoteSearch(e.currentTarget.value)}
        />
      </div>

      <Show when={app.noteTags().length > 0}>
        <div class="notes__tagfilter" role="group" aria-label={t('notes-filter-tag')}>
          <button
            type="button"
            class="notes__tagchip"
            classList={{ 'notes__tagchip--active': app.noteTagFilter() === null }}
            onClick={() => app.setNoteTagFilter(null)}
          >
            {t('notes-all')}
          </button>
          <For each={app.noteTags()}>
            {(tag) => (
              <button
                type="button"
                class="notes__tagchip"
                classList={{ 'notes__tagchip--active': app.noteTagFilter() === tag }}
                onClick={() => app.setNoteTagFilter(app.noteTagFilter() === tag ? null : tag)}
              >
                #{tag}
              </button>
            )}
          </For>
        </div>
      </Show>

      <ul class="notes__items" role="listbox" aria-multiselectable="true" aria-label={t('notes-listbox')}>
        <For each={app.filteredNotes()} fallback={<li class="notes__none"><Show when={app.notesLoading()} fallback={t('notes-none')}><InlineLoading /></Show></li>}>
          {(note) => (
            <li>
              <button
                type="button"
                class="notes__item"
                classList={{ 'notes__item--selected': note.id === props.selectedId }}
                role="option"
                aria-selected={bulk.mode()?bulk.selected().has(note.id):note.id === props.selectedId}
                data-bulk-selected={bulk.selected().has(note.id)}
                onClick={event => bulk.click(note.id,event,()=>props.onSelect(note.id))}
                {...rowMenu.bind(note.id)}
                onKeyDown={event=>{if(!bulk.keydown(note.id,event))rowMenu.bind(note.id).onKeyDown(event);}}
                data-selection-id={note.id}
              >
                <span class="notes__swatch" style={{ background: note.color }} aria-hidden="true" />
                <span class="notes__item-main">
                  <span class="notes__item-title">
                    <Show when={note.pinned}>
                      <span class="notes__pin" aria-label={t('notes-pinned')}><Icon name="pin" /></span>{' '}
                    </Show>
                    <bdi>{note.title.length > 0 ? note.title : t('notes-untitled')}</bdi>
                  </span>
                  <span class="notes__item-snippet"><bdi>{snippet(note)}</bdi></span>
                  <Show when={note.tags.length > 0}>
                    <span class="notes__item-tags">
                      <For each={note.tags}>{(t) => <span class="notes__tag">#{t}</span>}</For>
                    </span>
                  </Show>
                </span>
              </button>
            </li>
          )}
        </For>
      </ul>
      <RangeSelectionBar selection={bulk} total={app.filteredNotes().length} actions={[
       {id:'pin',label:t('notes-pin'),icon:'pin',run:()=>bulk.run(async id=>{if(!app.notes().find(note=>note.id===id)?.pinned)await app.toggleNotePin(id);})},
       {id:'unpin',label:t('notes-unpin'),icon:'pin',run:()=>bulk.run(async id=>{if(app.notes().find(note=>note.id===id)?.pinned)await app.toggleNotePin(id);})},
       {id:'copy',label:t('common-copy'),icon:'copy',run:()=>navigator.clipboard.writeText(app.filteredNotes().filter(note=>bulk.selected().has(note.id)).map(note=>noteBodyText(note)).join('\n\n'))},
      ]}/>
      {rowMenu.menu()}
    </div>
  );
}

function NotesEmpty(props: { gone: boolean }): JSX.Element {
  return (
    <div class="notes__detail notes__detail--empty" aria-label={t('notes-none-selected')}>
      <Show when={props.gone}>
        <p role="status">{t('notes-deleted-elsewhere')}</p>
      </Show>
      <p>{t('notes-empty-hint')}</p>
    </div>
  );
}

// ── Detail pane ──────────────────────────────────────────────────────────────

function NoteDetail(props: { note: Note; onDeleted: () => void }): JSX.Element {
  const app = useApp();
  const [tagDraft, setTagDraft] = createSignal('');
  const note = (): Note => props.note;
  // Once the user types a title, the field keeps showing what they typed while
  // this note stays open, even if a reload brings a title set elsewhere.
  const [typedTitle, setTypedTitle] = createSignal<string | null>(null);
  // The count of changes made elsewhere when this note was opened; a higher
  // count while it is open shows the notice.
  const [seenChanges, setSeenChanges] = createSignal(0);
  const noteId = createMemo(() => note().id);
  createEffect(
    on(
      noteId,
      (id) => {
        setTypedTitle(null);
        setSeenChanges(untrack(() => app.noteChangedElsewhere(id)));
      },
    ),
  );
  const changedElsewhere = (): boolean => app.noteChangedElsewhere(note().id) > seenChanges();

  function setTitle(title: string): void {
    setTypedTitle(title);
    void app.updateNote(note().id, { title });
  }

  function setBody(html: string): void {
    void app.updateNote(note().id, { bodyHtml: html, bodyText: htmlToText(html) });
  }

  function addTag(e: Event): void {
    e.preventDefault();
    const t = tagDraft().trim().toLowerCase();
    if (t.length === 0 || note().tags.includes(t)) {
      setTagDraft('');
      return;
    }
    void app.updateNote(note().id, { tags: [...note().tags, t] });
    setTagDraft('');
  }

  function removeTag(tag: string): void {
    void app.updateNote(note().id, { tags: note().tags.filter((t) => t !== tag) });
  }

  async function del(): Promise<void> {
    await app.deleteNote(note().id);
    props.onDeleted();
  }

  return (
    <div class="notes__detail" aria-label={t('notes-editor')}>
      <div class="notes__detail-head">
        <input
          class="notes__title-input"
          type="text"
          placeholder={t('notes-title-placeholder')}
          aria-label={t('notes-title-label')}
          value={typedTitle() ?? note().title}
          onInput={(e) => setTitle(e.currentTarget.value)}
        />
        <button
          type="button"
          class="notes__pin-btn"
          aria-label={note().pinned ? t('notes-unpin') : t('notes-pin')}
          aria-pressed={note().pinned}
          onClick={() => void app.toggleNotePin(note().id)}
        >
          <Icon name="pin" />
        </button>
        <button type="button" class="notes__delete" aria-label={t('notes-delete')} onClick={() => void del()}>
          <Icon name="delete" />
        </button>
      </div>

      <Show when={changedElsewhere()}>
        <p class="notes__notice" role="status">{t('notes-changed-elsewhere')}</p>
      </Show>

      <div class="notes__colors">
        <ColorField
          value={note().color}
          label={t('notes-color-group')}
          testId="note-color"
          contrast={{ against: 'surface', use: 'non-text' }}
          onChange={(color) => { if (color) void app.updateNote(note().id, { color }); }}
        />
      </div>

      <div class="notes__tags-editor">
        <For each={note().tags}>
          {(tag) => (
            <span class="notes__tag notes__tag--editable">
              #<bdi>{tag}</bdi>
              <button
                type="button"
                class="notes__tag-remove"
                aria-label={t('notes-remove-tag', { tag })}
                onClick={() => removeTag(tag)}
              >
                <Icon name="close" />
              </button>
            </span>
          )}
        </For>
        <form class="notes__tag-add" onSubmit={addTag}>
          <input
            type="text"
            placeholder={t('notes-add-tag-placeholder')}
            aria-label={t('notes-add-tag')}
            value={tagDraft()}
            onInput={(e) => setTagDraft(e.currentTarget.value)}
          />
        </form>
      </div>

      <NoteEditor noteId={note().id} html={note().bodyHtml} onInput={setBody} />

      <div class="notes__links">
        <h3 class="notes__links-head">{t('notes-links')}</h3>
        <ul class="notes__links-list" aria-label={t('notes-crosslinks')}>
          <For each={note().links} fallback={<li class="notes__none">{t('notes-no-links')}</li>}>
            {(link, i) => <LinkChip link={link} onRemove={() => void app.removeNoteLink(note().id, i())} />}
          </For>
        </ul>
        <LinkPicker onAdd={(link: NoteLink) => void app.addNoteLink(note().id, link)} />
      </div>
    </div>
  );
}

function LinkChip(props: { link: NoteLink; onRemove: () => void }): JSX.Element {
  const meta = linkMeta(props.link.type);
  return (
    <li class="notes__link-chip">
      <span class="notes__link-icon" aria-hidden="true">
        <Icon name={meta.icon} />
      </span>
      <span class="notes__link-label">
        {meta.label}: <bdi>{props.link.id}</bdi>
      </span>
      <button
        type="button"
        class="notes__link-remove"
        aria-label={t('notes-remove-link', { label: meta.label, id: props.link.id })}
        onClick={props.onRemove}
      >
        <Icon name="close" />
      </button>
    </li>
  );
}
