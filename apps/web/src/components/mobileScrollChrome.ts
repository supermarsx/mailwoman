import {createEffect, createSignal, on, onCleanup, onMount, type Accessor} from 'solid-js';

interface ScrollChromeOptions {
  root: () => HTMLElement | undefined;
  selector: string;
  active: Accessor<boolean>;
  scope: Accessor<unknown>;
  parentViewport?: string;
  onDirection?: (down: boolean) => void;
  onFit?: () => void;
}

type ScrollViewport = HTMLElement | 'frame';

/** Observe actual scroll offsets from this pane and its authenticated reader frame.
 * Each viewport accumulates its own movement; short direction changes cancel out. */
export function createMobileScrollChrome(options: ScrollChromeOptions) {
  const [hidden, setHidden] = createSignal(false);
  const [engaged, setEngaged] = createSignal(false);
  const positions = new Map<ScrollViewport, {y: number; travel: number; extent?: number; fitExtent?: number}>();
  let compactedBy: {source: ScrollViewport; extent: number | undefined} | undefined;
  let parent: HTMLElement | null = null;
  let lastChange = -Infinity;
  const extent = (node: HTMLElement) => Math.max(0, node.scrollHeight - node.clientHeight);
  function seed(node: HTMLElement) { positions.set(node, {y: node.scrollTop, travel: 0, extent: extent(node)}); }
  function reset() {
    positions.clear();
    compactedBy = undefined;
    setHidden(false);
    setEngaged(false);
    lastChange = -Infinity;
    const root = options.root();
    if (root?.matches(options.selector)) seed(root);
    root?.querySelectorAll<HTMLElement>(options.selector).forEach(seed);
    if (parent) seed(parent);
  }
  function observe(y: number, source: ScrollViewport, frameExtent?: number) {
    if (!options.active() || !Number.isFinite(y) || y < 0) return;
    const previous = positions.get(source) ?? {y: 0, travel: 0};
    const max = source === 'frame' ? frameExtent : extent(source);
    const delta = y - previous.y;
    const travel = Math.sign(delta) === Math.sign(previous.travel) ? previous.travel + delta : delta;
    if (positions.size > 4 && !positions.has(source)) positions.clear();
    const fitExtent = max !== undefined && previous.fitExtent !== undefined && max <= previous.fitExtent + 1 ? previous.fitExtent : undefined;
    const current = {y, travel, ...(max === undefined ? {} : {extent: max}), ...(fitExtent === undefined ? {} : {fitExtent})};
    positions.set(source, current);
    if (options.onFit && compactedBy?.source === source && max !== undefined && max <= 1 && y <= 1) {
      // Reopening can restore the old scroll range. Leave this short viewport
      // expanded until it gains more content or the available space changes.
      const expandedExtent = compactedBy.extent ?? previous.extent;
      if (expandedExtent !== undefined) current.fitExtent = expandedExtent;
      current.travel = 0;
      compactedBy = undefined;
      setHidden(false);
      setEngaged(false);
      options.onFit();
      return;
    }
    if (!delta) { current.travel = previous.travel; return; }
    if (!options.onDirection && y > 8 && performance.now() - lastChange < 120) {
      current.travel = 0;
      return;
    }
    // Collapsing chrome can leave the old offset outside the viewport's new
    // scroll range. Treat a move to that boundary as a layout correction.
    if (max !== undefined && previous.extent !== undefined && max < previous.extent
      && previous.y > max && Math.abs(y - max) <= 1 && delta < 0) {
      current.travel = 0;
      return;
    }
    const atTop = y <= 8 && delta < 0;
    if (!atTop && Math.abs(travel) < 16) return;
    const down = !atTop && travel > 0;
    current.travel = 0;
    if (down && current.fitExtent !== undefined) return;
    if (engaged() ? hidden() === down : !down && Math.abs(travel) < 16) return;
    compactedBy = down && options.onFit ? {source, extent: max} : undefined;
    setEngaged(true);
    setHidden(down);
    lastChange = performance.now();
    options.onDirection?.(down);
  }
  createEffect(on(options.scope, reset));
  createEffect(on(options.active, reset));
  onMount(() => {
    const root = options.root();
    if (!root) return;
    parent = options.parentViewport ? root.parentElement?.closest<HTMLElement>(options.parentViewport) ?? null : null;
    reset();
    const scroll = (event: Event) => {
      const target = event.target;
      if (target instanceof HTMLElement && (root.matches(options.selector) ? target === root : target.matches(options.selector))) observe(target.scrollTop, target);
    };
    const parentScroll = (event: Event) => {
      if (parent && event.target === parent && parent.contains(root)) observe(parent.scrollTop, parent);
    };
    root.addEventListener('scroll', scroll, true);
    parent?.addEventListener('scroll', parentScroll);
    onCleanup(() => { root.removeEventListener('scroll', scroll, true); parent?.removeEventListener('scroll', parentScroll); });
  });
  return {hidden, engaged, observe: (y: number, maxY?: number) => observe(y, 'frame', maxY), reset, seed};
}
