import { PARSED_STYLE_ATTRIBUTE, renameStyleAttributes } from './htmlStyleAttributes.ts';
export { PARSED_STYLE_ATTRIBUTE, renameStyleAttributes } from './htmlStyleAttributes.ts';
import {styledBlock,emailContainer,colorMark,composeTableNodes,boundTableHtml,tightenCells,readListStyle,listDOM,listItemDOM,listAttrs} from './richFormatting.ts';
import {validPointValue} from './formatModel.ts';
import {effectStyle,effectTag,readEffect,type EffectKind} from './effects.ts';
import {materializeLists,dematerializeLists,CHECKED_ATTRIBUTE} from './listMarkers.ts';
import {COMPOSER_FONTS,normalizeComposerFont} from './fontCatalog.ts';
import { imageLookAttrs, imageStyleText, readImageLook, cleanImageLook } from './imageAttrs.ts';
import { parseShapeAttr, shapeAttrValue } from './insert/shapes.ts';
import { cleanEmbeddedImageFilename, EMBEDDED_IMAGE, EMBEDDED_IMAGE_FILENAME } from './inlineImages.ts';
// Rich-text (ProseMirror) schema + serialization for the composer (W1).
//
// This module is DOM-serializer-based (ProseMirror `DOMSerializer`/`DOMParser`),
// so it runs in the browser and in the jsdom test environment — it is the pure,
// view-independent half of the editor and is unit-tested directly. The stateful
// `EditorView` lives in `RichTextEditor.tsx`.
//
// The schema is deliberately email-safe and small: paragraphs, headings,
// blockquote, code blocks, horizontal rules, ordered/bulleted lists, hard
// breaks, inline images of this draft, and the inline marks bold / italic /
// code / underline / strikethrough / link (http, https and mailto targets
// only), bounded tables, and explicit paragraph/color formatting. Attributes
// are constrained to owned CID images, safe links, finite paragraph styles,
// colors and allowlisted font family/point size.
// `htmlFromDoc(docFromHtml(x))` reduces any HTML
// to that subset: a `javascript:` link keeps its text and loses the link, and
// Unsupported style properties and all event handlers do not survive. The composer relies on this for
// HTML it did not author (an identity's stored signature).
//
// Images (t29-e12): the `image` node has no parse rule of its own. Only a parse
// given the set of Content-IDs this draft uploaded (`docFromHtml(html, owned)`)
// keeps an `<img src="cid:<id>">` whose id is in that set. Every other `<img>` —
// a remote URL, `data:`, a `cid:` the draft does not own, or any image at all
// when no set is given — is dropped at parse. Quoted originals are parsed under
// `quoteSchema`, which has no image node at all.
//
// Embedded images (t49): a signature has no upload of its own, so its images
// live in its HTML as `data:` URLs of a raster type (`EMBEDDED_IMAGE`). Only a
// parse asked for them (`docFromHtml(html, owned, true)`, the signature editor)
// keeps one; the composer turns each into an uploaded `cid:` image of its draft
// before the signature enters the body (`inlineImages.ts`).

import {
  Schema,
  DOMParser,
  DOMSerializer,
  type MarkSpec,
  type NodeSpec,
  type Node as PMNode,
  type TagParseRule,
} from 'prosemirror-model';
import { schema as basicSchema } from 'prosemirror-schema-basic';
import { addListNodes } from 'prosemirror-schema-list';

