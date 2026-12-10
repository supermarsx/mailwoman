import { createEffect, createSignal, onCleanup, untrack, useContext, type JSX } from 'solid-js';
import { t } from '../../i18n/index.ts';
import { AppContext } from '../../state/context.ts';
import { BLOCKED_IMAGE_STYLE, blockedImageKind } from '../../viewers/imagePlaceholders.ts';
import { fontCss, type LayoutFont } from './fontPreferences.ts';
import { HTML_MESSAGE_FONT, stripEditorMarkers } from './htmlMessage.ts';
import { nativeHtmlBody } from './htmlSource.ts';
import { ensureBundledFontPreview } from './nativeFontPreview.ts';
import { writingBackground } from './writingBackground.ts';
import type { EditorScroll } from './draftPresentation.ts';
import * as css from './nativeHtmlEditor.css.ts';

const DOCUMENT_MARKER = 'data-mw-source-preview-document';
const PREVIEW_DOCUMENT = `<!doctype html><html ${DOCUMENT_MARKER}><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; style-src 'none'; img-src data:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'"></head><body></body></html>`;
const RASTER_DATA = /^data:image\/(png|jpe?g|gif|webp);base64,[a-z0-9+/]+=*$/i;
const INERT_ATTRIBUTES = new Set(['src', 'srcset', 'href', 'xlink:href', 'background', 'poster', 'data', 'action', 'formaction', 'ping', 'target', 'download', 'srcdoc', 'tabindex', 'autofocus', 'contenteditable', 'draggable', 'usemap']);
const PREVIEW_CSS = `html,body{margin:0;min-height:100%}body{box-sizing:border-box;padding:.6rem .7rem;font:${HTML_MESSAGE_FONT}}img{max-width:100%;height:auto}a[data-mw-preview-link]{text-decoration:underline;cursor:inherit}`;

interface HtmlSourcePreviewProps {
  /** Latest successful normalizeHtmlSource output from HtmlSourceEditor. */
  html: string;
  owned: () => ReadonlySet<string>;
  embedded?: boolean | undefined;
  preview?: ((cid: string) => Promise<string | null>) | undefined;
  defaultFont?: (() => LayoutFont | undefined) | undefined;
  scrollPosition?: (() => EditorScroll | undefined) | undefined;
  onScrollPosition?: ((scroll: EditorScroll) => void) | undefined;
  ready?: (() => boolean) | undefined;
}

/** CSS has already passed the mail allowlist. Preview URLs are always installed
 * through the raster-only image path, so CSS URLs keep no resource access. */
function previewCss(value: string): string {
  return value.replace(/url\([^)]*\)/gi, 'none');
}

