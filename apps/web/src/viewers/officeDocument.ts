import { SaxesParser, type SaxesTagNS } from 'saxes';
import { OFFICE_MAX_BYTES, type OfficeFormat } from '../contracts/office.ts';
import { crc32 } from './zipStore.ts';

export type OfficeBlock = { kind: 'paragraph' | 'heading'; text: string } | { kind: 'table'; rows: string[][] };
export interface OfficeDocument { sections: { title: string; blocks: OfficeBlock[] }[] }

const MAX_ENTRIES = 2048;
const MAX_XML_PART = 2 * 1024 * 1024;
const MAX_XML_TOTAL = 8 * 1024 * 1024;
const MAX_TEXT = 512 * 1024;
const MAX_ITEMS = 30_000;
const MAX_ROWS = 2000;
const MAX_COLS = 256;
const MAX_SECTIONS = 128;

function invalid(): never { throw new Error('Invalid or unsupported Office document'); }
function limit(): never { throw new Error('Office preview limit exceeded'); }
const utf8 = new TextDecoder('utf-8', { fatal: true });
interface Entry { start: number; packed: number; size: number; method: number; crc: number }
function partName(name: string): boolean {
  return !!name && name.length <= 1024 && !/[\\:\p{Cc}?#]/u.test(name)
    && name.split('/').every(segment => segment !== '' && segment !== '.' && segment !== '..');
}

/** Only ordinary, single-disk ZIP archives. Locate and validate the full directory
 * before trusting an entry offset, size or name. Images and embedded objects are never inflated. */
function directory(bytes: Uint8Array): Map<string, Entry> {
  if (bytes.length > OFFICE_MAX_BYTES) limit();
  if (bytes.length < 22) invalid();
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u16 = (p: number) => view.getUint16(p, true);
  const u32 = (p: number) => view.getUint32(p, true);
  if (u32(0) !== 0x04034b50) invalid();
  let end = bytes.length - 22;
  const earliest = Math.max(0, end - 65_535);
  while (end >= earliest && (u32(end) !== 0x06054b50 || end + 22 + u16(end + 20) !== bytes.length)) end--;
  if (end < earliest || u16(end + 4) !== 0 || u16(end + 6) !== 0 || u16(end + 8) !== u16(end + 10)) invalid();
  const count = u16(end + 10);
  if (count > MAX_ENTRIES) limit();
  const center = u32(end + 16);
  if (center + u32(end + 12) !== end) invalid();
  const entries = new Map<string, Entry>();
  const names = new Set<string>();
  const ranges: [number, number][] = [];
  let pos = center;
  for (let i = 0; i < count; i++) {
    if (pos + 46 > end || u32(pos) !== 0x02014b50 || u16(pos + 34) !== 0) invalid();
    const flags = u16(pos + 8), method = u16(pos + 10);
    if ((flags & ~0x080e) !== 0 || (method !== 8 && method !== 0)) invalid();
    const crc = u32(pos + 16), packed = u32(pos + 20), size = u32(pos + 24);
    const length = u16(pos + 28), local = u32(pos + 42);
    const next = pos + 46 + length + u16(pos + 30) + u16(pos + 32);
    if (!length || length > 1024 || next > end || local + 30 > center || u32(local) !== 0x04034b50) invalid();
    const name = utf8.decode(bytes.subarray(pos + 46, pos + 46 + length));
    if (/%(?:2f|5c)/i.test(name)) invalid();
    const decoded = decodeURIComponent(name);
    const key = decoded.toLowerCase();
    if (!partName(decoded.endsWith('/') ? decoded.slice(0, -1) : decoded) || names.has(key)) invalid();
    names.add(key);
    if (u16(local + 6) !== flags || u16(local + 8) !== method || u16(local + 26) !== length) invalid();
    const start = local + 30 + length + u16(local + 28);
    if (start + packed > center || utf8.decode(bytes.subarray(local + 30, local + 30 + length)) !== name) invalid();
    if (!(flags & 8) && (u32(local + 14) !== crc || u32(local + 18) !== packed || u32(local + 22) !== size)) invalid();
    if (method === 0 && packed !== size) invalid();
    if (/(?:^|\/)(?:vbaproject(?:signature)?\.bin|vbadata\.xml)$/i.test(decoded)) invalid();
    ranges.push([local, start + packed]);
    entries.set(decoded, { start, packed, size, method, crc });
    pos = next;
  }
  if (pos !== end) invalid();
  ranges.sort((a, b) => a[0] - b[0]);
  if (ranges.some(([start], i) => i > 0 && start < ranges[i - 1]![1])) invalid();
  return entries;
}

async function inflate(bytes: Uint8Array, entry: Entry): Promise<Uint8Array> {
  const data = bytes.subarray(entry.start, entry.start + entry.packed);
  if (entry.method === 0) {
    if (crc32(data) !== entry.crc) invalid();
    return data;
  }
  // Feed deflate incrementally. The claimed size alone is not a bound on what an
  // untrusted compressed stream really emits. Stop on the first oversized chunk.
  let pos = 0;
  const compressed = new ReadableStream<Uint8Array<ArrayBuffer>>({
    pull(controller) {
      if (pos === data.length) { controller.close(); return; }
      const next = Math.min(pos + 1024, data.length);
      controller.enqueue(data.slice(pos, next));
      pos = next;
    },
  });
  const reader = compressed.pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const output = new Uint8Array(entry.size);
  let written = 0;
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (written + chunk.value.length > output.length) limit();
      output.set(chunk.value, written);
      written += chunk.value.length;
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  if (written !== entry.size || crc32(output) !== entry.crc) invalid();
  return output;
}

const OFFICE = 'http://schemas.openxmlformats.org/';
const STRICT = 'http://purl.oclc.org/ooxml/';
const NS = new Map<string, string>();
for (const [prefix, path] of Object.entries({
  w: 'wordprocessingml', s: 'spreadsheetml', p: 'presentationml', a: 'drawingml',
})) {
  NS.set(OFFICE + path + '/2006/main', prefix);
  NS.set(STRICT + path + '/main', prefix);
}
const TRANS_REL = OFFICE + 'officeDocument/2006/relationships';
const STRICT_REL = STRICT + 'officeDocument/relationships';
NS.set(TRANS_REL, 'r');
NS.set(STRICT_REL, 'r');
NS.set(OFFICE + 'package/2006/relationships', 'rel');
NS.set(OFFICE + 'package/2006/content-types', 'ct');
NS.set('', '');
function qualified(uri: string, local: string): string { return (NS.get(uri) ?? '?') + ':' + local; }
interface Element { name: string; tag: SaxesTagNS; children: Element[]; text: string }
function attr(node: Element, name: string): string {
  if (!name.includes(':')) return node.tag.attributes[name]?.value ?? '';
  for (const a of Object.values(node.tag.attributes)) if (qualified(a.uri, a.local) === name) return a.value;
  return '';
}
function children(node: Element | undefined, name: string): Element[] { return node?.children.filter(c => c.name === name) ?? []; }
function child(node: Element | undefined, name: string): Element | undefined { return node?.children.find(c => c.name === name); }
function requireChild(node: Element, name: string): Element { return child(node, name) ?? invalid(); }

class Package {
  private readonly entries: Map<string, Entry>;
  private xmlBytes = 0;
  private nodes = 0;
  private items = 0;
  private chars = 0;
  constructor(private readonly bytes: Uint8Array) { this.entries = directory(bytes); }
  count(n = 1): void { if ((this.items += n) > MAX_ITEMS) limit(); }
  text(value: string): string { if ((this.chars += value.length) > MAX_TEXT) limit(); return value; }

  async xml(path: string, rootName: string): Promise<Element> {
    const entry = this.entries.get(path) ?? invalid();
    if (entry.size > MAX_XML_PART || (this.xmlBytes += entry.size) > MAX_XML_TOTAL) limit();
    const data = await inflate(this.bytes, entry);
    const encoding = data[0] === 0xff && data[1] === 0xfe ? 'utf-16le'
      : data[0] === 0xfe && data[1] === 0xff ? 'utf-16be' : 'utf-8';
    const source = encoding === 'utf-8' ? utf8.decode(data) : new TextDecoder(encoding, { fatal: true }).decode(data);
    let root: Element | undefined;
    const stack: Element[] = [];
    const parser = new SaxesParser({ xmlns: true });
    parser.on('doctype', invalid);
    parser.on('processinginstruction', invalid);
    parser.on('opentag', tag => {
      if (++this.nodes > 90_000 || stack.length >= 80 || Object.keys(tag.attributes).length > 128) limit();
      const node: Element = { name: qualified(tag.uri, tag.local), tag, children: [], text: '' };
      if (stack.length) stack[stack.length - 1]!.children.push(node);
      else { if (node.name !== rootName) invalid(); root = node; }
      stack.push(node);
    });
    const append = (value: string) => { if (stack.length) stack[stack.length - 1]!.text += value; };
    parser.on('text', append);
    parser.on('cdata', append);
    parser.on('closetag', () => { stack.pop(); });
    parser.write(source).close();
    return root ?? invalid();
  }
}

function resolveTarget(source: string, target: string): string {
  if (!target || target.startsWith('//') || /[\\:?#\p{Cc}]/u.test(target) || /%(?:2f|5c)/i.test(target)) invalid();
  const segments = target.startsWith('/') ? [] : source.split('/').slice(0, -1);
  for (const segment of decodeURIComponent(target.replace(/^\//, '')).split('/')) {
    if (segment === '.') continue;
    if (segment === '..') { if (!segments.length) invalid(); segments.pop(); }
    else segments.push(segment);
  }
  const result = segments.join('/');
  return partName(result) ? result : invalid();
}
interface Relationship { type: string; target: string }
async function relationships(pkg: Package, source: string): Promise<Map<string, Relationship>> {
  const slash = source.lastIndexOf('/');
  const rels = source.slice(0, slash + 1) + '_rels/' + source.slice(slash + 1) + '.rels';
  const root = await pkg.xml(rels, 'rel:Relationships');
  const result = new Map<string, Relationship>();
  for (const rel of children(root, 'rel:Relationship')) {
    const id = attr(rel, 'Id'), typeUri = attr(rel, 'Type'), mode = attr(rel, 'TargetMode');
    if (mode === 'External') continue;
    if (mode && mode !== 'Internal') invalid();
    const prefix = [TRANS_REL, STRICT_REL].find(ns => typeUri.startsWith(ns + '/'));
    if (!prefix) continue;
    const type = typeUri.slice(prefix.length + 1);
    if (!['officeDocument', 'worksheet', 'chartsheet', 'sharedStrings', 'slide'].includes(type)) continue;
    if (!id || result.has(id)) invalid();
    result.set(id, { type, target: resolveTarget(source, attr(rel, 'Target')) });
  }
  return result;
}

const MAIN = {
  docx: ['wordprocessingml.document', 'w:document'],
  xlsx: ['spreadsheetml.sheet', 's:workbook'],
  pptx: ['presentationml.presentation', 'p:presentation'],
} as const;

export async function parseOfficeDocument(bytes: Uint8Array, format: OfficeFormat): Promise<OfficeDocument> {
  const pkg = new Package(bytes);
  const manifest = await pkg.xml('[Content_Types].xml', 'ct:Types');
  const links = await relationships(pkg, '');
  const main = [...links.values()].filter(rel => rel.type === 'officeDocument');
  if (main.length !== 1) invalid();
  const path = main[0]!.target;
  let mainType = '';
  let defaultType = '';
  const extension = path.slice(path.lastIndexOf('.') + 1).toLowerCase();
  for (const part of manifest.children) {
    const type = attr(part, 'ContentType');
    if (/macroenabled|vbaproject|vbadata|macrosheet/i.test(type)) invalid();
    if (part.name === 'ct:Default' && attr(part, 'Extension').toLowerCase() === extension) {
      if (defaultType) invalid();
      defaultType = type;
    }
    if (part.name === 'ct:Override' && attr(part, 'PartName').startsWith('/')
      && resolveTarget('', attr(part, 'PartName')) === path) {
      if (mainType) invalid();
      mainType = type;
    }
  }
  if ((mainType || defaultType) !== 'application/vnd.openxmlformats-officedocument.' + MAIN[format][0] + '.main+xml') invalid();
  const root = await pkg.xml(path, MAIN[format][1]);
  if (format === 'docx') {
    const blocks: OfficeBlock[] = [];
    wordBlocks(pkg, requireChild(root, 'w:body'), blocks);
    return { sections: [{ title: '', blocks }] };
  }
  const parts = await relationships(pkg, path);
  return format === 'xlsx' ? workbook(pkg, root, parts) : slides(pkg, root, parts);
}
const wordContainers = new Set(['w:r', 'w:hyperlink', 'w:ins', 'w:moveTo', 'w:sdt', 'w:sdtContent', 'w:smartTag', 'w:customXml', 'w:fldSimple']);
function wordText(node: Element): string {
  const pieces: string[] = [];
  function visit(element: Element): void {
    for (const item of element.children) {
      if (item.name === 'w:t') pieces.push(item.text);
      else if (item.name === 'w:tab') pieces.push('\t');
      else if (item.name === 'w:br' || item.name === 'w:cr') pieces.push('\n');
      else if (item.name === 'w:noBreakHyphen') pieces.push('\u2011');
      else if (wordContainers.has(item.name)) {
        const hidden = child(child(item, 'w:rPr'), 'w:vanish');
        if (!hidden || ['false', '0', 'off'].includes(attr(hidden, 'w:val'))) visit(item);
      }
    }
  }
  visit(node);
  return pieces.join('');
}
function wordBlocks(pkg: Package, container: Element, blocks: OfficeBlock[]): void {
  for (const item of container.children) {
    if (item.name === 'w:p') {
      const properties = child(item, 'w:pPr'), style = child(properties, 'w:pStyle');
      const outline = child(properties, 'w:outlineLvl');
      const heading = !!style && /^(?:heading\s*[1-9]|title)$/i.test(attr(style, 'w:val'))
        || !!outline && /^[0-8]$/.test(attr(outline, 'w:val'));
      pkg.count();
      blocks.push({ kind: heading ? 'heading' : 'paragraph', text: pkg.text(wordText(item)) });
    } else if (item.name === 'w:tbl') {
      const rows = children(item, 'w:tr');
      if (rows.length > MAX_ROWS) limit();
      blocks.push({ kind: 'table', rows: rows.map(row => {
        const cells = children(row, 'w:tc');
        if (cells.length > MAX_COLS) limit();
        pkg.count(1 + cells.length);
        return cells.map(cell => {
          const nested: OfficeBlock[] = [];
          wordBlocks(pkg, cell, nested);
          return nested.map(block => block.kind === 'table'
            ? block.rows.map(r => r.join('\t')).join('\n') : block.text).join('\n');
        });
      }) });
    } else if (['w:sdt', 'w:sdtContent', 'w:customXml', 'w:ins', 'w:moveTo'].includes(item.name)) {
      wordBlocks(pkg, item, blocks);
    }
  }
}

function richString(node: Element | undefined): string {
  return node?.children.map(item => item.name === 's:t' ? item.text
    : item.name === 's:r' ? child(item, 's:t')?.text ?? '' : '').join('') ?? '';
}
function cellValue(cell: Element, strings: string[]): string {
  const type = attr(cell, 't');
  if (type === 'inlineStr') return richString(child(cell, 's:is'));
  // A formula contributes its cached scalar value only. Never read calculation
  // instructions, run a calculation engine, or follow an external workbook link.
  const value = child(cell, 's:v')?.text ?? '';
  if (type === 's') {
    if (!/^\d{1,8}$/.test(value)) invalid();
    return strings[Number(value)] ?? invalid();
  }
  if (type === 'b' && value) {
    if (value === '1' || value === 'true') return 'TRUE';
    if (value === '0' || value === 'false') return 'FALSE';
    invalid();
  }
  return value;
}
function columnNumber(letters: string): number {
  let value = 0;
  for (const letter of letters) value = value * 26 + letter.charCodeAt(0) - 64;
  return value;
}
function rowNumber(raw: string, fallback: number): number {
  if (!raw) return fallback;
  if (!/^[1-9]\d{0,6}$/.test(raw)) invalid();
  return Number(raw);
}
const enabled = (raw: string) => raw === '1' || raw === 'true';
function sheetRows(pkg: Package, sheet: Element, strings: string[]): string[][] {
  const hiddenCols = new Uint8Array(MAX_COLS);
  for (const col of children(child(sheet, 's:cols'), 's:col')) {
    if (enabled(attr(col, 'hidden'))) hiddenCols.fill(1, rowNumber(attr(col, 'min'), 1) - 1, rowNumber(attr(col, 'max'), MAX_COLS));
  }
  const result: string[][] = [];
  let previousRow = 0;
  for (const row of children(requireChild(sheet, 's:sheetData'), 's:row')) {
    const first = child(row, 's:c');
    const inferred = first && /^[A-Z]{1,3}([1-9]\d{0,6})$/.exec(attr(first, 'r'))?.[1];
    const index = rowNumber(attr(row, 'r') || inferred || '', previousRow + 1);
    if (index <= previousRow) invalid();
    if (index > MAX_ROWS) limit();
    for (let i = previousRow + 1; i < index; i++) { pkg.count(); result.push([]); }
    previousRow = index;
    if (enabled(attr(row, 'hidden'))) continue;
    const values: string[] = [];
    pkg.count();
    let previousCol = 0;
    for (const cell of children(row, 's:c')) {
      let col = previousCol + 1;
      const ref = attr(cell, 'r');
      if (ref) {
        const match = /^([A-Z]{1,3})([1-9]\d{0,6})$/.exec(ref);
        if (!match || Number(match[2]) !== index) invalid();
        col = columnNumber(match[1]!);
      }
      if (col <= previousCol) invalid();
      if (col > MAX_COLS) limit();
      for (let i = previousCol + 1; i < col; i++) {
        if (!hiddenCols[i - 1]) { pkg.count(); values.push(''); }
      }
      previousCol = col;
      if (!hiddenCols[col - 1]) { pkg.count(); values.push(pkg.text(cellValue(cell, strings))); }
    }
    result.push(values);
  }
  return result;
}
async function workbook(pkg: Package, root: Element, parts: Map<string, Relationship>): Promise<OfficeDocument> {
  const tables = [...parts.values()].filter(rel => rel.type === 'sharedStrings');
  if (tables.length > 1) invalid();
  const strings = tables[0] ? children(await pkg.xml(tables[0].target, 's:sst'), 's:si').map(richString) : [];
  const sections: OfficeDocument['sections'] = [];
  const sheets = children(requireChild(root, 's:sheets'), 's:sheet');
  if (sheets.length > MAX_SECTIONS) limit();
  for (const sheet of sheets) {
    if (['hidden', 'veryHidden'].includes(attr(sheet, 'state'))) continue;
    const rel = parts.get(attr(sheet, 'r:id'));
    if (rel?.type === 'chartsheet') continue; // chart sheets have no cell grid
    if (rel?.type !== 'worksheet') invalid();
    const xml = await pkg.xml(rel.target, 's:worksheet');
    sections.push({ title: pkg.text(attr(sheet, 'name')), blocks: [{ kind: 'table', rows: sheetRows(pkg, xml, strings) }] });
  }
  return { sections };
}

function drawingParagraph(p: Element): string {
  return p.children.map(node => node.name === 'a:br' ? '\n'
    : node.name === 'a:r' || node.name === 'a:fld' ? child(node, 'a:t')?.text ?? '' : '').join('');
}
async function slides(pkg: Package, root: Element, parts: Map<string, Relationship>): Promise<OfficeDocument> {
  const sections: OfficeDocument['sections'] = [];
  const list = children(child(root, 'p:sldIdLst'), 'p:sldId');
  if (list.length > MAX_SECTIONS) limit();
  for (const ref of list) {
    const rel = parts.get(attr(ref, 'r:id'));
    if (rel?.type !== 'slide') invalid();
    const slide = await pkg.xml(rel.target, 'p:sld');
    const common = requireChild(slide, 'p:cSld');
    const blocks: OfficeBlock[] = [];
    let title = attr(common, 'name');
    function shapes(parent: Element): void {
      for (const shape of parent.children) {
        if (shape.name === 'p:grpSp') { shapes(shape); continue; }
        if (shape.name === 'p:sp') {
          const meta = child(shape, 'p:nvSpPr');
          const props = child(meta, 'p:cNvPr');
          if (props && enabled(attr(props, 'hidden'))) continue;
          const ph = child(child(meta, 'p:nvPr'), 'p:ph');
          const heading = !!ph && ['title', 'ctrTitle'].includes(attr(ph, 'type'));
          for (const p of children(child(shape, 'p:txBody'), 'a:p')) {
            const text = pkg.text(drawingParagraph(p));
            if (heading && text && !title) { title = text; continue; }
            if (heading && text === title) continue;
            pkg.count();
            blocks.push({ kind: heading ? 'heading' : 'paragraph', text });
          }
        } else if (shape.name === 'p:graphicFrame') {
          const data = child(child(shape, 'a:graphic'), 'a:graphicData');
          const table = child(data, 'a:tbl');
          if (!table) continue;
          const rows = children(table, 'a:tr');
          if (rows.length > MAX_ROWS) limit();
          blocks.push({ kind: 'table', rows: rows.map(row => {
            const cells = children(row, 'a:tc');
            if (cells.length > MAX_COLS) limit();
            pkg.count(1 + cells.length);
            return cells.map(cell => pkg.text(children(child(cell, 'a:txBody'), 'a:p').map(drawingParagraph).join('\n')));
          }) });
        }
      }
    }
    shapes(requireChild(common, 'p:spTree'));
    sections.push({ title: pkg.text(title), blocks });
  }
  return { sections };
}