// paragraph + heading + blockquote + code_block + horizontal_rule + lists: the
// basic nodes without the basic `image`, whose parse rule would let parsed HTML
// carry a remote `<img src>` into the outgoing body.
const basicNodes=basicSchema.spec.nodes.remove('image').update('paragraph',styledBlock(basicSchema.spec.nodes.get('paragraph')!)).update('heading',styledBlock(basicSchema.spec.nodes.get('heading')!,true));
// Lists carry their type (bullet shape, numbering style, checklist) and an item its checkbox; see listMarkers.ts.
const listNodes = addListNodes(basicNodes, 'paragraph block*', 'block');
const listNode = (name: string): NodeSpec => listNodes.get(name)!;
const orderedStart = (dom: HTMLElement): number => (dom.hasAttribute('start') ? Number(dom.getAttribute('start')) || 1 : 1);
const nodes = listNodes
  .update('bullet_list', { ...listNode('bullet_list'), attrs: { ...listAttrs }, parseDOM: [{ tag: 'ul', getAttrs: (dom: HTMLElement) => ({ listStyle: readListStyle(dom, false) }) }], toDOM: (node) => listDOM(node, 'ul') })
  .update('ordered_list', { ...listNode('ordered_list'), attrs: { ...listNode('ordered_list').attrs, ...listAttrs }, parseDOM: [{ tag: 'ol', getAttrs: (dom: HTMLElement) => ({ order: orderedStart(dom), tight: dom.hasAttribute('data-tight'), listStyle: readListStyle(dom, true) }) }], toDOM: (node) => listDOM(node, 'ol') })
  .update('list_item', { ...listNode('list_item'), attrs: { checked: { default: null } }, parseDOM: [{ tag: 'li', getAttrs: (dom: HTMLElement) => ({ checked: dom.getAttribute(CHECKED_ATTRIBUTE) === 'true' ? true : dom.getAttribute(CHECKED_ATTRIBUTE) === 'false' ? false : null }) }], toDOM: (node) => listItemDOM(node) })
  .append(composeTableNodes).append({email_container:emailContainer});

/** An image this draft uploaded, referenced by its Content-ID. Serialises as
 *  `<img src="cid:<id>">`; the editor shows a local preview instead (a node view
 *  in `RichTextEditor.tsx`). No `parseDOM`: see `docFromElement`. */
const image: NodeSpec = {
  inline: true,
  group: 'inline',
  draggable: true,
  attrs: { cid: { default: '' }, alt: { default: '' }, src: { default: null }, shape: { default: null }, filename: { default: '' }, ...imageLookAttrs },
  toDOM(node) {
    const embedded = node.attrs['src'] as string | null;
    const look = cleanImageLook(node.attrs);
    const style = imageStyleText(look);
    return ['img', {
      src: embedded ?? `cid:${node.attrs['cid'] as string}`,
      alt: node.attrs['alt'] as string,
      ...(embedded !== null && node.attrs['filename'] ? { [EMBEDDED_IMAGE_FILENAME]: node.attrs['filename'] as string } : {}),
      ...(typeof node.attrs['shape'] === 'string' ? { 'data-mw-shape': node.attrs['shape'] as string } : {}),
      ...(look.title !== '' ? { title: look.title } : {}),
      ...(look.width !== null ? { width: String(look.width) } : {}),
      ...(look.height !== null ? { height: String(look.height) } : {}),
      ...(style !== '' ? { style } : {}),
    }];
  },
};

/** Link targets a parsed `<a href>` may keep. Anything else (`javascript:`,
 *  `data:`, a relative path) is not a link the recipient can use. */
const LINK_HREF = /^(https?:|mailto:|tel:)/i;

// The basic link mark, except that parsing refuses an href outside LINK_HREF:
// `false` means "this rule does not match", so the text stays and the mark is
// not applied.
const link: MarkSpec = {
  ...basicSchema.spec.marks.get('link'),
  attrs: { href: {}, title: { default: null }, newTab: { default: false } },
  toDOM(mark) {
    const href = mark.attrs['href'] as string;
    const title = mark.attrs['title'] as string | null;
    const newTab = mark.attrs['newTab'] === true && /^https?:/i.test(href);
    return ['a', { href, ...(title ? { title } : {}), ...(newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {}) }, 0];
  },
  parseDOM: [
    {
      tag: 'a[href]',
      getAttrs(dom: HTMLElement) {
        const href = (dom.getAttribute('href') ?? '').trim();
        return LINK_HREF.test(href) ? { href, title: dom.getAttribute('title'), newTab: dom.getAttribute('target') === '_blank' } : false;
      },
    },
  ],
};