export function HtmlSourcePreview(props: HtmlSourcePreviewProps): JSX.Element {
  let frame!: HTMLIFrameElement;
  const [document, setDocument] = createSignal<Document>();
  const [previewRoot, setPreviewRoot] = createSignal<HTMLElement>();
  const app = useContext(AppContext);
  const surface = () => writingBackground(app?.appearancePrefs().composeBackground);

  createEffect(() => {
    const doc = document(), value = props.html, owned = props.owned(), embedded = props.embedded === true, imagePreview = props.preview;
    if (!doc || (props.ready && !props.ready())) return;
    let active = true;
    onCleanup(() => { active = false; });
    const current = () => active && frame.contentDocument === doc;
    const content = nativeHtmlBody(stripEditorMarkers(value));
    const styles = Array.from(content.querySelectorAll('style'), element => previewCss(element.textContent ?? ''));
    content.querySelectorAll('style,script,iframe,object,embed,applet,link,meta,base,svg,math,video,audio,source,track,input,button,select,textarea,datalist').forEach(element => element.remove());
    const source = Array.from(content.querySelectorAll<HTMLElement>('*'));
    const inline = source.map(element => {
      const style = previewCss(element.getAttribute('style') ?? '');
      const src = element.tagName === 'IMG' ? element.getAttribute('src') ?? '' : '';
      if (element.tagName === 'A') element.toggleAttribute('data-mw-preview-link', element.hasAttribute('href'));
      for (const attr of Array.from(element.attributes)) {
        if (attr.name.startsWith('on') || attr.name === 'style' || INERT_ATTRIBUTES.has(attr.name)) element.removeAttribute(attr.name);
      }
      return { style, src };
    });
    const root = doc.createElement('main');
    root.setAttribute('dir', 'auto');
    root.append(...Array.from(content.childNodes, node => doc.importNode(node, true)));
    const requests = new Map<string, Promise<string | null>>();
    for (const [index, element] of Array.from(root.querySelectorAll<HTMLElement>('*')).entries()) {
      const { style, src } = inline[index]!;
      if (style) element.style.cssText = style;
      if (element.tagName !== 'IMG') continue;
      if (embedded && RASTER_DATA.test(src)) {
        element.setAttribute('src', src);
        continue;
      }
      element.setAttribute('data-mw-ph', blockedImageKind(element as HTMLImageElement).kind);
      const cid = /^cid:/i.test(src) ? src.slice(4) : '';
      if (!cid || !owned.has(cid) || !imagePreview) continue;
      let request = requests.get(cid);
      if (!request) {
        request = Promise.resolve().then(() => current() ? imagePreview(cid) : null);
        requests.set(cid, request);
      }
      void request.then(data => {
        if (!data || !RASTER_DATA.test(data) || !current() || !root.contains(element) || !props.owned().has(cid)) return;
        element.removeAttribute('data-mw-ph');
        element.setAttribute('src', data);
      }, () => {});
    }

    const view = doc.defaultView as (Window & { CSSStyleSheet: typeof CSSStyleSheet }) | null;
    if (view?.CSSStyleSheet?.prototype.replaceSync && 'adoptedStyleSheets' in doc) {
      try {
        doc.adoptedStyleSheets = [];
        const sheet = new view.CSSStyleSheet();
        sheet.replaceSync([PREVIEW_CSS, BLOCKED_IMAGE_STYLE, ...styles].join('\n'));
        doc.adoptedStyleSheets = [sheet];
      } catch { /* The imported text and inline formatting remain readable. */ }
    }
    const scroll = doc.scrollingElement;
    const saved = untrack(previewRoot)?.ownerDocument === doc && scroll
      ? {top: scroll.scrollTop, left: scroll.scrollLeft}
      : props.scrollPosition?.();
    doc.body.replaceChildren(root);
    if (scroll && saved) {
      scroll.scrollTop = saved.top;
      scroll.scrollLeft = saved.left;
    }
    setPreviewRoot(root);
  });

  createEffect(() => {
    const doc = document();
    if (!doc || !props.onScrollPosition) return;
    const capture = () => {
      const scroll = doc.scrollingElement;
      if (scroll) props.onScrollPosition?.({top: scroll.scrollTop, left: scroll.scrollLeft});
    };
    doc.addEventListener('scroll', capture, {passive: true});
    onCleanup(() => doc.removeEventListener('scroll', capture));
  });

  createEffect(() => {
    const root = previewRoot(), font = props.defaultFont?.();
    surface();
    app?.theme();
    if (!root) return;
    const view = frame.ownerDocument.defaultView;
    const palette = view?.getComputedStyle(frame);
    root.ownerDocument.body.style.color = palette?.color ?? '';
    root.ownerDocument.body.style.backgroundColor = palette?.backgroundColor ?? '';
    root.style.cssText = Object.entries(fontCss(font ?? {})).map(([name, value]) => `${name}:${value}`).join(';');
    void ensureBundledFontPreview(root);
  });

  return <iframe ref={frame} class={css.frame} data-surface={surface()} title={t('mail-compose-html-preview-pane')}
    sandbox="allow-same-origin" referrerPolicy="no-referrer" srcdoc={PREVIEW_DOCUMENT}
    onLoad={() => {
      const doc = frame.contentDocument;
      if (doc?.documentElement.hasAttribute(DOCUMENT_MARKER)) setDocument(doc);
    }} />;
}
