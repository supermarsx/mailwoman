import type {Email,EmailBodyPart,Mailbox} from '../api/jmap-types.ts';
import {tokenizeSearch,canonicalValue,resolveScope,type Operator} from '../search/searchQuery.ts';
import {addressText, matchesPattern, type SearchPattern} from './searchGlob.ts';

function relativeDate(value:string):number {
 const match=/^(\d+)([dmy])$/i.exec(value);
 if(!match)return NaN;
 const amount=Number(match[1]),unit=match[2]!.toLowerCase(),date=new Date();
 if(unit==='d')return date.setUTCDate(date.getUTCDate()-amount);
 const day=date.getUTCDate(),month=date.getUTCMonth()-amount*(unit==='y'?12:1);
 date.setUTCDate(1);
 date.setUTCMonth(month);
 const lastDay=new Date(date);
 lastDay.setUTCMonth(lastDay.getUTCMonth()+1,0);
 return date.setUTCDate(Math.min(day,lastDay.getUTCDate()));
}

/** Boolean and field search over content actually present on this device.
 * Absent bodies/filenames cannot match; no result implies a server-wide claim. */
export function matchesCachedSearch(email:Email,input:string,mailboxes:readonly Mailbox[]=[],username?:string):boolean{
 return compileCachedSearch(input,mailboxes,username)(email);
}

export function compileCachedSearch(input:string,mailboxes:readonly Mailbox[]=[],username?:string):(email:Email)=>boolean {
 if(input.length>16384)return ()=>false;
 const tokens=tokenizeSearch(input);
 if(tokens.length>1024)return ()=>false;
 return email=>matchesTokens(email,tokens,mailboxes,username);
}