export const COMPOSE_FONTS=COMPOSER_FONTS.map(font=>font.label);
export const COMPOSE_FONT_SIZES=[8,9,10,11,12,14,16,18,20,24,28,32,36,48,72] as const;
function textStyle(property:'font-family'|'font-size'):MarkSpec {
 const valid=(value:unknown):string|false=>{
  if(typeof value!=='string')return false;
  const clean=value.replace(/^["']|["']$/g,'').trim();
  return property==='font-family' ? normalizeComposerFont(value)??normalizeComposerFont(clean)??false : validPointValue(clean)?clean:false;
 };
 return {attrs:{value:{}},parseDOM:[{style:property,getAttrs:value=>{const checked=valid(value);return checked?{value:checked}:false;}}],toDOM:mark=>{
  const span=document.createElement('span'),value=valid(mark.attrs['value']);
  if(value)span.style.setProperty(property,value);
  return {dom:span,contentDOM:span};
 }};
}

// Font effects: one mark per effect (the kinds coexist), written as a styled span or a sup/sub tag.
const effect: MarkSpec = {
  attrs: { kind: { default: 'shadow' }, value: { default: '' } },
  excludes: '',
  parseDOM: [
    { tag: 'sup', getAttrs: () => ({ kind: 'superscript', value: '' }) },
    { tag: 'sub', getAttrs: () => ({ kind: 'subscript', value: '' }) },
    { tag: 'span[style]', getAttrs: (dom: HTMLElement) => readEffect(dom) ?? false },
  ],
  toDOM(mark) {
    const kind = mark.attrs['kind'] as EffectKind;
    const tag = effectTag(kind);
    if (tag) return [tag, 0];
    const span = document.createElement('span');
    for (const [property, value] of effectStyle(kind, mark.attrs['value'] as string)) span.style.setProperty(property, value);
    return { dom: span, contentDOM: span };
  },
};

const marks = basicSchema.spec.marks.update('link', link).append({
    effect,
    textColor:colorMark('color'),
    highlight:colorMark('background-color'),
    fontFamily:textStyle('font-family'),
    fontSize:textStyle('font-size'),
    underline: {
      parseDOM: [{ tag: 'u' }, { style: 'text-decoration=underline' }],
      toDOM(): ['u', 0] {
        return ['u', 0];
      },
    },
    strikethrough: {
      parseDOM: [{ tag: 's' }, { tag: 'del' }, { style: 'text-decoration=line-through' }],
      toDOM(): ['s', 0] {
        return ['s', 0];
      },
    },
  });

/** The composer's rich-text schema (basic block/inline set + underline + strike
 *  + the draft's own inline images). */
export const richSchema = new Schema({ nodes: nodes.append({ image }), marks });

/** The schema a quoted original is reduced to: the composer's, without images. */
export const quoteSchema = new Schema({ nodes, marks });

/** A Content-ID the composer generates and the engine accepts (atext, `.`, `@`). */
const readShape = (dom: HTMLElement): string | null => {
  const spec = parseShapeAttr(dom.getAttribute('data-mw-shape'));
  return spec ? shapeAttrValue(spec) : null;
};

const CID = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~.@-]{1,255}$/;

/** The parse rule that keeps an `<img src="cid:<id>">` naming an id in `owned`. */
function ownedImageRule(owned: ReadonlySet<string>): TagParseRule {
  return {
    tag: 'img[src]',
    node: 'image',
    getAttrs(dom: HTMLElement) {
      const m = /^cid:(.+)$/i.exec((dom.getAttribute('src') ?? '').trim());
      const cid = m?.[1];
      if (cid === undefined || !CID.test(cid) || !owned.has(cid)) return false;
      return { cid, alt: dom.getAttribute('alt') ?? '', shape: readShape(dom), ...readImageLook(dom) };
    },
  };
}

/** A `data:` URL of a raster image type, base64-encoded: the one embedded image
 *  form a signature keeps. SVG is not raster and can carry script. Mirrors
 *  `mw_sanitize::sanitize_signature_html`. */
/** The parse rule that keeps an `<img src="data:image/...;base64,...">`. */
const embeddedImageRule: TagParseRule = {
  tag: 'img[src]',
  node: 'image',
  getAttrs(dom: HTMLElement) {
    const src = (dom.getAttribute('src') ?? '').trim();
    if (!EMBEDDED_IMAGE.test(src)) return false;
    return { src, alt: dom.getAttribute('alt') ?? '', filename: cleanEmbeddedImageFilename(dom.getAttribute(EMBEDDED_IMAGE_FILENAME) ?? ''), ...readImageLook(dom) };
  },
};

/** True only where a real DOM (browser or jsdom) is available for (de)serialization. */
function hasDom(): boolean {
  return typeof document !== 'undefined';
}

/** Serialize a ProseMirror document to an HTML string for the send payload. */
export function htmlFromDoc(doc: PMNode): string {
  if (!hasDom()) return '';
  // Serialise into a document of its own: an <img src="cid:..."> built in the page's
  // document would be fetched (and refused by img-src, t49) just to be read back as text.
  const inert = document.implementation.createHTMLDocument('');
  const serializer = DOMSerializer.fromSchema(doc.type.schema);
  const fragment = serializer.serializeFragment(doc.content, { document: inert });
  const container = inert.createElement('div');
  container.appendChild(fragment);
  tightenCells(container);
  materializeLists(container);
  for (const item of Array.from(container.querySelectorAll(`[${CHECKED_ATTRIBUTE}]`))) item.removeAttribute(CHECKED_ATTRIBUTE);
  // A blank paragraph needs a break to keep its height in the recipient's client.
  for (const p of Array.from(container.querySelectorAll('p'))) if (p.childNodes.length === 0) p.appendChild(inert.createElement('br'));
  return container.innerHTML;
}

/**
 * Parse `html` into the body of a document of its own. That document has no
 * browsing context, so nothing in it runs or loads: assigning the same markup
 * to `innerHTML` of an element of the page would start fetching every
 * `<img src>` in it, attached or not.
 */
export function inertBody(html: string): HTMLElement {
  // The parser never sees a `style` attribute: Chromium reports every one it
  // parses as a refused inline style (t67: ~65 console reports per composer
  // and signature run), even in a DOMParser document. The declarations go in
  // through the CSSOM instead, which the CSP allows.
  const body = new window.DOMParser().parseFromString(renameStyleAttributes(html), 'text/html').body;
  hydrateInlineStyles(body);
  return body;
}

/** The `prop: value` declarations of a `style` attribute, split on `;` outside quotes and brackets. */
export function styleDeclarations(text: string): [string, string, string][] {
  const out: [string, string, string][] = [];
  let current = '';
  let quote = '';
  let depth = 0;
  const flush = (): void => {
    const colon = current.indexOf(':');
    if (colon > 0) {
      const name = current.slice(0, colon).trim().toLowerCase();
      let value = current.slice(colon + 1).trim();
      const important = /!\s*important$/i.test(value);
      if (important) value = value.replace(/!\s*important$/i, '').trim();
      if (/^-?[a-z][a-z0-9-]*$/.test(name) && value !== '') out.push([name, value, important ? 'important' : '']);
    }
    current = '';
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quote !== '') {
      current += ch;
      if (ch === '\\' && i + 1 < text.length) current += text[++i]!;
      else if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
    } else if (ch === '(') {
      depth++;
      current += ch;
    } else if (ch === ')') {
      depth = Math.max(0, depth - 1);
      current += ch;
    } else if (ch === ';' && depth === 0) {
      flush();
    } else {
      current += ch;
    }
  }
  flush();
  return out;
}

