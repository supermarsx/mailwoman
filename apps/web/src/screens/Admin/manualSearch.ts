import type { ManualNode, ManualSearchEntry } from 'virtual:mailwoman-admin-manual';

export function searchText(value: string): string {
  return value.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '');
}

export function contents(nodes: readonly ManualNode[]) {
  const title = (node: ManualNode): string => typeof node === 'string' ? node : node.children?.map(title).join('') ?? '';
  return nodes.flatMap(node => typeof node !== 'string' && node.attrs?.id && /^h[23]$/.test(node.tag)
    ? [{ anchor: node.attrs.id, title: title(node), nested: node.tag === 'h3' }] : []);
}

export function manualIndex(entries: ManualSearchEntry[], pages: ReadonlyMap<string, {title:string; searchable?:boolean}>) {
  return entries.flatMap(entry => {
    const page = pages.get(entry.slug);
    if (!page || page.searchable === false) return [];
    return [{entry, title:page.title, text:searchText(entry.text), context:searchText(page.title+' '+entry.heading)}];
  });
}

/** All terms must occur within an item and its topic, with at least one
 * in the item itself. Avoid returning every paragraph under a matching title. */
export function findItems(index: ReturnType<typeof manualIndex>, terms: string[]) {
  if (!terms.length) return [];
  const phrase = terms.join(' ');
  const hits: { entry:ManualSearchEntry; title:string; score:number; offset:number }[] = [];
  for (const {entry,title,text,context} of index) {
    let count=0, offset=text.length;
    for (const term of terms) {
      const start=text.indexOf(term);
      if (start>=0) { count++; offset=Math.min(offset,start); }
      else if (!context.includes(term)) { count=0; break; }
    }
    if (!count) continue;
    const exact=text.indexOf(phrase);
    const score=(text===phrase?100:exact===0?75:exact>=0?50:0) + (entry.heading===entry.text?15:0) + count;
    hits.push({entry,title,score,offset:exact>=0?exact:offset});
  }
  return hits.sort((a,b)=>b.score-a.score || a.offset-b.offset);
}

/** Keep snippets as text, even when the match is in a code sample. */
export function snippet(text:string, offset:number, terms:string[]) {
  const start=Math.max(0,offset-46);
  const clip=(start?'…':'')+text.slice(start,start+160)+(text.length>start+160?'…':'');
  const folded=searchText(clip);
  const marked=new Set<number>();
  for (const term of terms) {
    if (!term) continue;
    for (let i=folded.indexOf(term); i>=0; i=folded.indexOf(term,i+term.length)) {
      for (let k=i; k<i+term.length; k++) marked.add(k);
    }
  }
  const spans:{match:boolean; text:string}[]=[];
  let pos=0;
  for (const char of clip) {
    const match=marked.has(pos);
    const last=spans.at(-1);
    if (last && last.match===match) last.text+=char;
    else spans.push({match,text:char});
    pos+=searchText(char).length;
  }
  return spans;
}
