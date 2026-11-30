// @vitest-environment node
import { deflateRawSync } from 'node:zlib';
import { describe, expect, it, vi } from 'vitest';
import { parseOfficeDocument } from './officeDocument.ts';
import { crc32 } from './zipStore.ts';

const O = 'http://schemas.openxmlformats.org/';
const R = O + 'officeDocument/2006/relationships';
const W = O + 'wordprocessingml/2006/main';
const S = O + 'spreadsheetml/2006/main';
const P = O + 'presentationml/2006/main';
const A = O + 'drawingml/2006/main';
interface Part { name: string; xml: string; declaredSize?: number; crc?: number }
const part = (name: string, xml: string): Part => ({ name, xml });

/** A ZIP with independent local/central records, native zlib output and optional descriptors. */
function zip(parts: Part[], compressed = true, descriptors = false): Uint8Array {
  const local: Buffer[] = [], central: Buffer[] = [];
  let offset = 0;
  for (const item of parts) {
    const name = Buffer.from(item.name), source = Buffer.from(item.xml);
    const data = compressed ? deflateRawSync(source) : source;
    const checksum = item.crc ?? crc32(source), size = item.declaredSize ?? source.length;
    const l = Buffer.alloc(30), c = Buffer.alloc(46);
    l.writeUInt32LE(0x04034b50); c.writeUInt32LE(0x02014b50);
    c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); l.writeUInt16LE(20, 4);
    const flag = 0x800 | (descriptors ? 8 : 0);
    c.writeUInt16LE(flag, 8); l.writeUInt16LE(flag, 6);
    c.writeUInt16LE(compressed ? 8 : 0, 10); l.writeUInt16LE(compressed ? 8 : 0, 8);
    c.writeUInt32LE(checksum, 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(size, 24);
    if (!descriptors) { l.writeUInt32LE(checksum, 14); l.writeUInt32LE(data.length, 18); l.writeUInt32LE(size, 22); }
    l.writeUInt16LE(name.length, 26); c.writeUInt16LE(name.length, 28); c.writeUInt32LE(offset, 42);
    local.push(l, name, data); central.push(c, name);
    offset += l.length + name.length + data.length;
    if (descriptors) {
      const d = Buffer.alloc(16);
      d.writeUInt32LE(0x08074b50); d.writeUInt32LE(checksum, 4); d.writeUInt32LE(data.length, 8); d.writeUInt32LE(size, 12);
      local.push(d); offset += d.length;
    }
  }
  const directory = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50); end.writeUInt16LE(parts.length, 8); end.writeUInt16LE(parts.length, 10);
  end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, directory, end]);
}
const rel = (id: string, type: string, target: string, external = false) =>
  '<Relationship Id="' + id + '" Type="' + R + '/' + type + '" Target="' + target + '"' + (external ? ' TargetMode="External"' : '') + '/>';
const rels = (...relationships: string[]) => '<Relationships xmlns="' + O + 'package/2006/relationships">' + relationships.join('') + '</Relationships>';
function pkg(main: Part, category: string, other: Part[] = []): Part[] {
  const type = 'application/vnd.openxmlformats-officedocument.' + category + '.main+xml';
  return [part('[Content_Types].xml', '<Types xmlns="' + O + 'package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Override PartName="/' + main.name + '" ContentType="' + type + '"/></Types>'),
    part('_rels/.rels', rels(rel('r1','officeDocument',main.name))), main, ...other];
}
const doc = (body: string) => pkg(part('word/document.xml','<w:document xmlns:w="' + W + '"><w:body>' + body + '</w:body></w:document>'), 'wordprocessingml.document');
const paragraph = (s: string) => '<w:p><w:r><w:t>' + s + '</w:t></w:r></w:p>';
const sheetXml = (rows: string) => '<worksheet xmlns="' + S + '"><cols><col min="4" max="4" hidden="1"/></cols><sheetData>' + rows + '</sheetData></worksheet>';
function workbook(rowXml: string, shared = ''): Part[] {
  return pkg(part('xl/book.xml','<workbook xmlns="' + S + '" xmlns:r="' + R + '"><sheets><sheet name="Show first" r:id="r2"/><sheet name="Secret" state="veryHidden" r:id="private"/><sheet name="Show next" r:id="r1"/></sheets></workbook>'),'spreadsheetml.sheet',[
    part('xl/_rels/book.xml.rels',rels(rel('r1','worksheet','worksheets/not-first.xml'),rel('r2','worksheet','/xl/worksheets/actually-first.xml'),rel('strings','sharedStrings','strings.xml'),rel('outside','externalLink','https://unreachable.invalid',true))),
    part('xl/worksheets/not-first.xml',sheetXml('<row><c><v>12</v></c></row>')),
    part('xl/worksheets/actually-first.xml',sheetXml(rowXml)),
    part('xl/strings.xml','<sst xmlns="' + S + '">' + shared + '</sst>'),
  ]);
}