/**
 * Under the production CSP (`style-src 'self'`, t49), Chromium does not apply a
 * `style` attribute that arrives in parsed markup, so `element.style` is empty
 * and every style parse rule (font, size, colour, paragraph format) would drop
 * its formatting on load. Setting the same declarations through the CSSOM is
 * allowed, so the attribute's text is applied that way before the parse. The
 * schema's rules still decide what is kept.
 */
export function hydrateInlineStyles(root: HTMLElement): void {
  for (const element of Array.from(root.querySelectorAll<HTMLElement>(`[${PARSED_STYLE_ATTRIBUTE}]`))) {
    const text = element.getAttribute(PARSED_STYLE_ATTRIBUTE) ?? '';
    element.removeAttribute(PARSED_STYLE_ATTRIBUTE);
    for (const [name, value, priority] of styleDeclarations(text)) element.style.setProperty(name, value, priority);
  }
  for (const element of Array.from(root.querySelectorAll<HTMLElement>('[style]'))) {
    if (element.style.length > 0) continue;
    for (const [name, value, priority] of styleDeclarations(element.getAttribute('style') ?? '')) {
      element.style.setProperty(name, value, priority);
    }
  }
}

/** Parse an element's content into a ProseMirror document under the composer
 *  schema. `owned` is the set of Content-IDs this draft uploaded; an image is
 *  kept only when its `cid:` names one of them. `embedded` also keeps raster
 *  `data:` images (`EMBEDDED_IMAGE`; the signature editor only). */
