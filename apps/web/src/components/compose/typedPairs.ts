const pairs = new Map([
  ['(', ')'], ['[', ']'], ['{', '}'], ['"', '"'], ["'", "'"], ['“', '”'], ['‘', '’'], ['«', '»'],
]);
const closers = new Set(pairs.values());

type PairEdit = { kind: 'surround'; open: string; close: string } | { kind: 'move' };

export function isBrowserFormatKey(event: KeyboardEvent): boolean {
  return !event.isComposing && (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && /^[biu]$/i.test(event.key);
}

export function isPairKey(key: string): boolean {
  return pairs.has(key) || closers.has(key);
}

export function pairForKey(event: KeyboardEvent, selected: boolean, before: string, after: string): PairEdit | undefined {
  if (event.defaultPrevented || event.isComposing || event.keyCode === 229 || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
  const key = event.key;
  if (!selected && after === key && closers.has(key)) return { kind: 'move' };
  const close = pairs.get(key);
  if (!close) return;
  const quote = key === "'" || key === '"' || key === '‘' || key === '“';
  if (!selected && quote && /[\p{L}\p{N}]/u.test(before)) return;
  if (!selected && after && !/[\s.,:;!?]/u.test(after) && !closers.has(after)) return;
  return { kind: 'surround', open: key, close };
}
