import {createRangeSelection,type RangeSelection} from '../../components/rangeSelection.ts';
import {RangeSelectionBar,RangeSelectionToggle} from '../../components/RangeSelectionBar.tsx';
import { InlineLoading } from '../../components/InlineLoading.tsx';
import {createEntityContextMenu} from '../../components/entityContextMenu.ts';
import {handleModuleActions} from '../../state/moduleActions.ts';
// Key-management module (plan §2.5, §3 e2). The Settings/Security surface for
// OpenPGP + S/MIME keys: own-key generation (OpenPGP, or an S/MIME key with a
// self-signed certificate) and import (armored + PKCS#12) with a preview step, an
// Autocrypt-Setup-Message backup, for an own S/MIME key the PKCS#12 export, the
// certification request and the issued-certificate import, the contact/harvested key list
// with consent-gated WKD/VKS/harvest lookup, trust/verify (fingerprint safe-words
// + a scannable QR), Autocrypt status, and per-contact key association (writing the
// V3 `ContactCard.pgpKey`/`smimeCert` fields). Mock-backed via the keys store slice
// + the crypto-worker STUB until e8 swaps in the real engine + wasm worker.
//
// Private keys never enter this component's state: generation/import happens in the
// crypto worker and the wrapped bundle lives in the client vault (plan §1.2).

import { For, Show, createEffect, createMemo, createSignal, on, onCleanup, onMount, type JSX } from 'solid-js';
import { useApp } from '../../state/context.ts';
import { contactDisplayName } from '../../state/slices/contacts.ts';
import type { CryptoKey, KeyKind, KeyTrust } from '../../api/crypto-types.ts';
import type { Id } from '../../api/jmap-types.ts';
import type { ImportPreview, KeyLookupSource } from '../../state/slices/keys.ts';
import { t, loadCatalog, isolate } from '../../i18n';
import { fingerprintWords, groupFingerprint } from './proquint.ts';
import { encodeQr, qrToSvg } from './qr.ts';
import * as css from './keys.css.ts';

const TRUST_OPTIONS: KeyTrust[] = ['unverified', 'tofu', 'verified', 'revoked'];
const LOOKUP_SOURCES: KeyLookupSource[] = ['wkd', 'vks', 'autocrypt', 'harvested'];

