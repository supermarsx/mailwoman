import { For, Show, createResource, createSignal, type JSX } from 'solid-js';
import {
  createEvidence, downloadEvidence, evidenceManifestPath, evidenceSegmentPath, loadEvidence, verifyEvidence,
  type EvidenceCase, type EvidenceVerification,
} from '../../../api/admin/retention.ts';
import { formatDateTime, t } from '../../../i18n';
import * as css from '../admin.css.ts';
import { describeAdminError } from '../shell/Feedback.tsx';
import { ConfirmDialog } from '../shell/ConfirmDialog.tsx';
import { formatBytes } from './model.ts';

export const liveEvidenceApi = { load: loadEvidence, create: createEvidence, verify: verifyEvidence, download: downloadEvidence };
export type EvidenceApi = typeof liveEvidenceApi;

export function EvidenceCases(props: {
  chosen: () => readonly string[];
  clear: () => void;
  canCreate: boolean;
  api: EvidenceApi;
}): JSX.Element {
  const api = props.api;
  const [page, { refetch }] = createResource(() => api.load());
  const [older, setOlder] = createSignal<EvidenceCase[]>([]);
  const [next, setNext] = createSignal<string | null | undefined>();
  const [reference, setReference] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  const [failure, setFailure] = createSignal<unknown>();
  const [verification, setVerification] = createSignal<Record<string, EvidenceVerification>>({});
  const [newCase, setNewCase] = createSignal<EvidenceCase>();
  const [confirm, setConfirm] = createSignal<{ label: string; detail: string; work: () => Promise<void> }>();

  const cases = (): EvidenceCase[] => {
    const cases = [...(page.error ? [] : page.latest?.cases ?? []), ...older()];
    const recent = newCase();
    return recent ? [recent, ...cases.filter((entry) => entry.caseId !== recent.caseId)] : cases;
  };
  const continueFrom = () => next() === undefined ? (page.error ? null : page.latest?.next) : next();
  const run = async (work: () => Promise<void>): Promise<void> => {
    setBusy(true);
    setFailure(undefined);
    try { await work(); } catch (error) { setFailure(error); } finally { setBusy(false); }
  };
  const requestDownload = (label: string, path: string, filename: string): void => {
    setConfirm({ label, detail: 'admin-retention-evidence-download-confirm', work: () => api.download(path, filename) });
  };

  return (
    <section aria-labelledby="retention-evidence-title">
      <h4 id="retention-evidence-title">{t('admin-retention-evidence-title')}</h4>
      <p class={css.note}>{t('admin-retention-evidence-intro')}</p>
      <Show when={props.canCreate}>
        <form class={css.headingRow} onSubmit={(event) => {
          event.preventDefault();
          const caseReference = reference().trim();
          const selected = [...props.chosen()];
          if (!caseReference || selected.length === 0) return;
          setConfirm({
            label: 'admin-retention-evidence-create',
            detail: 'admin-retention-evidence-create-confirm',
            work: async () => {
              const result = await api.create(caseReference, selected);
              setNewCase(result);
              setReference('');
              props.clear();
              setOlder([]);
              setNext(undefined);
              void refetch();
            },
          });
        }}>
          <label>{t('admin-retention-evidence-reference')}{' '}
            <input maxLength={128} required value={reference()} onInput={(event) => setReference(event.currentTarget.value)} />
          </label>
          <span>{t('admin-retention-evidence-selected', { count: props.chosen().length })}</span>
          <button type="submit" class="btn" disabled={busy() || !reference().trim() || props.chosen().length === 0}>
            {t('admin-retention-evidence-create')}
          </button>
        </form>
      </Show>
      <Show when={failure() ?? page.error}><p role="alert">{describeAdminError(failure() ?? page.error)}</p></Show>
      <Show when={page.loading}><p role="status">{t('admin-retention-evidence-loading')}</p></Show>
      <Show when={!page.loading && !page.error && cases().length === 0}>
        <p>{t('admin-retention-evidence-empty')}</p>
      </Show>
      <For each={cases()}>{(entry) => (
        <details>
          <summary>{entry.reference} · {formatDateTime(entry.createdAt * 1000)}</summary>
          <div class={css.headingRow}>
            <button type="button" class="btn btn--ghost" disabled={busy()}
              onClick={() => requestDownload('admin-retention-evidence-manifest', evidenceManifestPath(entry.caseId), `evidence-${entry.caseId}.json`)}>
              {t('admin-retention-evidence-manifest')}
            </button>
            <button type="button" class="btn btn--ghost" disabled={busy()} onClick={() => void run(async () => {
              const verified = await api.verify(entry.caseId);
              setVerification((current) => ({ ...current, [entry.caseId]: verified }));
            })}>{t('admin-retention-evidence-verify')}</button>
            <Show when={verification()[entry.caseId]}>
              {(result) => <p role="status">{t(result().ok ? 'admin-retention-evidence-match' : 'admin-retention-evidence-failed')}</p>}
            </Show>
          </div>
          <ul>
            <For each={entry.entries}>{(segment) => (
              <li>
                {t(`admin-retention-store-${segment.storeId}`)} · {segment.sequence} · {formatBytes(segment.bytes)}{' '}
                <button type="button" class="btn btn--ghost" disabled={busy()}
                  onClick={() => requestDownload('admin-retention-archive-export', evidenceSegmentPath(entry.caseId, segment.segmentId), `evidence-${entry.caseId}-${segment.segmentId}.ndjson`)}>
                    {t('admin-retention-archive-export')}
                </button>
                <Show when={verification()[entry.caseId]?.entries.find((result) => result.segmentId === segment.segmentId)}>
                  {(result) => <> · {t(`admin-retention-evidence-status-${result().status}`)}</>}
                </Show>
              </li>
            )}</For>
          </ul>
        </details>
      )}</For>
      <Show when={continueFrom()}>{(cursor) => (
        <button type="button" class="btn btn--ghost" disabled={busy()} onClick={() => void run(async () => {
          const result = await api.load(cursor());
          setOlder((current) => [...current, ...result.cases]);
          setNext(result.next);
        })}>{t('admin-retention-evidence-more')}</button>
      )}</Show>
      <ConfirmDialog open={confirm() !== undefined} title={t(confirm()?.label ?? 'admin-retention-evidence-title')}
        body={t(confirm()?.detail ?? 'admin-retention-evidence-intro')}
        confirmLabel={t(confirm()?.label ?? 'admin-retention-evidence-title')} danger={false}
        onCancel={() => setConfirm(undefined)} onConfirm={async () => {
          await confirm()?.work();
          setConfirm(undefined);
        }} />
    </section>
  );
}
