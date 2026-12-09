import { createUniqueId, Show, type JSX } from 'solid-js';
import { MAX_ROTATION_HOURS, type ClientAccessRotationPolicy, type ClientAccessView } from '../../api/admin/clientAccess.ts';
import { isMailbox } from '../../api/jmapCompose.ts';
import { t } from '../../i18n';
import { formatDateTime } from '../../i18n/format.ts';
import * as css from './admin.css.ts';

export interface RotationDraft {
 enabled: boolean;
 period: string;
 unit: 'hours' | 'days';
 delivery: 'email' | 'file';
 recipient: string;
}

export function rotationDraft(view?: ClientAccessView): RotationDraft {
 const schedule = view?.rotation;
 const hours = schedule?.intervalHours ?? 24;
 const days = hours % 24 === 0;
 return {
  enabled: !!schedule,
  period: String(days ? hours / 24 : hours),
  unit: days ? 'days' : 'hours',
  delivery: schedule?.delivery.kind ?? (view?.rotationEmailUnavailable && view.rotationFileAvailable ? 'file' : 'email'),
  recipient: schedule?.delivery.kind === 'email' ? schedule.delivery.recipient : '',
 };
}

export function rotationChange(draft: RotationDraft): ClientAccessRotationPolicy | null {
 if (!draft.enabled) return null;
 const intervalHours = Number(draft.period) * (draft.unit === 'days' ? 24 : 1);
 const delivery = draft.delivery === 'file'
  ? { kind: 'file' } as const
  : { kind: 'email', recipient: draft.recipient.trim() } as const;
 return { intervalHours, delivery };
}

export function sameRotation(left: ClientAccessRotationPolicy | null, right: ClientAccessRotationPolicy | null): boolean {
 if (!left || !right) return left === right;
 return left.intervalHours === right.intervalHours && left.delivery.kind === right.delivery.kind
  && (left.delivery.kind !== 'email' || (right.delivery.kind === 'email' && left.delivery.recipient === right.delivery.recipient));
}

export function validRotation(draft: RotationDraft, view: ClientAccessView): boolean {
 const schedule = rotationChange(draft);
 return !schedule || (
  view.rotationPublicUrlConfigured === true
  && /^\d+$/.test(draft.period)
  && schedule.intervalHours >= 1
  && schedule.intervalHours <= MAX_ROTATION_HOURS
  && (schedule.delivery.kind === 'file'
   ? view.rotationFileAvailable === true
   : view.rotationEmailUnavailable === null && isMailbox(schedule.delivery.recipient))
 );
}

export function ClientAccessRotation(props: {
 view: ClientAccessView;
 draft: RotationDraft;
 slugEnabled: boolean;
 disabled: boolean;
 onChange: (draft: RotationDraft) => void;
}): JSX.Element {
 const id = createUniqueId();
 const change = (patch: Partial<RotationDraft>) => props.onChange({ ...props.draft, ...patch });
 return (
  <fieldset class={css.card} disabled={props.disabled}>
   <legend>{t('admin-client-rotation-title')}</legend>
   <label>
    <input type="checkbox" checked={props.draft.enabled} onChange={event => change({ enabled: event.currentTarget.checked })}/>
    {t('admin-client-rotation-enable')}
   </label>
   <Show when={props.draft.enabled}>
    <p class={css.note}>{t('admin-client-rotation-help')}</p>
    <Show when={!props.slugEnabled}><p class={css.note}>{t('admin-client-rotation-needs-slug')}</p></Show>
    <Show when={!props.view.rotationPublicUrlConfigured}><p class={css.note}>{t('admin-client-rotation-needs-public-url')}</p></Show>
    <div class={css.grid}>
     <label class="field">{t('admin-client-rotation-period')}
      <input type="number" min="1" step="1" max={props.draft.unit === 'days' ? MAX_ROTATION_HOURS / 24 : MAX_ROTATION_HOURS}
       value={props.draft.period} onInput={event => change({ period: event.currentTarget.value })}/>
     </label>
     <label class="field">{t('admin-client-rotation-unit')}
      <select value={props.draft.unit} onChange={event => change({ unit: event.currentTarget.value === 'days' ? 'days' : 'hours' })}>
       <option value="hours">{t('admin-client-rotation-unit-hours')}</option>
       <option value="days">{t('admin-client-rotation-unit-days')}</option>
      </select>
     </label>
    </div>
    <label class="field">{t('admin-client-rotation-delivery')}
     <select value={props.draft.delivery} onChange={event => change({ delivery: event.currentTarget.value === 'file' ? 'file' : 'email' })}>
      <option value="email">{t('admin-client-rotation-delivery-email')}</option>
      <option value="file">{t('admin-client-rotation-delivery-file')}</option>
     </select>
    </label>
    <Show when={props.draft.delivery === 'email'} fallback={
     <p class={css.note}>{t(props.view.rotationFileAvailable ? 'admin-client-rotation-file-help' : 'admin-client-rotation-file-unavailable')}</p>
    }>
     <label class="field">{t('admin-client-rotation-recipient')}
      <input type="text" inputmode="email" autocomplete="off" spellcheck={false} aria-describedby={props.view.rotationEmailUnavailable ? `${id}-email` : undefined}
       value={props.draft.recipient} onInput={event => change({ recipient: event.currentTarget.value })}/>
     </label>
     <Show when={props.view.rotationEmailUnavailable}>
      <p class={css.note} id={`${id}-email`}>{t('admin-client-rotation-email-unavailable')}</p>
     </Show>
    </Show>
   </Show>
   <Show when={props.view.nextRotationAt}>{next => <p class={css.note} role="status">{t('admin-client-rotation-next', { time: formatDateTime(next()) })}</p>}</Show>
   <Show when={props.view.rotationDeliveryPending}><p class={css.note} role="status">{t('admin-client-rotation-pending')}</p></Show>
  </fieldset>
 );
}
