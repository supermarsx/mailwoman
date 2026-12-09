export interface ResponseTemplate { id:string; title:string; body:string; html?:string; subject?:string; to?:string; cc?:string; bcc?:string }
export const TEMPLATE_LIMIT=20;
export const TEMPLATE_HEADER_LIMITS = { subject: 998, to: 2000, cc: 2000, bcc: 2000 } as const;
export const TEMPLATE_HEADERS = ['subject', 'to', 'cc', 'bcc'] as const;
export const TEMPLATE_TITLE_LIMIT=80;
export const TEMPLATE_BODY_LIMIT=8000;
export const TEMPLATE_BYTES_LIMIT=65536;

/** Shape-only reader for an editable draft; incomplete fields remain editable. */
export function templateRows(value:unknown):ResponseTemplate[]{
 if(!Array.isArray(value))return [];
 return value.filter((row):row is ResponseTemplate=>Boolean(row)&&typeof row==='object'&&typeof row.id==='string'&&typeof row.title==='string'&&typeof row.body==='string').slice(0,TEMPLATE_LIMIT);
}
export function validResponseTemplates(value:unknown):value is ResponseTemplate[]{
 if(!Array.isArray(value)||value.length>TEMPLATE_LIMIT)return false;
 const ids=new Set<string>();
 for(const row of value){
  if(!row||typeof row!=='object'||Object.keys(row).some(key=>!['body','html','id','title',...TEMPLATE_HEADERS].includes(key))||typeof row.id!=='string'||!/^[A-Za-z0-9_-]{1,64}$/.test(row.id)||ids.has(row.id))return false;
  if(typeof row.title!=='string'||!row.title.trim()||[...row.title].length>TEMPLATE_TITLE_LIMIT||hasControl(row.title,false))return false;
  if(typeof row.body!=='string'||!row.body.trim()||[...row.body].length>TEMPLATE_BODY_LIMIT||hasControl(row.body,true))return false;
  if(Object.hasOwn(row,'html')&&(typeof row.html!=='string'||[...row.html].length>32000||hasControl(row.html,true)))return false;
  for (const field of TEMPLATE_HEADERS) {
   if (!Object.hasOwn(row, field)) continue;
   const value = row[field];
   if (typeof value !== 'string' || [...value].length > TEMPLATE_HEADER_LIMITS[field] || hasControl(value, false)) return false;
  }
  ids.add(row.id);
 }
 return new TextEncoder().encode(JSON.stringify(value)).length<=TEMPLATE_BYTES_LIMIT;
}
function hasControl(text:string,allowWhitespace:boolean):boolean{return [...text].some(char=>{const code=char.codePointAt(0)!;return (code<32||code>=127&&code<=159)&&!(allowWhitespace&&(code===9||code===10||code===13));});}
export function matchingTemplates(rows:readonly ResponseTemplate[],query:string):ResponseTemplate[]{
 const needle=query.trim().toLocaleLowerCase();return rows.filter(row=>`${row.title}\n${row.subject ?? ''}\n${row.body}`.toLocaleLowerCase().includes(needle));
}

/** Keep local edits and removals while adopting templates saved in another tab. */
export function rebaseTemplateLibrary(previous:readonly ResponseTemplate[], draft:readonly ResponseTemplate[], latest:readonly ResponseTemplate[]):ResponseTemplate[]{
 const original=new Map(previous.map(row=>[row.id,row]));
 const current=new Map(draft.map(row=>[row.id,row]));
 const rebased=latest.flatMap(row=>{
  const prior=original.get(row.id),local=current.get(row.id);
  if(prior&&!local)return [];
  return [local&&JSON.stringify(local)!==JSON.stringify(prior)?local:row];
 });
 const included=new Set(rebased.map(row=>row.id));
 return [...rebased,...draft.filter(row=>!included.has(row.id)&&!original.has(row.id))];
}
