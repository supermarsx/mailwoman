import { fireEvent, render, waitFor } from '@solidjs/testing-library';
import { expect, it, vi } from 'vitest';
import { DesktopAttachmentDragButton } from './DesktopAttachmentDragButton.tsx';

function pointer(button: HTMLElement, type: string, clientX: number, buttons = 1): void {
  const event = new MouseEvent(type, {bubbles:true,clientX,buttons});
  Object.defineProperties(event, {pointerId:{value:1},pointerType:{value:'mouse'}});
  fireEvent(button,event);
}

it('waits for movement with a pressed primary button before starting the drag', async () => {
  const start = vi.fn(async () => undefined);
  const prepare = vi.fn(async (_signal: AbortSignal) => start);
  const view = render(() => <DesktopAttachmentDragButton prepare={prepare} onError={vi.fn()} download={vi.fn()} />);
  const button = view.getByTestId('attachment-drag-desktop');
  pointer(button, 'pointerdown', 5);
  pointer(button, 'pointermove', 8);
  expect(prepare).not.toHaveBeenCalled();
  pointer(button, 'pointermove', 15);
  await waitFor(() => expect(start).toHaveBeenCalledOnce());
  expect(prepare).toHaveBeenCalledOnce();
});

it('aborts preparation when the pointer is released before the file is ready', async () => {
  const start = vi.fn(async () => undefined);
  let resolve!: (callback: () => Promise<void>) => void;
  const prepare = vi.fn((_signal: AbortSignal) => new Promise<() => Promise<void>>(ready => {resolve=ready;}));
  const view = render(() => <DesktopAttachmentDragButton prepare={prepare} onError={vi.fn()} download={vi.fn()} />);
  const button = view.getByTestId('attachment-drag-desktop');
  pointer(button, 'pointerdown', 1);
  pointer(button, 'pointermove', 10);
  pointer(button, 'pointerup', 10, 0);
  expect(prepare.mock.calls[0]?.[0].aborted).toBe(true);
  resolve(start);
  await waitFor(() => expect(button).toHaveAttribute('aria-busy','false'));
  expect(start).not.toHaveBeenCalled();
});
