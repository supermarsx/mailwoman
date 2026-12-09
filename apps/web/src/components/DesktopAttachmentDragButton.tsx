import { createSignal, onCleanup, type JSX } from 'solid-js';
import { t } from '../i18n';
import { Icon } from './Icon.tsx';

export function DesktopAttachmentDragButton(props: {
  prepare: (signal: AbortSignal) => Promise<(() => Promise<void>) | undefined>;
  onError: () => void;
  download: () => void;
}): JSX.Element {
  let gesture: { pointerId: number; x: number; y: number; controller: AbortController; moved: boolean } | undefined;
  const [busy, setBusy] = createSignal(false);

  function cancel(): void {
    gesture?.controller.abort();
    gesture = undefined;
  }
  onCleanup(cancel);

  function down(event: PointerEvent & { currentTarget: HTMLButtonElement }): void {
    if (busy() || event.button !== 0 || event.pointerType === 'touch') return;
    cancel();
    gesture = {pointerId: event.pointerId, x: event.clientX, y: event.clientY, controller: new AbortController(), moved: false};
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  async function move(event: PointerEvent & { currentTarget: HTMLButtonElement }): Promise<void> {
    const active = gesture;
    if (!active || active.pointerId !== event.pointerId || active.moved) return;
    if (!(event.buttons & 1)) { cancel(); return; }
    if (Math.hypot(active.x - event.clientX, active.y - event.clientY) < 5) return;
    const button = event.currentTarget;
    active.moved = true;
    setBusy(true);
    try {
      const start = await props.prepare(active.controller.signal);
      if (!start || gesture !== active || active.controller.signal.aborted) return;
      gesture = undefined;
      if (button.hasPointerCapture?.(active.pointerId)) button.releasePointerCapture(active.pointerId);
      await start();
    } catch {
      if (!active.controller.signal.aborted) props.onError();
    } finally {
      if (gesture === active) gesture = undefined;
      setBusy(false);
    }
  }

  return (
    <button type="button" class="mw-thumb__download" data-no-toggle="" data-testid="attachment-drag-desktop"
      aria-label={t('reader-attachment-drag-desktop')} data-tooltip={t('reader-attachment-drag-desktop')}
      aria-busy={busy()} style={{cursor:busy()?'progress':'grab','touch-action':'none'}}
      onPointerDown={down} onPointerMove={event => void move(event)}
      onPointerUp={cancel} onPointerCancel={cancel} onLostPointerCapture={cancel}
      onClick={event => {event.stopPropagation(); if (event.detail === 0) props.download();}}>
      <Icon name="grip" />
    </button>
  );
}