/** Trigger a client-side download of `data` as `filename`. */
function download(filename: string, data: string | Uint8Array, mime: string): void {
  const blob = new Blob([data as BlobPart], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** A file name stem from a key's first address (`alice@example.org` → `alice_example.org`). */
function fileStem(key: CryptoKey): string {
  const stem = (key.addresses[0] ?? 'smime-key').replace(/[^A-Za-z0-9._-]+/g, '_');
  return stem === '' ? 'smime-key' : stem;
}

/** A short one-line label for a key row. */
function keyTitle(key: CryptoKey): string {
  return key.addresses[0] ?? t('keys-untitled', { kind: key.kind.toUpperCase() });
}

export function KeysModule(): JSX.Element {
  const app = useApp();
  const bulk=createRangeSelection({ids:()=>[...app.ownKeys(),...app.contactKeys()].map(key=>key.id),scope:()=>JSON.stringify([app.accountId(),app.keysEpoch()]),onError:()=>app.showToast('error',t('common-error'))});
  const [selectedId, setSelectedId] = createSignal<Id | null>(null);
  const [showGenerate, setShowGenerate] = createSignal(false);
  const [showImport, setShowImport] = createSignal(false);
  handleModuleActions('keys',action=>{if(action==='new')setShowGenerate(true);else if(action==='import')setShowImport(true);});

  onMount(() => {
    void loadCatalog('keys');
    void app.loadKeys();
    void app.loadContacts();
  });
  // A mailbox switch (t87 D11) resets the keys: close what was open for the
  // previous mailbox and load the keys of the one now open.
  createEffect(on(() => app.keysEpoch(), () => {
    setSelectedId(null);
    setShowGenerate(false);
    setShowImport(false);
    void app.loadKeys().catch(() => undefined);
  }, { defer: true }));

  const selected = createMemo(() => app.keys().find((k) => k.id === selectedId()) ?? null);

  function select(id: Id): void {
    setSelectedId(id);
  }

  return (
    <section aria-label={t('keys-panel-label')} data-module="keys" data-range-selection-root class={css.layout}>
      <div class={css.listPane}>
        <header class={css.head}>
          <h1 class={css.title}>{t('keys-title')}</h1>
          <p class={css.subtitle}>{t('keys-subtitle')}</p>
        </header>

        <div class={css.toolbar}><RangeSelectionToggle selection={bulk}/>
          <button type="button" class={css.button} onClick={() => setShowGenerate(true)}>
            {t('keys-generate')}
          </button>
          <button type="button" class={css.buttonGhost} onClick={() => setShowImport(true)}>
            {t('keys-import')}
          </button>
        </div>

        <KeyGroup
          heading={t('keys-your-keys')}
          keys={app.ownKeys()}
          loading={app.keysLoading()}
          emptyText={t('keys-empty-own')}
          selectedId={selectedId()}
          onSelect={select}
          selection={bulk}
        />

        <KeyGroup
          heading={t('keys-contact-keys')}
          keys={app.contactKeys()}
          loading={false}
          emptyText={t('keys-empty-contact')}
          selectedId={selectedId()}
          onSelect={select}
          selection={bulk}
        />

        <LookupForm />
      </div>

      <div class={css.detail}>
        <Show when={selected()} fallback={<p class={css.empty}>{t('keys-select-prompt')}</p>}>
          {(key) => <KeyDetail key={key()} />}
        </Show>
      </div>

      <RangeSelectionBar selection={bulk} total={[...app.ownKeys(),...app.contactKeys()].length} actions={[
       {id:'copy',label:t('common-copy-fingerprint'),icon:'copy',run:()=>navigator.clipboard.writeText(app.keys().filter(key=>bulk.selected().has(key.id)).map(key=>key.fingerprint).join('\n'))},
       {id:'export',label:t('common-export-public-key'),icon:'download',run:()=>{const keys=app.keys().filter(key=>bulk.selected().has(key.id));download('public-keys.txt',keys.map(key=>key.publicKeyArmored??key.certPem??'').join('\n'),'text/plain');}},
      ]}/>
      <Show when={showGenerate()}>
        <GenerateDialog
          onClose={() => setShowGenerate(false)}
          onGenerated={(id) => {
            setShowGenerate(false);
            setSelectedId(id);
          }}
        />
      </Show>
      <Show when={showImport()}>
        <ImportDialog
          onClose={() => setShowImport(false)}
          onImported={(id) => {
            setShowImport(false);
            setSelectedId(id);
          }}
        />
      </Show>
    </section>
  );
}

// ── Accessible modal shell (WCAG 2.2 — self-contained, no shared a11y import) ──
// Wraps dialog content with role="dialog" + aria-modal, moves focus in on open,
// traps Tab within, closes on Escape, and restores focus to the trigger on close.

/** Tab-order-visible focusable descendants of `root` (excludes disabled/hidden). */
function focusableWithin(root: HTMLElement): HTMLElement[] {
  const sel =
    'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  return [...root.querySelectorAll<HTMLElement>(sel)];
}

function Dialog(props: { label: string; onClose: () => void; children: JSX.Element }): JSX.Element {
  let dialogRef: HTMLDivElement | undefined;
  // The element focused when the dialog opened (the trigger) — restored on close.
  const trigger = document.activeElement as HTMLElement | null;

  onMount(() => {
    const focusables = focusableWithin(dialogRef!);
    (focusables[0] ?? dialogRef!).focus();
  });
  onCleanup(() => {
    trigger?.focus();
  });

  function onKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.preventDefault();
      props.onClose();
      return;
    }
    if (e.key !== 'Tab' || dialogRef === undefined) return;
    const focusables = focusableWithin(dialogRef);
    if (focusables.length === 0) {
      e.preventDefault();
      return;
    }
    const first = focusables[0]!;
    const last = focusables[focusables.length - 1]!;
    const active = document.activeElement;
    if (e.shiftKey && active === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }

  return (
    <div class={css.dialogBackdrop} onClick={props.onClose}>
      <div
        ref={dialogRef}
        class={css.dialog}
        role="dialog"
        aria-modal="true"
        aria-label={props.label}
        tabindex={-1}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        {props.children}
      </div>
    </div>
  );
}

// ── Key list group ────────────────────────────────────────────────────────────

function KeyGroup(props: {
  selection:RangeSelection;
  heading: string;
  keys: CryptoKey[];
  loading: boolean;
  emptyText: string;
  selectedId: Id | null;
  onSelect: (id: Id) => void;
}): JSX.Element {
  const app=useApp();
  const rowMenu=createEntityContextMenu({preferenceKey:'keys',items:()=>props.keys,id:key=>key.id,name:keyTitle,scope:()=>[app.accountId(),app.keysEpoch()],onError:()=>app.showToast('error',t('mail-context-failed')),actions:key=>[
    {id:'open',label:t('common-open'),icon:'key',run:()=>props.onSelect(key.id)},
    {id:'fingerprint',label:t('common-copy-fingerprint'),icon:'copy',run:()=>navigator.clipboard.writeText(key.fingerprint)},
    {id:'export-public',label:t('common-export-public-key'),icon:'download',disabled:!key.publicKeyArmored&&!key.certPem,separatorBefore:true,run:()=>download(`${fileStem(key)}.${key.kind==='pgp'?'asc':'pem'}`,key.publicKeyArmored??key.certPem??'','text/plain')},
    {id:'trust',label:t('keys-trust-label'),icon:'shield',separatorBefore:true,run:()=>undefined,children:TRUST_OPTIONS.map(trust=>({id:trust,label:t(`keys-trust-${trust}`),icon:'shield',radio:true,checked:key.trust===trust,run:()=>app.setKeyTrust(key.id,trust)}))},
  ]});
  return (
    <div>
      <h2 class={css.heading}>{props.heading}</h2>
      <Show
        when={props.keys.length > 0}
        fallback={<Show when={props.loading} fallback={<p class={css.empty}>{props.emptyText}</p>}><InlineLoading message={t('keys-loading')}/></Show>}
      >
        <ul class={css.keyList} aria-label={props.heading}>
          <For each={props.keys}>
            {(key) => (
              <li>
                <button
                  type="button"
                  class={css.keyRow}
                  aria-current={props.selectedId === key.id ? 'true' : undefined}
                  data-selection-id={key.id}
                  data-bulk-selected={props.selection.selected().has(key.id)}
                  aria-pressed={props.selection.selected().has(key.id)}
                  onClick={event=>props.selection.click(key.id,event,()=>props.onSelect(key.id))}
                  {...rowMenu.bind(key.id)}
                  onKeyDown={event=>{if(!props.selection.keydown(key.id,event))rowMenu.bind(key.id).onKeyDown(event);}}
                >
                  <span class={css.rowBody}>
                    <span class={css.rowName}>{keyTitle(key)}</span>
                    <span class={css.rowMeta}>{groupFingerprint(key.fingerprint)}</span>
                  </span>
                  <TrustBadge trust={key.trust} kind={key.kind} />
                </button>
              </li>
            )}
          </For>
        </ul>
      </Show>
      {rowMenu.menu()}
    </div>
  );
}

function TrustBadge(props: { trust: KeyTrust; kind: KeyKind }): JSX.Element {
  const cls = createMemo(() => {
    if (props.trust === 'verified') return `${css.badge} ${css.badgeVerified}`;
    if (props.trust === 'revoked') return `${css.badge} ${css.badgeRevoked}`;
    return css.badge;
  });
  // A text label always accompanies the colour (WCAG 1.4.1 — never colour-only).
  const trustLabel = createMemo(() => t(`keys-trust-${props.trust}`));
  return (
    <span class={cls()} aria-label={`${props.kind.toUpperCase()} ${trustLabel()}`}>
      {props.kind.toUpperCase()} · {trustLabel()}
    </span>
  );
}

// ── Key detail / trust / verify ───────────────────────────────────────────────

function KeyDetail(props: { key: CryptoKey }): JSX.Element {
  const app = useApp();
  const key = (): CryptoKey => props.key;
  const words = createMemo(() => fingerprintWords(key().fingerprint));
  const qrSvg = createMemo(() => qrToSvg(encodeQr(key().fingerprint)));
  const [backup, setBackup] = createSignal<string | null>(null);
  const [associateContact, setAssociateContact] = createSignal<Id>('');

  // An Autocrypt Setup Message is an OpenPGP format; an S/MIME key leaves as PKCS#12.
  const canBackup = createMemo(() => key().kind === 'pgp' && key().isOwn && app.hasVaultedKey(key().fingerprint));
  const ownSmime = createMemo(() => key().kind === 'smime' && key().isOwn && key().hasPrivate && key().certPem !== null);

  async function onExportBackup(): Promise<void> {
    try {
      setBackup(await app.exportKeyBackup(key().fingerprint));
    } catch {
      app.showToast('error', t('keys-no-private-backup'));
    }
  }

  async function onAssociate(): Promise<void> {
    const cid = associateContact();
    if (cid === '') return;
    await app.associateKeyWithContact(cid, key());
  }

  return (
    <article class={css.card} aria-label={t('keys-key-card', { name: isolate(keyTitle(key())) })}>
      <div>
        <h2 class={css.cardName}>{keyTitle(key())}</h2>
        <p class={css.cardSub}>
          {key().kind.toUpperCase()} · {key().algorithm} · {key().source}
        </p>
      </div>

      <div class={css.fieldGroup}>
        <span class={css.fieldLabel}>{t('keys-fingerprint')}</span>
        <p class={css.fingerprint} aria-label={t('keys-fingerprint')}>
          {groupFingerprint(key().fingerprint)}
        </p>
      </div>

      <div class={css.fieldGroup}>
        <span class={css.fieldLabel}>{t('keys-safe-words')}</span>
        <p class={css.cardSub}>{t('keys-safe-words-help')}</p>
        <ul class={css.words} aria-label={t('keys-safe-words-list')}>
          <For each={words()}>{(w) => <li class={css.word}>{w}</li>}</For>
        </ul>
      </div>

      <div class={css.fieldGroup}>
        <span class={css.fieldLabel}>{t('keys-scan-label')}</span>
        {/* QR SVG is generated in-module from the fingerprint — never user HTML. */}
        <div class={css.qr} role="img" aria-label={t('keys-qr-label')} innerHTML={qrSvg()} />
      </div>

      <div class={css.fieldGroup}>
        <span class={css.fieldLabel}>{t('keys-autocrypt')}</span>
        <p class={css.cardSub}>{key().autocrypt ? t('keys-autocrypt-on') : t('keys-autocrypt-off')}</p>
      </div>

      <div class={css.fieldGroup}>
        <label class={css.fieldLabel} for={`trust-${key().id}`}>
          {t('keys-trust-label')}
        </label>
        <select
          id={`trust-${key().id}`}
          class={css.select}
          aria-label={t('keys-trust-level')}
          value={key().trust}
          onChange={(e) => void app.setKeyTrust(key().id, e.currentTarget.value as KeyTrust)}
        >
          <For each={TRUST_OPTIONS}>{(opt) => <option value={opt}>{t(`keys-trust-${opt}`)}</option>}</For>
        </select>
      </div>

      <div class={css.fieldGroup}>
        <span class={css.fieldLabel}>{t('keys-associate-label')}</span>
        <div class={css.fieldRow}>
          <select
            class={css.select}
            aria-label={t('keys-associate-select')}
            value={associateContact()}
            onChange={(e) => setAssociateContact(e.currentTarget.value)}
          >
            <option value="">{t('keys-choose-contact')}</option>
            <For each={app.contacts()}>{(c) => <option value={c.id}>{contactDisplayName(c)}</option>}</For>
          </select>
          <button type="button" class={css.button} disabled={associateContact() === ''} onClick={() => void onAssociate()}>
            {t('keys-associate-button')}
          </button>
        </div>
      </div>

      <Show when={canBackup()}>
        <div class={css.fieldGroup}>
          <span class={css.fieldLabel}>{t('keys-backup-label')}</span>
          <p class={css.cardSub}>{t('keys-backup-help')}</p>
          <div class={css.actions}>
            <button type="button" class={css.buttonGhost} onClick={() => void onExportBackup()}>
              {t('keys-export-backup')}
            </button>
          </div>
          <Show when={backup()}>
            {(msg) => (
              <textarea class={css.textarea} readOnly aria-label={t('keys-asm-label')} value={msg()} />
            )}
          </Show>
        </div>
      </Show>

      <Show when={ownSmime()}>
        <SmimeCertificateSection key={key()} />
      </Show>
    </article>
  );
}

// ── Own S/MIME key: certificate facts, PKCS#12 export, request, issued certificate ──

function SmimeCertificateSection(props: { key: CryptoKey }): JSX.Element {
  const app = useApp();
  const [passphrase, setPassphrase] = createSignal('');
  const [issued, setIssued] = createSignal<Uint8Array | null>(null);
  const [busy, setBusy] = createSignal(false);
  const [error, setError] = createSignal<string | null>(null);

  const ready = createMemo(() => passphrase() !== '' && !busy());
  const expires = createMemo(() => {
    const at = props.key.expiresAt;
    return at === null ? null : at.slice(0, 10);
  });

  /** Run one passphrase-gated action; a failure is shown here, never thrown away. */
  async function run(action: () => Promise<void>, failure: string): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch {
      // The worker's message can name internals; the catalog string says what to check.
      setError(failure);
    } finally {
      setBusy(false);
    }
  }

  const onExport = (): Promise<void> =>
    run(async () => {
      const bytes = await app.exportSmimePkcs12(props.key.id, passphrase());
      download(`${fileStem(props.key)}.p12`, bytes, 'application/x-pkcs12');
    }, t('keys-smime-failed'));

  const onRequest = (): Promise<void> =>
    run(async () => {
      const csr = await app.smimeCertificateRequest(props.key.id, passphrase());
      download(`${fileStem(props.key)}.csr`, csr, 'application/pkcs10');
    }, t('keys-smime-failed'));

  const onAttach = (): Promise<void> =>
    run(async () => {
      const bytes = issued();
      if (bytes === null) return;
      await app.attachIssuedCertificate(props.key.id, bytes, passphrase());
    }, t('keys-smime-attach-failed'));

  async function onIssuedFile(file: File | undefined): Promise<void> {
    setIssued(file === undefined ? null : new Uint8Array(await file.arrayBuffer()));
  }

  return (
    <div class={css.fieldGroup} role="group" aria-label={t('keys-smime-section')}>
      <span class={css.fieldLabel}>{t('keys-smime-section')}</span>
      <Show when={props.key.source === 'generated'}>
        <p class={css.cardSub}>{t('keys-smime-self-signed')}</p>
      </Show>
      <Show when={expires()}>{(date) => <p class={css.cardSub}>{t('keys-smime-valid-until', { date: date() })}</p>}</Show>
      <p class={css.cardSub}>{t('keys-smime-not-in-app')}</p>

      <label class={css.label}>
        {t('keys-key-passphrase')}
        <input
          type="password"
          class={css.input}
          aria-label={t('keys-smime-passphrase')}
          autocomplete="off"
          value={passphrase()}
          onInput={(e) => setPassphrase(e.currentTarget.value)}
        />
      </label>

      <p class={css.cardSub}>{t('keys-smime-export-help')}</p>
      <div class={css.actions}>
        <button type="button" class={css.buttonGhost} disabled={!ready()} onClick={() => void onExport()}>
          {t('keys-smime-export')}
        </button>
        <button type="button" class={css.buttonGhost} disabled={!ready()} onClick={() => void onRequest()}>
          {t('keys-smime-request')}
        </button>
      </div>

      <label class={css.label}>
        {t('keys-smime-issued-label')}
        <input
          type="file"
          accept=".pem,.crt,.cer,.der"
          aria-label={t('keys-smime-issued-file')}
          onChange={(e) => void onIssuedFile(e.currentTarget.files?.[0])}
        />
      </label>
      <p class={css.cardSub}>{t('keys-smime-issued-help')}</p>
      <div class={css.actions}>
        <button type="button" class={css.buttonGhost} disabled={!ready() || issued() === null} onClick={() => void onAttach()}>
          {t('keys-smime-attach')}
        </button>
      </div>
      <Show when={error()}>{(msg) => <p class={css.cardSub} role="alert">{msg()}</p>}</Show>
    </div>
  );
}