export function docFromElement(root: HTMLElement, owned?: ReadonlySet<string>, embedded = false): PMNode {
  hydrateInlineStyles(root);
  dematerializeLists(root);
  boundTableHtml(root);
  // `<p><br></p>` is how mail clients spell a blank line; in the editor it is an empty paragraph.
  for (const p of Array.from(root.querySelectorAll('p'))) if (p.childNodes.length === 1 && p.firstChild?.nodeName === 'BR') p.firstChild.remove();
  // This schema has no image placeholder: a source-less image (a quoted
  // original's picture the reply did not include) keeps its alt text only.
  for (const img of Array.from(root.querySelectorAll('img'))) {
    if ((img.getAttribute('src') ?? '').trim() !== '' || (img.getAttribute('srcset') ?? '').trim() !== '') continue;
    const alt = (img.getAttribute('alt') ?? '').trim();
    if (alt !== '') img.replaceWith(alt); else img.remove();
  }
  const extra: TagParseRule[] = [];
  if (owned !== undefined && owned.size > 0) extra.push(ownedImageRule(owned));
  if (embedded) extra.push(embeddedImageRule);
  if (extra.length === 0) return DOMParser.fromSchema(richSchema).parse(root);
  return new DOMParser(richSchema, [...extra, ...DOMParser.fromSchema(richSchema).rules]).parse(root);
}

/** Parse an HTML string into a ProseMirror document under the composer schema
 *  (`owned` and `embedded` as in `docFromElement`). */
export function docFromHtml(html: string, owned?: ReadonlySet<string>, embedded = false): PMNode {
  return docFromElement(inertBody(html), owned, embedded);
}

/** Parse a quoted original's content under `quoteSchema` (no images). */
export function quoteDocFromElement(root: HTMLElement): PMNode {
  hydrateInlineStyles(root);
  dematerializeLists(root);
  boundTableHtml(root);
  return DOMParser.fromSchema(quoteSchema).parse(root);
}

/** `text` with every line behind the plain-text quote marker (`>` alone on an
 *  empty line; a line already quoted gets one more `>`). */
export function quotePlainLines(text: string): string {
  return text.split('\n').map((line) => (line === '' ? '>' : line.startsWith('>') ? `>${line}` : `> ${line}`)).join('\n');
}

/** Plain-text projection of a document: blocks joined by blank lines, hard breaks
 *  as single newlines; a blockquote's lines behind `>` markers. This is what the
 *  crypto / DLP / dictation paths read. */
export function textFromDoc(doc: PMNode): string {
  const text = (node: PMNode): string => node.textBetween(0, node.content.size, '\n\n', (leaf) =>
    leaf.type.name === 'hard_break' ? '\n' : '',
  );
  const quotes = (node: PMNode): boolean => { let found = false; node.descendants((inner) => { if (inner.type.name === 'blockquote') found = true; return !found; }); return found; };
  if (!quotes(doc)) return text(doc);
  // A quote (a reply's quoted original) is written behind `>` markers, as the
  // plain-text form of a reply quotes it.
  const blocks = (parent: PMNode): string[] => {
    const out: string[] = [];
    parent.forEach((child) => {
      if (child.type.name !== 'blockquote') {
        if (!child.isTextblock && quotes(child)) out.push(...blocks(child));
        else if (child.isTextblock || child.textContent !== '' || child.childCount > 0) out.push(text(child));
        return;
      }
      const inner = blocks(child).join('\n\n').trim();
      out.push(inner === '' ? '>' : quotePlainLines(inner));
    });
    return out;
  };
  return blocks(doc).join('\n\n');
}

/** Build a document from plain text: newlines become hard breaks inside one
 *  paragraph. Paired with `textFromDoc` (hard breaks → `\n`) this makes the
 *  plain-text ⇄ rich toggle round-trip the exact text, blank lines included. */
export function docFromText(text: string): PMNode {
  const container = document.createElement('div');
  const p = document.createElement('p');
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    if (i > 0) p.appendChild(document.createElement('br'));
    p.appendChild(document.createTextNode(line));
  });
  container.appendChild(p);
  return DOMParser.fromSchema(richSchema).parse(container);
}

/** Rich HTML → plain text (via the document), for the rich → plain-text toggle. */
export function htmlToText(html: string): string {
  return textFromDoc(docFromHtml(html));
}
