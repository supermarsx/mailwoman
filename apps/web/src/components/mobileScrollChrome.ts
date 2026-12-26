import {createEffect, createMemo, createSignal, on, onCleanup, onMount, type Accessor} from 'solid-js';

interface ScrollChromeOptions {
  root: () => HTMLElement | undefined;
  selector: string;
  active: Accessor<boolean>;
  scope: Accessor<unknown>;
  parentViewport?: string;
  /** List views already report restored anchors through seed(). */
  trackedOffsets?: boolean;
  onDirection?: (down: boolean) => void;
  onFit?: () => void;
}

type ScrollViewport = HTMLElement | 'frame';

/** Observe actual scroll offsets from this pane and its authenticated reader frame.
 * Each viewport accumulates its own movement; short direction changes cancel out. */
export function createMobileScrollChrome(options: ScrollChromeOptions) {
  // The pane visibility accessor also reads mailbox and preference state.
  // Those dependencies can change while the pane remains active.
  const active = createMemo(options.active);
  const scope = createMemo(options.scope);
  const [hidden, setHidden] = createSignal(false);
  const [engaged, setEngaged] = createSignal(false);
  const positions = new Map<ScrollViewport, {y: number; travel: number; extent?: number; fitExtent?: number}>();
  let compactedBy: {source: ScrollViewport; extent: number | undefined} | undefined;
  let parent: HTMLElement | null = null;
  let lastChange = -Infinity;
  let revealed = false;
  const extent = (node: HTMLElement) => Math.max(0, node.scrollHeight - node.clientHeight);
  function seed(node: HTMLElement) { positions.set(node, {y: node.scrollTop, travel: 0, extent: extent(node)}); }
  function reset(tracked = false) {
    if (tracked) {
      // Reuse the last observed list offset. Reading scrollTop and scrollHeight
      // while the list is being replaced forces synchronous layout.
      for (const [source, previous] of positions) {
        if (source === 'frame' || !source.isConnected) positions.delete(source);
        else positions.set(source, {y: previous.y, travel: 0});
      }
    } else positions.clear();
    compactedBy = undefined;
    setHidden(false);
    setEngaged(false);
    lastChange = -Infinity;
    revealed = false;
    if (tracked || !active()) return;
    const root = options.root();
    if (root?.matches(options.selector)) seed(root);
    root?.querySelectorAll<HTMLElement>(options.selector).forEach(seed);
    if (parent) seed(parent);
  }
  function observe(y: number, source: ScrollViewport, frameExtent?: number) {
    if (!active() || !Number.isFinite(y)) return;
    y = Math.max(0, y); // iOS rubber-band scrolling can skip zero.
    const previous = positions.get(source) ?? {y: 0, travel: 0};
    const max = source === 'frame' ? frameExtent : extent(source);
    const delta = y - previous.y;
    const travel = Math.sign(delta) === Math.sign(previous.travel) ? previous.travel + delta : delta;
    if (positions.size > 4 && !positions.has(source)) positions.clear();
    const fitExtent = max !== undefined && previous.fitExtent !== undefined && max <= previous.fitExtent + 1 ? previous.fitExtent : undefined;
    const current = {y, travel, ...(max === undefined ? {} : {extent: max}), ...(fitExtent === undefined ? {} : {fitExtent})};
    positions.set(source, current);
    if (compactedBy?.source === source && max !== undefined && max <= 1 && y <= 1) {
      // Reopening can restore the old scroll range. Leave this short viewport
      // expanded until it gains more content or the available space changes.
      const expandedExtent = compactedBy.extent ?? previous.extent;
      if (expandedExtent !== undefined) current.fitExtent = expandedExtent;
      current.travel = 0;
      compactedBy = undefined;
      setHidden(false);
      setEngaged(false);
      options.onFit?.();
      return;
    }
    if (!delta) { current.travel = previous.travel; return; }
    // Dampen only re-collapse. A quick reversal may be the only upward event.
    if (!options.onDirection && delta > 0 && performance.now() - lastChange < 180) {
      current.travel = 0;
      return;
    }
    // Collapsing chrome can leave the old offset outside the viewport's new
    // scroll range. Treat a move to that boundary as a layout correction.
    if (y > 8 && max !== undefined && previous.extent !== undefined && max < previous.extent
      && previous.y > max && Math.abs(y - max) <= 1 && delta < 0) {
      current.travel = 0;
      return;
    }
    const atTop = y <= 8 && delta < 0;
    if (!atTop && Math.abs(travel) < (travel < 0 && hidden() ? 8 : 16)) return;
    const down = !atTop && travel > 0;
    current.travel = 0;
    if (down && (revealed || current.fitExtent !== undefined || y <= 8)) return;
    if (!down) revealed = false;
    if (engaged() ? hidden() === down : !down && Math.abs(travel) < 16) return;
    compactedBy = down && (options.onFit || !options.onDirection) ? {source, extent: max} : undefined;
    setEngaged(true);
    setHidden(down);
    lastChange = performance.now();
    options.onDirection?.(down);
  }
  // onMount owns initial measurement, including the parent viewport.
  createEffect(on(scope, () => reset(options.trackedOffsets), {defer:true}));
  createEffect(on(active, () => reset(), {defer:true}));
  onMount(() => {
    const root = options.root();
    if (!root) return;
    parent = options.parentViewport ? root.parentElement?.closest<HTMLElement>(options.parentViewport) ?? null : null;
    reset();
    const scroll = (event: Event) => {
      const target = event.target;
      if (active() && target instanceof HTMLElement && (root.matches(options.selector) ? target === root : target.matches(options.selector))) observe(target.scrollTop, target);
    };
    const parentScroll = (event: Event) => {
      if (active() && parent && event.target === parent && parent.contains(root)) observe(parent.scrollTop, parent);
    };
    root.addEventListener('scroll', scroll, true);
    parent?.addEventListener('scroll', parentScroll);
    onCleanup(() => { root.removeEventListener('scroll', scroll, true); parent?.removeEventListener('scroll', parentScroll); });
  });
  function reveal() {
    // Keep offsets, including the sandboxed frame's. Ignore continued downward
    // momentum until the user reverses direction or switches messages/folders.
    revealed = true;
    compactedBy = undefined;
    for (const position of positions.values()) position.travel = 0;
    setHidden(false);
    setEngaged(true);
  }
  return {hidden, engaged, observe: (y: number, maxY?: number) => observe(y, 'frame', maxY), reset, seed, reveal};
}