function matchesTokens(email:Email & {attachments?:readonly Pick<EmailBodyPart,'name'>[]},tokens:ReturnType<typeof tokenizeSearch>,mailboxes:readonly Mailbox[],username?:string):boolean {
 let position=0;
 const contains=(value:string|null|undefined,needle:string)=>(value??'').toLocaleLowerCase().includes(needle.toLocaleLowerCase());
 const body=Object.values(email.bodyValues??{}).map(value=>(value.value??'').replace(/<[^>]*>/g,' ')).join(' ');
 const text=[email.subject,email.preview,addressText(email.from),addressText(email.to),addressText(email.cc),body].join(' ');
 function atom(token:Extract<ReturnType<typeof tokenizeSearch>[number],{t:'atom'}>):boolean{
  const value=token.field?canonicalValue(token.field,token.value):token.value;
  const field=token.field??'text';
  if(!token.quoted&&value.startsWith('+')){
   const fieldText=field==='text'?text:field==='subject'?email.subject:field==='body'?body:field==='filename'?email.attachments?.map(item=>item.name).join(' '):
    ['from','to','cc','bcc'].includes(field)?addressText(email[field as 'from'|'to'|'cc'|'bcc']):undefined;
   return !!fieldText?.toLowerCase().match(/[\p{L}\p{N}_]+/gu)?.includes(value.slice(1).toLowerCase());
  }
  if(!token.quoted && value.includes('*') && ['text','from','to','cc','subject','body'].includes(field))return matchesPattern(email,{field:field as SearchPattern['field'],value},undefined,body);
  if(!token.field||token.field==='text')return contains(text,value);
  if(token.field==='from'||token.field==='to'||token.field==='cc'||token.field==='bcc'){
   const addresses=email[token.field];
   if(!token.quoted&&value.toLowerCase()==='me'&&(token.field==='from'||token.field==='to')){
    return !!username&&!!addresses?.some(address=>address.email.toLowerCase()===username.toLowerCase());
   }
   return contains(addressText(addresses),value);
  }
  if(token.field==='subject')return contains(email.subject,value);
  if(token.field==='body')return contains(body||email.preview,value);
  if(token.field==='from-domain')return !!email.from?.some(address=>address.email.split('@').at(-1)?.toLocaleLowerCase()===value.toLocaleLowerCase());
  if(token.field==='filename')return !!email.attachments?.some(file=>contains(file.name,value));
  if(token.field==='in'){
   if(!token.quoted&&value.toLowerCase()==='anywhere')return true;
   if(!token.quoted&&value.toLowerCase()==='snoozed')return !!email.snoozedUntil&&Date.parse(email.snoozedUntil)>Date.now();
   return email.mailboxIds[resolveScope(value,mailboxes)?.id??value]===true;
  }
  if(token.field==='tag'||token.field==='label')return Object.keys(email.keywords??{}).some(keyword=>keyword.toLocaleLowerCase()===value.toLocaleLowerCase()&&email.keywords?.[keyword]);
  if(token.field==='rfc822msgid')return !!email.messageId?.some(id=>id.replace(/^<|>$/g,'')===value.replace(/^<|>$/g,''));
  if(token.field==='has'){
   if(value==='userlabels'||value==='nouserlabels'){
    const labels=Object.keys(email.keywords??{}).some(id=>!id.startsWith('$')&&id!=='mw-followup-completed'&&email.keywords?.[id]);
    return labels===(value==='userlabels');
   }
   return value==='attachment'?email.hasAttachment===true:value==='calendar'?!!email.mailwomanCalendar:value==='yellow-star'?email.keywords?.['$flagged']===true:false;
  }
  if(token.field==='pinned')return email.pinned===(value!=='false'&&value!=='no'&&value!=='0');
  if(token.field==='mentions')return !!email.mailwomanMentions?.some(address=>address.toLocaleLowerCase()===(value==='me'?username??'':value).toLocaleLowerCase());
  if(token.field==='before'||token.field==='after'||token.field==='older'||token.field==='newer'){
   const date=/^\d+$/.test(value)?Number(value)*1000:Date.parse(value),received=Date.parse(email.receivedAt);
   return Number.isFinite(date)&&(token.field==='before'||token.field==='older'?received<date:received>=date);
  }
  if(token.field==='older_than'||token.field==='newer_than'){
   const date=relativeDate(value),received=Date.parse(email.receivedAt);
   return Number.isFinite(date)&&(token.field==='older_than'?received<date:received>=date);
  }
  if(token.field==='larger'||token.field==='smaller'||token.field==='size'){const match=/^(\d+)\s*([kmg])?$/i.exec(value);if(!match)return false;const size=Number(match[1])*1000**(({k:1,m:2,g:3} as Record<string,number>)[match[2]?.toLowerCase()??'']??0);return token.field==='smaller'?(email.size??0)<size:(email.size??0)>size;}
  if(token.field==='include')return contains(text,'include:'+value);
  if(token.field==='is'){
   if(value==='pinned')return email.pinned===true;
   const keyword:Record<string,string>={read:'$seen',unread:'$seen',flagged:'$flagged',unflagged:'$flagged',draft:'$draft',answered:'$answered',unanswered:'$answered',forwarded:'$forwarded',unforwarded:'$forwarded'};
   if(keyword[value]){const held=email.keywords?.[keyword[value]!]===true;return value.startsWith('un')?!held:held;}
   if(value==='finished')return email.keywords?.['mw-followup-completed']===true;
   if(value==='followup')return email.keywords?.['mw-followup-completed']!==true&&(!!email.followUpAt||email.keywords?.['$flagged']===true);
   if(value==='important')return email.mailwomanPriority==='high'||email.keywords?.['$important']===true||email.keywords?.['$Important']===true;
   if(value==='high-priority'||value==='low-priority')return email.mailwomanPriority===(value==='high-priority'?'high':'low');
  }
  return false;
 }
 function unary(depth:number,field:Operator|null):boolean{
  if(depth>64)throw new Error('Nested search');
  const token=tokens[position++];if(!token)throw new Error('Incomplete search');
  if(token.t==='not')return !unary(depth+1,field);
  if(token.t==='lparen'||token.t==='lbrace'){
   const braces=token.t==='lbrace';const value=or(depth+1,field,braces);
   if(tokens[position++]?.t!==(braces?'rbrace':'rparen'))throw new Error('Incomplete group');
   return value;
  }
  if(token.t==='atom'){
   const next=tokens[position]?.t;
   if(token.field&&!token.value&&!token.quoted&&(next==='lparen'||next==='lbrace'))return unary(depth+1,token.field);
   return atom(token.field||!field?token:{...token,field});
  }
  throw new Error('Unexpected search operator');
 }
 const startTerm=()=>['atom','not','lparen','lbrace'].includes(tokens[position]?.t??'');
 function and(depth:number,field:Operator|null,implicit:boolean):boolean{
  let value=unary(depth,field);
  while(tokens[position]?.t==='and'||implicit&&startTerm()){
   if(tokens[position]?.t==='and')position++;
   const right=unary(depth,field);value=value&&right;
  }
  return value;
 }
 function or(depth:number,field:Operator|null,braces:boolean):boolean{
  let value=and(depth,field,!braces);
  while(tokens[position]?.t==='or'||braces&&startTerm()){
   if(tokens[position]?.t==='or')position++;
   const right=and(depth,field,!braces);value=value||right;
  }
  return value;
 }
 try{if(!tokens.length)return true;const value=or(0,null,false);return position===tokens.length&&value;}catch{return false;}
}
