import {interfacePixels} from '../theme/interfaceScale.ts';
import { createSignal, createUniqueId, onCleanup, onMount, Show, type JSX } from 'solid-js';
import { Portal } from 'solid-js/web';
import {floatingMount,useFloatingLayer} from './floatingLayer.ts';
import * as css from './tooltip.css.ts';

const controls = 'button,a[href],input,select,textarea,[role="button"],[role="tab"],[role="switch"],[role="checkbox"],[role="separator"],[title],[data-tooltip],[data-tooltip-title]';
// A frame's `title` is its accessible name (WCAG 4.1.2, axe `frame-title`), not a
// tooltip, so frames keep theirs.
const excluded = '[contenteditable]:not([contenteditable="false"]),[data-tooltip="off"],iframe,frame';

// Adopted elements and popup-created elements can have different realm prototypes.
const isElement = (value:unknown):value is HTMLElement => !!value && typeof value==='object' && (value as Node).nodeType===1;
const isNode = (value:unknown):value is Node => !!value && typeof value==='object' && typeof (value as Node).nodeType==='number';

/** App chrome only. Explicit descriptions take precedence over adopted native titles. */
export function tooltipDescription(element: HTMLElement): string | null {
  if (element.closest(excluded)) return null;
  const explicit = element.getAttribute('data-tooltip');
  if (explicit?.trim()) return explicit.trim();
  const title = element.getAttribute('title') ?? element.getAttribute('data-tooltip-title');
  if (title?.trim()) return title.trim();
  if (!element.textContent?.trim()) return element.getAttribute('aria-label')?.trim() || null;
  // Existing icon controls also use a visually hidden span as their accessible name.
  const labels = Array.from(element.childNodes).filter(node => (!isElement(node) || node.namespaceURI !== 'http://www.w3.org/2000/svg') && node.textContent?.trim());
  if (element.querySelector('svg') && labels.length && labels.every(node => {
    if (!isElement(node)) return false;
    const style = (node.ownerDocument.defaultView ?? window).getComputedStyle(node);
    return style.position === 'absolute' && style.width === '1px' && style.height === '1px' && style.overflow === 'hidden';
  })) return labels.map(node => node.textContent?.trim()).join(' ');
  return null;
}

