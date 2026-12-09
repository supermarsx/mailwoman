// The narrow-viewport (phone-width) switch for the mailbox shell.
//
// The LAYOUT is CSS: `styles/app.css` turns the shell into a single-pane stack
// at a layout width of 760px, including when interface scaling narrows the available
// space. `readerPane.css.ts` guards the desktop overrides above that width. This module is
// the JS-observable companion to that breakpoint, for the things CSS cannot do:
// moving focus into the reader when it covers the list, making the covered list
// inert, and rendering the top bar only where the folder list is a drawer.
//
// Environments without layout use the physical viewport media query when available.

import { createSignal, onCleanup, type Accessor } from 'solid-js';
import { interfacePixels } from '../theme/interfaceScale.ts';

/** Must stay in step with the app-viewport container query in styles/app.css. */
const NARROW_WIDTH = 760;
export const NARROW_QUERY = `(max-width: ${NARROW_WIDTH}px)`;

/**
 * A live "is the viewport at phone width" accessor. Call inside a component (or
 * another reactive owner): the media-query listener is removed on cleanup.
 */
export function createNarrowViewport(): Accessor<boolean> {
  const mql = typeof matchMedia === 'function' ? matchMedia(NARROW_QUERY) : null;
  const body = document.body;
  const readNarrow = () => {
    const width = body.getBoundingClientRect().width;
    return width > 0 ? interfacePixels(width) <= NARROW_WIDTH : mql?.matches === true;
  };
  const [narrow, setNarrow] = createSignal(readNarrow());
  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(() => setNarrow(readNarrow()));
    observer.observe(body);
    onCleanup(() => observer.disconnect());
  }
  if (mql !== null && typeof mql.addEventListener === 'function') {
    const onChange = (): void => {
      setNarrow(readNarrow());
    };
    mql.addEventListener('change', onChange);
    onCleanup(() => mql.removeEventListener('change', onChange));
  }
  return narrow;
}

/**
 * Focus the list row to return to after the reader closes: the row that was
 * marked current if it is still mounted, otherwise the list's roving-focus row.
 * Returns whether a row took focus.
 */
export function focusListRow(previous: HTMLElement | null): boolean {
  const target =
    previous !== null && previous.isConnected
      ? previous
      : document.querySelector<HTMLElement>('.list__row[tabindex="0"]');
  if (target === null) return false;
  target.focus();
  return document.activeElement === target;
}

/**
 * Whether keyboard focus has nowhere useful to be: on `<body>`, or on an
 * element that is hidden or inert (the message list a covering reader or an
 * inactive tab just hid). Opening a message leaves focus where it is unless
 * this is true (t51): a visible list row keeps it.
 */
export function focusIsLost(doc: Document = document): boolean {
  const el = doc.activeElement;
  if (!(el instanceof HTMLElement) || el === doc.body) return true;
  if (el.closest('[hidden], [inert]') !== null) return true;
  return typeof el.checkVisibility === 'function' && !el.checkVisibility();
}
