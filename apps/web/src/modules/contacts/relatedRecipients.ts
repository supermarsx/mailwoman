import type {ContactCard} from '../../api/pim-types.ts';
import {suggestionDisplay,type ContactSuggestion} from './autocomplete.ts';

const aliases=new Map<string,string>();
for(const group of [
  'robert rob bob bobby', 'william will bill billy', 'elizabeth liz beth betty',
  'alexander alexandra alex', 'michael mike', 'jennifer jen jenny', 'james jim jimmy',
  'katherine catherine kate katie', 'richard rick dick', 'margaret maggie meg',
  'joseph joe', 'anthony tony', 'daniel dan danny', 'christopher chris',
  'thomas tom tommy', 'david dave', 'samuel samantha sam', 'francisco chico',
])for(const word of group.split(' '))aliases.set(word,group);

const fold=(s:string)=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
const words=(s:string)=>fold(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// Compare a typed prefix with one token in linear time. After the first
// mismatch only a single substitution, insertion, deletion or swap is legal.
function close(q:string,s:string){
  if(s.startsWith(q))return 3;
  if(aliases.has(q)&&aliases.get(q)===aliases.get(s))return 2;
  if(q.length<4||s.length<q.length-1||s.length<4)return 0;
  let i=0;
  while(q[i]===s[i])i++;
  const tail=q.slice(i+1);
  return s.startsWith(tail,i+1)||s.startsWith(tail,i)||s.startsWith(q.slice(i),i+1)||
    (q[i]===s[i+1]&&q[i+1]===s[i]&&s.startsWith(q.slice(i+2),i+2))?1:0;
}

type Recent={name?:string|null;email:string};
export function relatedRecipients(query:string,cards:readonly ContactCard[],recent:readonly Recent[],
  exclude:Set<string>,limit:number,publish:(rows:ContactSuggestion[])=>void){
  const q=query.trim();
  if(q.length<3||q.length>96||limit<=0)return;
  const mailbox=q.includes('@');
  const terms=mailbox?[fold(q)]:words(q);
  if(!terms.length||terms.length>5)return;
  const buckets:ContactSuggestion[][]=[[],[],[]];
  let index=0;
  function consider(name:string,email:string,id:string,favorite:boolean,nicks:readonly string[]){
    const key=email.toLowerCase();
    if(!email||exclude.has(key))return;
    const tokens=mailbox?[fold(email)]:words([name,...nicks,email.split('@')[0]].join(' '));
    let rank=3;
    for(const term of terms){
      let best=0;
      for(const token of tokens){
        best=Math.max(best,close(term,token));
        if(best===3)break;
      }
      if(!best)return;
      rank=Math.min(rank,best);
    }
    const bucket=buckets[3-rank]!;
    if(bucket.length>=limit)return;
    exclude.add(key);
    bucket.push({cardId:id,email,name,isFavorite:favorite,display:suggestionDisplay(name,email),score:rank,approximate:true});
  }
  function step(){
    const total=cards.length+recent.length;
    const end=Math.min(index+250,total);
    for(;index<end;index++){
      if(index<cards.length){
        const c=cards[index]!;
        for(const e of c.emails)consider(c.name.full,e.value,c.id,c.isFavorite,c.nicknames);
      }else{
        const r=recent[index-cards.length]!;
        consider(r.name??'',r.email,'sent:'+r.email.toLowerCase(),false,[]);
      }
    }
    if(index<total&&buckets[0]!.length<limit)timer=setTimeout(step,0);
    else publish(buckets.flat().slice(0,limit));
  }
  // Leave the synchronous path to literal matches and coalesce fast typing.
  let timer=setTimeout(step,85);
  return ()=>clearTimeout(timer);
}