/** One delegated, non-modal layer; never wraps controls or intercepts activation. */
export function TooltipLayer(props:{document?:Document} = {}): JSX.Element {
  const scopeDocument=props.document ?? document;
  const scopeWindow=scopeDocument.defaultView ?? window;
  const id = `tooltip-${createUniqueId()}`;
  const [text, setText] = createSignal<string | null>(null);
  const [mount,setMount]=createSignal<HTMLElement>(scopeDocument.body);
  // Opened from a pointer hover (hoverable) or from keyboard focus (click-through).
  const [hoverable, setHoverable] = createSignal(false);
  let target: HTMLElement | null = null;
  let bubble: HTMLDivElement | undefined;
  let nativeTitle: string | null = null;
  let hideTimer: ReturnType<typeof setTimeout> | undefined;
  let hoverTimer: ReturnType<typeof setTimeout> | undefined;
  let pendingHover: HTMLElement | null = null;
  let checkTimer: ReturnType<typeof setInterval> | undefined;
  let frame = 0;
  let pointerUntil = 0;
  let dismissed: HTMLElement | null = null;
  let dismissedTitle: string | null = null;
  // Where the pointer was pressed, until it moves. When the layout changes under
  // a pointer that has not moved (the reading pane opening beside the row just
  // clicked), Chromium re-targets hover and fires pointerover on whatever now
  // sits there. That is not the user pointing at it, so it opens no help, which
  // would otherwise cover the controls next to it and take their clicks.
  let pressedAt: { x: number; y: number } | null = null;
  // Where the pointer last was. A key press can change the layout under it as a
  // press can (Ctrl+Shift+Arrow moving a tab moves its close button under a still
  // pointer), so a key press starts the same "until it moves" window (t93).
  let lastPointer: { x: number; y: number } | null = null;
  const stillSincePress = (event: PointerEvent) => pressedAt !== null && Math.abs(event.clientX - pressedAt.x) < 2 && Math.abs(event.clientY - pressedAt.y) < 2;

  const clearHide = () => { clearTimeout(hideTimer); };
  const cancelHover = () => { clearTimeout(hoverTimer); pendingHover = null; };
  const scheduleHide = () => { clearHide(); hideTimer = setTimeout(() => hide(), 100); };
  const restoreDismissed = () => {
    if (dismissed && dismissedTitle !== null && !dismissed.hasAttribute('title')) dismissed.setAttribute('title', dismissedTitle);
    dismissed = null; dismissedTitle = null;
  };
  const hide = (keepNativeSuppressed = false) => {
    cancelHover(); clearHide(); clearInterval(checkTimer);
    scopeWindow.cancelAnimationFrame(frame);
    if (target) {
      const described = (target.getAttribute('aria-describedby') ?? '').split(/\s+/).filter((part) => part && part !== id);
      if (described.length) target.setAttribute('aria-describedby', described.join(' '));
      else target.removeAttribute('aria-describedby');
      if (keepNativeSuppressed) { dismissed = target; dismissedTitle = nativeTitle; }
      else if (nativeTitle !== null && !target.hasAttribute('title')) target.setAttribute('title', nativeTitle);
    }
    target = null; nativeTitle = null; setText(null);
  };
  const position = () => {
    if (!target?.isConnected) { hide(); return; }
    if (!bubble) return;
    const anchor = target.getBoundingClientRect();
    const bounds = bubble.getBoundingClientRect();
    const viewport = scopeWindow.visualViewport;
    const left = viewport?.offsetLeft ?? 0;
    const top = viewport?.offsetTop ?? 0;
    const width = viewport?.width ?? scopeWindow.innerWidth;
    const height = viewport?.height ?? scopeWindow.innerHeight;
    if (anchor.bottom < top || anchor.top > top + height || anchor.right < left || anchor.left > left + width) { hide(); return; }
    const x = Math.max(left + 8, Math.min(anchor.left + (anchor.width - bounds.width) / 2, left + width - bounds.width - 8));
    const preferred = anchor.top - bounds.height - 8;
    const below = anchor.bottom + 8;
    // `data-tooltip-placement="below"` on the control or an ancestor: a row
    // sitting right under other controls (the remote-images bar under the reader
    // actions) opens its descriptions downwards, so a hoverable bubble never
    // covers the controls above it and takes their clicks.
    const wantsBelow = target.closest('[data-tooltip-placement="below"]') !== null && below + bounds.height <= top + height - 8;
    const y = Math.max(top + 8, Math.min(wantsBelow ? below : preferred >= top + 8 ? preferred : below, top + height - bounds.height - 8));
    bubble.style.left = `${interfacePixels(Math.round(x),bubble.ownerDocument)}px`; bubble.style.top = `${interfacePixels(Math.round(y),bubble.ownerDocument)}px`;
  };
  const schedulePosition = () => { scopeWindow.cancelAnimationFrame(frame); frame = scopeWindow.requestAnimationFrame(position); };
  const find = (event: Event) => isElement(event.target) ? event.target.closest<HTMLElement>(controls) : null;
  const show = (element: HTMLElement | null, byPointer = false) => {
    if (!element || Date.now() < pointerUntil) return;
    if (element === dismissed) return;
    restoreDismissed();
    if (target === element) { clearHide(); if (byPointer) setHoverable(true); return; }
    hide();
    const description = tooltipDescription(element);
    if (!description) return;
    setMount(floatingMount(element));
    target = element; nativeTitle = element.getAttribute('title'); setHoverable(byPointer);
    element.removeAttribute('title');
    {
      if (!element.isConnected || target !== element) { hide(); return; }
      const existing = element.getAttribute('aria-describedby');
      if (!element.hasAttribute('data-tooltip-hover-delay') || !element.hasAttribute('aria-description')) {
        element.setAttribute('aria-describedby', [existing, id].filter(Boolean).join(' '));
      }
      setText(description);
      queueMicrotask(position);
      checkTimer = setInterval(() => { if (!element.isConnected) hide(); }, 200);
    }
  };
  onMount(() => {
    // Adopt titles before hover, including non-control badges and disabled
    // controls. Keeping native title attributes causes duplicate browser hints.
    const adopt = (element: HTMLElement) => {
      const title = element.getAttribute('title');
      if (title === null || element.closest(excluded)) return;
      // Preserve the accessible name of title-only icon controls.
      if (title && !element.hasAttribute('aria-label') && !element.hasAttribute('aria-labelledby') && element.matches('button,a[href],[role="button"]') && !element.textContent?.trim()) element.setAttribute('aria-label', title);
      element.setAttribute('data-tooltip-title', title);
      element.removeAttribute('title');
    };
    const scan = (root: ParentNode) => {
      for (const element of root.querySelectorAll<HTMLElement>('[title]')) adopt(element);
    };
    scan(scopeDocument);
    const observer = new MutationObserver(records => {
      const roots = new Set<HTMLElement>();
      for (const record of records) {
        if (record.type === 'attributes') {
          // Removing a native title during adoption also queues a mutation.
          // Neither that removal nor an aria-label change warrants a subtree scan.
          const element = record.target;
          if (!isElement(element) || !element.isConnected || element.ownerDocument !== scopeDocument) continue;
          if (record.attributeName === 'title') adopt(element);
          else if (record.attributeName === 'data-tooltip' && record.oldValue === 'off') roots.add(element);
        } else {
          for (const node of record.addedNodes) {
            if (isElement(node) && node.isConnected && node.ownerDocument === scopeDocument) roots.add(node);
          }
        }
      }
      // A folder list may arrive as thousands of separate sibling insertions.
      // Combine complete batches, without revisiting old rows on a single insert.
      if (roots.size > 1) {
        const counts = new Map<HTMLElement, number>();
        for (const root of roots) {
          const parent = root.parentElement;
          if (parent) counts.set(parent, (counts.get(parent) ?? 0) + 1);
        }
        for (const [parent, count] of counts) if (count > 1 && count === parent.childElementCount) roots.add(parent);
      }
      for (const root of roots) {
        let parent = root.parentElement;
        while (parent && !roots.has(parent)) parent = parent.parentElement;
        if (parent) continue;
        adopt(root);
        if (root.firstElementChild) scan(root);
      }
      if (target) {
        if (!target.isConnected) hide();
        else { const description = tooltipDescription(target); if (description) { setText(description); schedulePosition(); } else hide(); }
      }
    });
    observer.observe(scopeDocument.body, {subtree:true,childList:true,attributes:true,attributeOldValue:true,attributeFilter:['title','data-tooltip','aria-label']});
    const over = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') lastPointer = { x: event.clientX, y: event.clientY };
      if (event.pointerType === 'touch' || stillSincePress(event)) return;
      pressedAt = null;
      const element = find(event);
      if (element !== dismissed) pointerUntil = 0;
      if (element && element !== target && element !== dismissed && element.hasAttribute('data-tooltip-hover-delay')) {
        if (element === pendingHover) return;
        hide();
        pendingHover = element;
        hoverTimer = setTimeout(() => {
          pendingHover = null;
          if (element.isConnected) show(element, true);
        }, Number(element.dataset.tooltipHoverDelay));
        return;
      }
      cancelHover();
      show(element, true);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      lastPointer = { x: event.clientX, y: event.clientY };
      if (pressedAt && !stillSincePress(event)) pressedAt = null;
      // Keyboard-opened bubbles stay click-through, so detect their bounds
      // here too rather than relying on pointerenter on the bubble itself.
      const bounds = bubble?.isConnected ? bubble.getBoundingClientRect() : null;
      if (bounds && bounds.width > 0 && bounds.height > 0
        && event.clientX >= bounds.left && event.clientX <= bounds.right
        && event.clientY >= bounds.top && event.clientY <= bounds.bottom) hide(true);
    };
    const out = (event: PointerEvent) => {
      if (pendingHover && isNode(event.target) && pendingHover.contains(event.target)
        && !(isNode(event.relatedTarget) && pendingHover.contains(event.relatedTarget))) cancelHover();
      if (!(isNode(event.target)) || !(target?.contains(event.target) || bubble?.contains(event.target) || dismissed?.contains(event.target))) return;
      if (dismissed && !(isNode(event.relatedTarget) && dismissed.contains(event.relatedTarget))) restoreDismissed();
      if (isNode(event.relatedTarget) && (target?.contains(event.relatedTarget) || bubble?.contains(event.relatedTarget))) return;
      if (target !== scopeDocument.activeElement || target?.hasAttribute('data-tooltip-hover-delay')) scheduleHide();
    };
    const focus = (event: FocusEvent) => {
      const element = find(event);
      // Delayed hover hints may also supply a permanent accessible description.
      if (!element?.hasAttribute('data-tooltip-hover-delay')) show(element);
    };
    const blur = () => { restoreDismissed(); hide(); };
    const ownerClosed=(event:Event)=>{if(event.type==='beforetoggle'&&(event as ToggleEvent).newState!=='closed')return;const node=event.target as Node|null;if(target&&node?.nodeType&&node.contains(target))hide();};
    scopeDocument.addEventListener('close',ownerClosed,true);scopeDocument.addEventListener('beforetoggle',ownerClosed,true);
    onCleanup(()=>{scopeDocument.removeEventListener('close',ownerClosed,true);scopeDocument.removeEventListener('beforetoggle',ownerClosed,true);});
    const key = (event: KeyboardEvent) => { pointerUntil = 0; pressedAt = lastPointer; if (event.key === 'Escape') hide(true); };
    // Pointer activation can focus a button after pointerdown. Do not reopen
    // its tooltip over the new page/tab as a side effect of that focus.
    const down = (event: PointerEvent) => { pointerUntil = Date.now() + 1000; pressedAt = event.pointerType === 'touch' ? null : { x: event.clientX, y: event.clientY }; lastPointer = pressedAt; hide(true); };
    scopeDocument.addEventListener('pointerover', over, true); scopeDocument.addEventListener('pointerout', out, true);
    scopeDocument.addEventListener('pointermove', move, true);
    scopeDocument.addEventListener('focusin', focus); scopeDocument.addEventListener('focusout', blur);
    scopeDocument.addEventListener('keydown', key); scopeDocument.addEventListener('pointerdown', down, true);
    scopeDocument.addEventListener('scroll', schedulePosition, true); scopeWindow.addEventListener('resize', schedulePosition);
    scopeWindow.visualViewport?.addEventListener('resize', schedulePosition);
    scopeWindow.visualViewport?.addEventListener('scroll', schedulePosition);
    onCleanup(() => {
      observer.disconnect();
      restoreDismissed(); hide();
      for (const element of scopeDocument.querySelectorAll<HTMLElement>('[data-tooltip-title]')) { if (!element.hasAttribute('title')) element.setAttribute('title', element.getAttribute('data-tooltip-title') ?? ''); element.removeAttribute('data-tooltip-title'); }
      scopeDocument.removeEventListener('pointerover', over, true); scopeDocument.removeEventListener('pointerout', out, true);
      scopeDocument.removeEventListener('pointermove', move, true);
      scopeDocument.removeEventListener('focusin', focus); scopeDocument.removeEventListener('focusout', blur);
      scopeDocument.removeEventListener('keydown', key); scopeDocument.removeEventListener('pointerdown', down, true);
      scopeDocument.removeEventListener('scroll', schedulePosition, true); scopeWindow.removeEventListener('resize', schedulePosition);
      scopeWindow.visualViewport?.removeEventListener('resize', schedulePosition);
      scopeWindow.visualViewport?.removeEventListener('scroll', schedulePosition);
    });
  });
  return <Portal mount={mount()}><Show when={text()}>{(description) => <div ref={element=>{bubble=element;useFloatingLayer(element);}} id={id} role="tooltip" class={css.tooltip} classList={{ [css.passive]: !hoverable() }} onPointerEnter={()=>hide(true)} onPointerLeave={scheduleHide}>{description()}</div>}</Show></Portal>;
}
