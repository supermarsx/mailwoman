import type {Email, Id} from '../../api/jmap-types.ts';

/** A continuation can overlap the previous rows when the server window shifts.
 * Index only the incoming page, and keep the original array if nothing is new. */
function appendPage(prev: Email[], page: Email[]): Email[] {
  if (page.length === 0) return prev;
  const incoming = new Set(page.map(message => message.id));
  for (const message of prev) {
    if (incoming.delete(message.id) && incoming.size === 0) return prev;
  }
  return incoming.size === page.length
    ? [...prev, ...page]
    : [...prev, ...page.filter(message => incoming.has(message.id))];
}

/** Outside a jump or a windowed list every previous header is still on screen,
 * so there cannot be any selected off-window headers to retain. */
export function mergeMailPage(
  before: Email[], beforeWindow: Email[], page: Email[], jump: boolean, selected: ReadonlySet<Id>,
): {nextWindow: Email[]; next: Email[]} {
  const nextWindow = jump ? page : appendPage(beforeWindow, page);
  if ((!jump && beforeWindow === before) || selected.size === 0) return {nextWindow, next: nextWindow};
  const active = new Set(nextWindow.map(message => message.id));
  const retained = before.filter(message => selected.has(message.id) && !active.has(message.id));
  return {nextWindow, next: retained.length ? [...nextWindow, ...retained] : nextWindow};
}
