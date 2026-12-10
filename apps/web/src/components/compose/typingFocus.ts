/** Input and navigation gestures from either the page editor or its native HTML document. */
export interface TypingFocusGestures {
  typed: () => void;
  reveal: () => boolean;
}

export function attachTypingFocusGestures(root: HTMLElement | Document, gestures: TypingFocusGestures): () => void {
  const listeners = new AbortController();
  const options = { signal: listeners.signal };
  const captured = { ...options, capture: true };
  let ignoreResizeScrollUntil = 0;
  const typed = (): void => {
    ignoreResizeScrollUntil = Date.now() + 250;
    gestures.typed();
  };
  function editorTarget(event: Event): boolean {
    const target = event.target as HTMLElement | null;
    return typeof target?.closest === 'function' &&
      (target.contentEditable === 'true' || target.closest('textarea,[contenteditable="true"]') !== null);
  }
  root.addEventListener('input', event => {
    if (editorTarget(event) && !(event as InputEvent).isComposing) typed();
  }, captured);
  root.addEventListener('compositionend', event => {
    if (editorTarget(event)) typed();
  }, captured);
  root.addEventListener('wheel', event => {
    const wheel = event as WheelEvent;
    if (!wheel.ctrlKey && wheel.deltaY < 0 && -wheel.deltaY > Math.abs(wheel.deltaX)) gestures.reveal();
  }, { ...options, passive: true });
  let touchStart: number | undefined;
  root.addEventListener('touchstart', event => {
    const touches = (event as TouchEvent).touches;
    touchStart = touches.length === 1 ? touches[0]?.clientY : undefined;
  }, { ...options, passive: true });
  root.addEventListener('touchmove', event => {
    const touches = (event as TouchEvent).touches;
    const current = touches.length === 1 ? touches[0]?.clientY : undefined;
    if (current !== undefined && touchStart !== undefined && current - touchStart > 12) {
      touchStart = undefined;
      gestures.reveal();
    }
  }, { ...options, passive: true });
  const positions = new WeakMap<Node, number>();
  root.addEventListener('scroll', event => {
    const target = event.target as (Document | HTMLElement) | null;
    const scrollingElement = target && 'scrollingElement' in target ? target.scrollingElement : target;
    if (!scrollingElement || typeof scrollingElement.scrollTop !== 'number') return;
    const top = scrollingElement.scrollTop, previous = positions.get(scrollingElement);
    positions.set(scrollingElement, top);
    if (Date.now() >= ignoreResizeScrollUntil && previous !== undefined && top < previous - 2) gestures.reveal();
  }, { ...captured, passive: true });
  root.addEventListener('keydown', event => {
    const key = event as KeyboardEvent;
    if (key.isComposing || key.keyCode === 229) return;
    if (key.key === 'PageUp' || (key.key === 'Home' && (key.ctrlKey || key.metaKey))) gestures.reveal();
    if (key.key === 'Escape' && gestures.reveal()) {
      key.preventDefault();
      key.stopPropagation();
    }
  }, captured);
  return () => listeners.abort();
}
