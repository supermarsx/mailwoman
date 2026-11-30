import type {Email,EmailBodyPart,Mailbox} from '../api/jmap-types.ts';
import {tokenizeSearch,canonicalValue} from '../search/searchQuery.ts';
import {addressText, matchesPattern, type SearchPattern} from './searchGlob.ts';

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
  if(!token.quoted && value.includes('*') && ['text','from','to','cc','subject','body'].includes(field))return matchesPattern(email,{field:field as SearchPattern['field'],value},undefined,body);
  if(!token.field||token.field==='text')return contains(text,value);
  if(token.field==='from'||token.field==='to'||token.field==='cc')return contains(addressText(email[token.field]),value);
  if(token.field==='subject')return contains(email.subject,value);
  if(token.field==='body')return contains(body||email.preview,value);
  if(token.field==='from-domain')return !!email.from?.some(address=>address.email.split('@').at(-1)?.toLocaleLowerCase()===value.toLocaleLowerCase());
  if(token.field==='filename')return !!email.attachments?.some(file=>contains(file.name,value));
  if(token.field==='in'){const folder=mailboxes.find(box=>box.id===value||box.role===value||box.name.toLocaleLowerCase()===value.toLocaleLowerCase());return email.mailboxIds[folder?.id??value]===true;}
  if(token.field==='tag')return Object.keys(email.keywords??{}).some(keyword=>keyword.toLocaleLowerCase()===value.toLocaleLowerCase()&&email.keywords?.[keyword]);
  if(token.field==='has')return value==='attachment'?email.hasAttachment===true:value==='calendar'?!!email.mailwomanCalendar:false;
  if(token.field==='pinned')return email.pinned===(value!=='false'&&value!=='no'&&value!=='0');
  if(token.field==='mentions')return !!email.mailwomanMentions?.some(address=>address.toLocaleLowerCase()===(value==='me'?username??'':value).toLocaleLowerCase());
  if(token.field==='before'||token.field==='after'){const date=Date.parse(value),received=Date.parse(email.receivedAt);return Number.isFinite(date)&&(token.field==='before'?received<date:received>=date);}
  if(token.field==='larger'||token.field==='smaller'){const match=/^(\d+)\s*([kmg])?$/i.exec(value);if(!match)return false;const size=Number(match[1])*1024**(({k:1,m:2,g:3} as Record<string,number>)[match[2]?.toLowerCase()??'']??0);return token.field==='larger'?(email.size??0)>size:(email.size??0)<size;}
  if(token.field==='include')return contains(text,'include:'+value);
  if(token.field==='is'){
   if(value==='pinned')return email.pinned===true;
   const keyword:Record<string,string>={read:'$seen',unread:'$seen',flagged:'$flagged',unflagged:'$flagged',draft:'$draft',answered:'$answered',unanswered:'$answered',forwarded:'$forwarded',unforwarded:'$forwarded'};
   if(keyword[value]){const held=email.keywords?.[keyword[value]!]===true;return value.startsWith('un')?!held:held;}
   if(value==='finished')return email.keywords?.['mw-followup-completed']===true;
   if(value==='followup')return email.keywords?.['mw-followup-completed']!==true&&(!!email.followUpAt||email.keywords?.['$flagged']===true);
   if(value==='high-priority'||value==='low-priority')return email.mailwomanPriority===(value==='high-priority'?'high':'low');
  }
  return false;
 }
 function unary(depth:number):boolean{
  if(depth>64)throw new Error('Nested search');
  const token=tokens[position++];if(!token)throw new Error('Incomplete search');
  if(token.t==='not')return !unary(depth+1);
  if(token.t==='lparen'){const value=or(depth+1);if(tokens[position++]?.t!=='rparen')throw new Error('Incomplete group');return value;}
  if(token.t==='atom')return atom(token);
  throw new Error('Unexpected search operator');
 }
 function and(depth:number):boolean{let value=unary(depth);while(position<tokens.length&&!['or','rparen'].includes(tokens[position]!.t)){if(tokens[position]?.t==='and')position++;const right=unary(depth);value=value&&right;}return value;}
 function or(depth:number):boolean{let value=and(depth);while(tokens[position]?.t==='or'){position++;const right=and(depth);value=value||right;}return value;}
 try{if(!tokens.length)return true;const value=or(0);return position===tokens.length&&value;}catch{return false;}
}
