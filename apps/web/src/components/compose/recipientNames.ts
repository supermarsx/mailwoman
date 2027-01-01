import {isMailbox,parseRecipients,splitAddressList} from '../../api/jmap.ts';
import type {ContactCard} from '../../api/pim-types.ts';
import {rankSuggestions} from '../../modules/contacts/autocomplete.ts';
/** Resolve only an exact, unique contact name; ambiguous/unknown names remain editable. */
export function checkRecipientNames(value:string,cards:readonly ContactCard[]):{value:string;unresolved:string[];resolved:number}{
 const unresolved:string[]=[];let resolved=0;
 // Check a pasted list in one pass over the address book. Build the
 // index only when a token actually needs name resolution.
 let byName:Map<string,ContactCard[]>|undefined;
 const result=splitAddressList(value).map(entry=>{
  const address=parseRecipients(entry)[0];if(address&&isMailbox(address.email))return entry;
  if(!byName){
   byName=new Map();
   for(const card of cards){
    const key=card.name.full.trim().toLowerCase();
    const group=byName.get(key);
    if(group)group.push(card);else byName.set(key,[card]);
   }
  }
  const exact=byName.get(entry.trim().toLowerCase())??[];
  const matches=rankSuggestions(exact,entry,exact.length).filter(match=>isMailbox(match.email));
  const unique=new Map(matches.map(match=>[match.email.toLowerCase(),match]));
  if(unique.size!==1){unresolved.push(entry);return entry;}
  const match=[...unique.values()][0]!;resolved++;
  return `${JSON.stringify(match.name)} <${match.email}>`;
 });
 return {value:result.join(', '),unresolved,resolved};
}