// ── Consent-gated lookup ──────────────────────────────────────────────────────

function LookupForm(): JSX.Element {
  const app = useApp();
  const [address, setAddress] = createSignal('');
  const [sources, setSources] = createSignal<Set<KeyLookupSource>>(new Set(['wkd', 'vks']));
  const [consent, setConsent] = createSignal(false);
  const [busy, setBusy] = createSignal(false);
  const [note, setNote] = createSignal<string | null>(null);

  function toggleSource(s: KeyLookupSource, on: boolean): void {
    setSources((cur) => {
      const next = new Set(cur);
      if (on) next.add(s);
      else next.delete(s);
      return next;
    });
  }

  const canLookup = createMemo(() => address().trim() !== '' && consent() && sources().size > 0 && !busy());

  async function onLookup(): Promise<void> {
    setBusy(true);
    setNote(null);
    try {
      const found = await app.lookupContactKey(address().trim(), [...sources()]);
      setNote(found.length > 0 ? t('keys-lookup-found', { count: found.length }) : t('keys-lookup-none'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      aria-label={t('keys-lookup-form')}
      onSubmit={(e) => {
        e.preventDefault();
        if (canLookup()) void onLookup();
      }}
    >
      <h2 class={css.heading}>{t('keys-lookup-heading')}</h2>
      <div class={css.fieldStack}>
        <input
          type="email"
          class={css.input}
          aria-label={t('keys-lookup-address')}
          placeholder={t('keys-lookup-placeholder')}
          value={address()}
          onInput={(e) => setAddress(e.currentTarget.value)}
        />
        <div class={css.fieldRow} role="group" aria-label={t('keys-lookup-sources')}>
          <For each={LOOKUP_SOURCES}>
            {(s) => (
              <label class={css.label}>
                <input
                  type="checkbox"
                  class={css.checkbox}
                  checked={sources().has(s)}
                  onChange={(e) => toggleSource(s, e.currentTarget.checked)}
                  aria-label={t('keys-source', { source: s })}
                />
                {s.toUpperCase()}
              </label>
            )}
          </For>
        </div>
        <label class={css.consent}>
          <input
            type="checkbox"
            class={css.checkbox}
            checked={consent()}
            onChange={(e) => setConsent(e.currentTarget.checked)}
            aria-label={t('keys-consent-label')}
          />
          <span>{t('keys-consent-text')}</span>
        </label>
        <div class={css.actions}>
          <button type="submit" class={css.button} disabled={!canLookup()}>
            {busy() ? t('keys-looking-up') : t('keys-lookup-button')}
          </button>
        </div>
        <Show when={note()}>{(n) => <p class={css.cardSub} role="status">{n()}</p>}</Show>
      </div>
    </form>
  );
}

// ── Generate dialog ───────────────────────────────────────────────────────────

function GenerateDialog(props: { onClose: () => void; onGenerated: (id: Id) => void }): JSX.Element {
  const app = useApp();
  const [name, setName] = createSignal('');
  const [email, setEmail] = createSignal('');
  const [passphrase, setPassphrase] = createSignal('');
  const [kind, setKind] = createSignal<KeyKind>('pgp');
  const [busy, setBusy] = createSignal(false);
  const [failed, setFailed] = createSignal(false);

  const canGenerate = createMemo(() => email().trim() !== '' && passphrase() !== '' && !busy());

  async function onGenerate(): Promise<void> {
    setBusy(true);
    setFailed(false);
    try {
      const userId = name().trim() === '' ? email().trim() : `${name().trim()} <${email().trim()}>`;
      const key = await app.generateOwnKey({ kind: kind(), userId, passphrase: passphrase() });
      props.onGenerated(key.id);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog label={t('keys-generate-title')} onClose={props.onClose}>
      <h2 class={css.title}>{t('keys-generate-title')}</h2>
      <div class={css.fieldStack}>
        <label class={css.label}>
          {t('keys-type')}
          <select
            class={css.select}
            aria-label={t('keys-key-type')}
            value={kind()}
            onChange={(e) => setKind(e.currentTarget.value === 'smime' ? 'smime' : 'pgp')}
          >
            <option value="pgp">{t('keys-openpgp')}</option>
            <option value="smime">{t('keys-smime')}</option>
          </select>
        </label>
        <Show when={kind() === 'smime'}>
          <p class={css.cardSub}>{t('keys-generate-smime-note')}</p>
        </Show>
        <label class={css.label}>
          {t('keys-name')}
          <input class={css.input} aria-label={t('keys-name')} value={name()} onInput={(e) => setName(e.currentTarget.value)} />
        </label>
        <label class={css.label}>
          {t('keys-email')}
          <input type="email" class={css.input} aria-label={t('keys-email')} value={email()} onInput={(e) => setEmail(e.currentTarget.value)} />
        </label>
        <label class={css.label}>
          {t('keys-key-passphrase')}
          <input
            type="password"
            class={css.input}
            aria-label={t('keys-key-passphrase')}
            value={passphrase()}
            onInput={(e) => setPassphrase(e.currentTarget.value)}
          />
        </label>
        <p class={css.cardSub}>{t('keys-passphrase-help')}</p>
        <Show when={busy() && kind() === 'smime'}>
          <p class={css.cardSub} role="status">{t('keys-generating-smime')}</p>
        </Show>
        <Show when={failed()}>
          <p class={css.cardSub} role="alert">
            {kind() === 'smime' ? t('keys-generate-failed-smime') : t('keys-generate-failed')}
          </p>
        </Show>
      </div>
      <div class={css.actions}>
        <button type="button" class={css.buttonGhost} onClick={props.onClose}>
          {t('keys-cancel')}
        </button>
        <button type="button" class={css.button} disabled={!canGenerate()} onClick={() => void onGenerate()}>
          {busy() ? t('keys-generating') : t('keys-generate-submit')}
        </button>
      </div>
    </Dialog>
  );
}

// ── Import dialog (armored + PKCS#12) with a preview step ─────────────────────

function ImportDialog(props: { onClose: () => void; onImported: (id: Id) => void }): JSX.Element {
  const app = useApp();
  const [mode, setMode] = createSignal<'armored' | 'pkcs12'>('armored');
  const [armored, setArmored] = createSignal('');
  const [passphrase, setPassphrase] = createSignal('');
  const [p12, setP12] = createSignal<Uint8Array | null>(null);
  const [password, setPassword] = createSignal('');
  const [preview, setPreview] = createSignal<ImportPreview | null>(null);
  const [busy, setBusy] = createSignal(false);

  async function onPreview(): Promise<void> {
    setBusy(true);
    try {
      if (mode() === 'armored') {
        setPreview(await app.previewArmoredKey(armored(), passphrase() === '' ? undefined : passphrase()));
      } else {
        const bytes = p12();
        if (bytes === null) return;
        setPreview(await app.previewPkcs12Key(bytes, password()));
      }
    } finally {
      setBusy(false);
    }
  }

  async function onConfirm(): Promise<void> {
    const p = preview();
    if (p === null) return;
    setBusy(true);
    try {
      const key = await app.commitImport(p);
      props.onImported(key.id);
    } finally {
      setBusy(false);
    }
  }

  async function onFile(file: File | undefined): Promise<void> {
    if (file === undefined) return;
    setP12(new Uint8Array(await file.arrayBuffer()));
  }

  return (
    <Dialog label={t('keys-import-title')} onClose={props.onClose}>
      <h2 class={css.title}>{t('keys-import-title')}</h2>
      <div class={css.toolbar} role="tablist" aria-label={t('keys-import-type')}>
        <button
          type="button"
          role="tab"
          aria-selected={mode() === 'armored'}
          class={mode() === 'armored' ? css.button : css.buttonGhost}
          onClick={() => { setMode('armored'); setPreview(null); }}
        >
          {t('keys-tab-armored')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode() === 'pkcs12'}
          class={mode() === 'pkcs12' ? css.button : css.buttonGhost}
          onClick={() => { setMode('pkcs12'); setPreview(null); }}
        >
          {t('keys-tab-pkcs12')}
        </button>
      </div>

      <Show when={mode() === 'armored'}>
        <div class={css.fieldStack}>
          <label class={css.label}>
            {t('keys-armored-key')}
            <textarea
              class={css.textarea}
              aria-label={t('keys-armored-key')}
              placeholder={t('keys-armored-placeholder')}
              value={armored()}
              onInput={(e) => setArmored(e.currentTarget.value)}
            />
          </label>
          <label class={css.label}>
            {t('keys-armored-passphrase-label')}
            <input
              type="password"
              class={css.input}
              aria-label={t('keys-import-passphrase')}
              value={passphrase()}
              onInput={(e) => setPassphrase(e.currentTarget.value)}
            />
          </label>
        </div>
      </Show>

      <Show when={mode() === 'pkcs12'}>
        <div class={css.fieldStack}>
          <label class={css.label}>
            {t('keys-pkcs12-file-label')}
            <input
              type="file"
              accept=".p12,.pfx"
              aria-label={t('keys-pkcs12-file')}
              onChange={(e) => void onFile(e.currentTarget.files?.[0])}
            />
          </label>
          <label class={css.label}>
            {t('keys-import-password-label')}
            <input
              type="password"
              class={css.input}
              aria-label={t('keys-pkcs12-password')}
              value={password()}
              onInput={(e) => setPassword(e.currentTarget.value)}
            />
          </label>
        </div>
      </Show>

      <Show when={preview()}>
        {(p) => (
          <div class={css.preview} role="group" aria-label={t('keys-import-preview')}>
            <strong>{t('keys-preview')}</strong>
            <span>{t('keys-preview-type', { kind: p().key.kind.toUpperCase() })}</span>
            <span aria-label={t('keys-preview-fingerprint-aria')}>
              {t('keys-preview-fingerprint', { fp: isolate(groupFingerprint(p().key.fingerprint)) })}
            </span>
            <span>
              {p().encryptedPrivateBundle !== null ? t('keys-preview-has-private') : t('keys-preview-public-only')}
            </span>
          </div>
        )}
      </Show>

      <div class={css.actions}>
        <button type="button" class={css.buttonGhost} onClick={props.onClose}>
          {t('keys-cancel')}
        </button>
        <button type="button" class={css.buttonGhost} disabled={busy()} onClick={() => void onPreview()}>
          {t('keys-preview')}
        </button>
        <button type="button" class={css.button} disabled={preview() === null || busy()} onClick={() => void onConfirm()}>
          {t('keys-import-submit')}
        </button>
      </div>
    </Dialog>
  );
}