describe('static Office preview', () => {
  it.each([[true,true],[true,false],[false,false]])('reads ordinary Word paragraphs and tables, compression %s descriptor %s', async(compressed,descriptor) => {
    const body = '<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Headline</w:t></w:r></w:p>'
      + '<w:p><w:r><w:t>A &amp; B</w:t><w:tab/><w:t>&lt;script&gt;</w:t><w:br/></w:r><w:hyperlink><w:r><w:t>caption</w:t></w:r></w:hyperlink><w:r><w:instrText>unseen</w:instrText></w:r><w:del>' + paragraph('deleted') + '</w:del></w:p>'
      + '<w:tbl><w:tr><w:tc>' + paragraph('first') + paragraph('second') + '</w:tc><w:tc>' + paragraph('next') + '</w:tc></w:tr></w:tbl>';
    const input = doc(body);
    input.push(part('word/_rels/document.xml.rels',rels(rel('web','hyperlink','https://unreachable.invalid/private',true))));
    const fetch = vi.spyOn(globalThis,'fetch').mockRejectedValue(new Error('unexpected network call'));
    try {
      expect(await parseOfficeDocument(zip(input,compressed,descriptor),'docx')).toEqual({sections:[{title:'',blocks:[
        {kind:'heading',text:'Headline'},{kind:'paragraph',text:'A & B\t<script>\ncaption'},{kind:'table',rows:[['first\nsecond','next']]},
      ]}]});
      expect(fetch).not.toHaveBeenCalled();
    } finally { fetch.mockRestore(); }
  });

  it('resolves workbook order, visible rows/columns, sparse cells, rich shared strings, inline strings and cached scalars', async() => {
    const x = workbook('<row r="2"><c r="A2" t="s"><v>0</v></c><c r="C2" t="inlineStr"><is><t>inline</t></is></c><c r="D2"><v>hidden</v></c><c r="E2" t="b"><v>1</v></c></row>'
      + '<row r="3" hidden="1"><c><v>hidden</v></c></row><row r="4"><c><f>WEBSERVICE(&quot;https://unreachable.invalid&quot;)</f><v>42</v></c><c><f>1+1</f></c></row>',
      '<si><r><t>rich </t></r><rPh><t>phonetic</t></rPh><r><t>text</t></r></si>');
    expect(await parseOfficeDocument(zip(x),'xlsx')).toEqual({sections:[
      {title:'Show first',blocks:[{kind:'table',rows:[[],['rich text','','inline','TRUE'],['42','']]}]},
      {title:'Show next',blocks:[{kind:'table',rows:[['12']]}]},
    ]});
  });

  it('follows slide ordering and shape text/table structure, independent of filenames or tags in extensions', async() => {
    const shape = (text: string) => '<p:sp><p:nvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr><p:txBody><a:p><a:r><a:t>' + text + '</a:t></a:r></a:p></p:txBody></p:sp>';
    const table = '<p:graphicFrame><a:graphic><a:graphicData><a:tbl><a:tr><a:tc><a:txBody><a:p><a:r><a:t>Table cell</a:t></a:r></a:p></a:txBody></a:tc></a:tr></a:tbl></a:graphicData></a:graphic></p:graphicFrame>';
    const slide = (s:string) => '<p:sld xmlns:p="' + P + '" xmlns:a="' + A + '"><p:cSld><p:spTree>' + s + '</p:spTree></p:cSld></p:sld>';
    const x = pkg(part('ppt/presentation.xml','<p:presentation xmlns:p="' + P + '" xmlns:r="' + R + '"><p:sldIdLst><p:sldId r:id="second"/><p:sldId r:id="first"/></p:sldIdLst></p:presentation>'),'presentationml.presentation',[
      part('ppt/_rels/presentation.xml.rels',rels(rel('first','slide','slides/slide1.xml'),rel('second','slide','slides/slide9.xml'))),
      part('ppt/slides/slide1.xml',slide(shape('Last'))),part('ppt/slides/slide9.xml',slide(shape('First')+table)),
    ]);
    expect(await parseOfficeDocument(zip(x),'pptx')).toEqual({sections:[{title:'First',blocks:[{kind:'table',rows:[['Table cell']]}]},{title:'Last',blocks:[]}]});
  });

  it('rejects mismatched types, duplicate or unsafe archive names, macro payloads and missing main parts',async()=>{
    const base=doc(paragraph('hello'));
    for(const bad of [[...base,part('WORD/document.xml','')],[...base,part('../walk.xml','')],[...base,part('word/vbaProject.bin','active')],base.slice(0,2)]){
      await expect(parseOfficeDocument(zip(bad),'docx')).rejects.toThrow();
    }
    await expect(parseOfficeDocument(zip(base),'xlsx')).rejects.toThrow();
    await expect(parseOfficeDocument(zip(base.map(p=>({...p,xml:p.xml.replace('wordprocessingml.document.main+xml','ms-word.document.macroEnabled.main+xml')}))),'docx')).rejects.toThrow();
    for(const target of ['https://unreachable.invalid/','//unreachable.invalid','../../word/document.xml','%2fword/document.xml']){
      const x=[...base];x[1]=part('_rels/.rels',rels(rel('r1','officeDocument',target)));
      await expect(parseOfficeDocument(zip(x),'docx')).rejects.toThrow();
    }
  });

  it('rejects corruption, declared/actual expansion mismatches, oversized XML and bad local directory offsets',async()=>{
    const bad=(patch:Partial<Part>)=>{const base=doc(paragraph('x'.repeat(100_000)));base[2]={...base[2]!,...patch};return zip(base);};
    for(const patch of [{declaredSize:64},{declaredSize:3*1024*1024},{crc:1}]) {
      await expect(parseOfficeDocument(bad(patch),'docx')).rejects.toThrow();
    }
    const corrupt=zip(doc('')); const v=new DataView(corrupt.buffer,corrupt.byteOffset,corrupt.byteLength);
    const center=v.getUint32(corrupt.length-6,true);v.setUint32(center+42,0xfffffff0,true);
    await expect(parseOfficeDocument(corrupt,'docx')).rejects.toThrow();
  });

  it('rejects DTDs, processing instructions, invalid XML, excessive nesting and sparse or repeated-data render amplification',async()=>{
    for(const fragment of ['<!DOCTYPE w:document [<!ENTITY x "boom">]>','<?xml-stylesheet href="https://unreachable.invalid/x"?>']) {
      const x=doc('');x[2]={...x[2]!,xml:fragment+x[2]!.xml};
      await expect(parseOfficeDocument(zip(x),'docx')).rejects.toThrow();
    }
    for(const body of ['<unclosed>', '<w:r>'.repeat(100)+'</w:r>'.repeat(100)])await expect(parseOfficeDocument(zip(doc(body)),'docx')).rejects.toThrow();
    await expect(parseOfficeDocument(zip(workbook('<row r="999999"><c><v>1</v></c></row>')),'xlsx')).rejects.toThrow();
    const repeats='<row>'+Array.from({length:60},()=>'<c t="s"><v>0</v></c>').join('')+'</row>';
    await expect(parseOfficeDocument(zip(workbook(repeats,'<si><t>'+'x'.repeat(10_000)+'</t></si>')),'xlsx')).rejects.toThrow();
  });
});
