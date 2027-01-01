// Recipient autocomplete over contacts (plan §3 e7, §2.2 `ContactCard/autocomplete`).
// This is the reusable seam e10 wires into Compose's recipient field — e7 owns
// the ranking + the Solid hook, e10 supplies the reactive card source and the
// insertion callback (e7 does NOT edit Compose).
//
// Ranking is client-side over the loaded cards (works offline, no round-trip);
// the engine's `ContactCard/autocomplete` (api.ts `contactAutocomplete`) is the
// server-side equivalent e10 can swap the source for over the full DB. Both
// yield the same `ContactSuggestion` shape so the Compose call site is stable.

import { createEffect, createMemo, createSignal, onCleanup, type Accessor } from 'solid-js';
import type { ContactCard } from '../../api/pim-types.ts';
import type { Id } from '../../api/jmap-types.ts';
import { suggestionDisplay } from './suggestionDisplay.ts';
export { suggestionDisplay };
import { settings } from '../../api/settings.ts';

/** The `contacts.favoritesFirst` setting (default on): favorites are listed ahead of other matches. */
export function favoritesFirstEnabled(): boolean {
  const value = settings()['contacts.favoritesFirst']?.value;
  return typeof value === 'boolean' ? value : true;
}

/** A favorite outranks every non-favorite match tier; within each group the usual score decides. */
const FAVORITE_FIRST_BOOST = 10_000;

/** One ranked completion — a single (card, email) pair with a display label. */
export interface ContactSuggestion {
  cardId: Id;
  approximate?: boolean;
  name: string;
  email: string;
  /** `"Name <email>"`, or the bare email when the card is unnamed. */
  display: string;
  isFavorite: boolean;
  /** The match score (higher = better); exposed for tests / tie inspection. */
  score: number;
}

const CONTEXT_ORDER: Record<string, number> = { work: 3, home: 2, personal: 2 };

/** The mailbox being edited; separators inside a quoted name/path are not tokens. */
export function recipientToken(value: string, caret = value.length): {start:number;end:number;query:string} {
  const position=Math.max(0,Math.min(caret,value.length));
  let start=0,end=value.length,quoted=false,escaped=false,angle=false;
  for(let i=0;i<value.length;i++){
    const c=value[i];
    if(escaped){escaped=false;continue;}
    if(quoted&&c==='\\'){escaped=true;continue;}
    if(c==='"'){quoted=!quoted;continue;}
    if(quoted)continue;
    if(c==='<')angle=true;else if(c==='>')angle=false;
    if(!angle&&(c===','||c===';')){if(i<position)start=i+1;else{end=i;break;}}
  }
  return {start,end,query:value.slice(start,position).trim()};
}

export function replaceRecipientToken(value:string,caret:number,address:string):{value:string;caret:number}{
  const token=recipientToken(value,caret);
  const head=value.slice(0,token.start)+(token.start>0?' ':'');
  const suffix=value.slice(token.end);
  const replaced=head+address+(suffix||', ');
  return {value:replaced,caret:suffix?head.length+address.length:replaced.length};
}

function prepareCard(card:ContactCard){
  return {
    name:card.name.full.toLowerCase(),given:card.name.given.toLowerCase(),surname:card.name.surname.toLowerCase(),
    nicks:card.nicknames.map(n=>n.toLowerCase()),orgs:card.organizations.map(o=>o.toLowerCase()),
    emails:card.emails.map(e=>e.value.toLowerCase()),
  };
}
type PreparedCard=ReturnType<typeof prepareCard>;

function nameScore({name,given,surname,nicks,orgs}:PreparedCard,q:string):number{
  if(name===q)return 1000;
  if(name.startsWith(q)||given.startsWith(q)||surname.startsWith(q))return 700;
  if(nicks.some(n=>n.startsWith(q)))return 650;
  if(name.includes(q))return 400;
  if(nicks.some(n=>n.includes(q))||orgs.some(o=>o.includes(q)))return 300;
  return 0;
}

// A longer prefix can only lose matches. Keep all matches, not just the
// visible winners, because the next character can promote a different card.
class SearchWindow {
  // Retain a short path for backspace and editing the end of a token.
  path:{prefix:string;matches:number[]}[]=[];
  candidates(q:string){
    while(this.path.length&&!q.startsWith(this.path.at(-1)!.prefix))this.path.pop();
    return this.path.at(-1)?.matches;
  }
  remember(prefix:string,matches:number[]){
    if(this.path.at(-1)?.prefix===prefix)return;
    if(this.path.length===3)this.path.shift();
    this.path.push({prefix,matches});
  }
  fields:PreparedCard[]=[];
}

function bookSearch(cards:readonly ContactCard[],limit:number){
  const all=new SearchWindow();
  const priority=new SearchWindow();
  let favorites:ContactCard[]|undefined;
  return (q:string,first:boolean)=>{
    if(first&&limit>0&&cards.length>limit){
      favorites??=cards.filter(c=>c.isFavorite);
      if(favorites.length>=limit&&favorites.length<cards.length){
        const top=rank(favorites,q,limit,true,priority);
        // The largest ordinary score is exact match + preference + work.
        if(top.length===limit&&top[limit-1]!.score>1021)return top;
      }
    }
    return rank(cards,q,limit,first,all);
  };
}

const compareSuggestions=(a:ContactSuggestion,b:ContactSuggestion)=>b.score-a.score||a.display.localeCompare(b.display);

/** One best email per card. For interactive lists retain only the visible
 * winners. Insert after equal scores and labels to preserve stable ordering. */
function rank(cards:readonly ContactCard[],prefix:string,limit:number,favoritesFirst:boolean,
  search?:SearchWindow):ContactSuggestion[]{
  const q=prefix.trim().toLowerCase();
  if(!q||limit<=0)return [];
  const best:ContactSuggestion[]=[];
  const bounded=limit<=32;
  const previous=search?.candidates(q);
  const matches=search?[] as number[]:undefined;
  const count=previous?.length??cards.length;
  for(let pos=0;pos<count;pos++){
    const index=previous?previous[pos]!:pos;
    const card=cards[index]!;
    if(!card.emails.length)continue;
    const fields=search?(search.fields[index]??=prepareCard(card)):prepareCard(card);
    const shared=nameScore(fields,q);
    let winner=-1,score=0;
    for(let i=0;i<card.emails.length;i++){
      const address=fields.emails[i]!;
      if(!address)continue;
      const match=Math.max(shared,address===q?1000:address.startsWith(q)?800:address.includes(q)?400:0);
      if(!match)continue;
      const e=card.emails[i]!;
      const value=match+Math.min(e.pref,9)*2+(CONTEXT_ORDER[e.context]??0);
      if(winner<0||value>score){winner=i;score=value;}
    }
    if(winner<0)continue;
    matches?.push(index);
    if(card.isFavorite&&favoritesFirst)score+=FAVORITE_FIRST_BOOST;
    if(bounded&&best.length===limit&&score<best[limit-1]!.score)continue;
    const email=card.emails[winner]!.value,name=card.name.full;
    const item={cardId:card.id,name,email,display:suggestionDisplay(name,email),isFavorite:card.isFavorite,score};
    if(!bounded){best.push(item);continue;}
    if(best.length===limit&&compareSuggestions(item,best[limit-1]!)>=0)continue;
    let at=best.length;
    while(at>0&&compareSuggestions(item,best[at-1]!)<0)at--;
    best.splice(at,0,item);
    if(best.length>limit)best.pop();
  }
  if(matches)search?.remember(q,matches);
  return bounded?best:best.sort(compareSuggestions).slice(0,limit);
}

export function rankSuggestions(cards:readonly ContactCard[],prefix:string,limit=8,
  favoritesFirst:boolean=favoritesFirstEnabled()):ContactSuggestion[]{
  return rank(cards,prefix,limit,favoritesFirst);
}

/**
 * The favorites group for a picker with no query typed yet: each favorite
 * contact's preferred address, by name, capped at `limit`.
 */
export function favoriteSuggestions(cards: readonly ContactCard[], limit = 8): ContactSuggestion[] {
  const out: ContactSuggestion[] = [];
  for (const card of cards) {
    if (!card.isFavorite) continue;
    const email = [...card.emails].filter((e) => e.value.length > 0).sort((a, b) => b.pref - a.pref || (CONTEXT_ORDER[b.context] ?? 0) - (CONTEXT_ORDER[a.context] ?? 0))[0];
    if (email === undefined) continue;
    out.push({ cardId: card.id, name: card.name.full, email: email.value, display: suggestionDisplay(card.name.full, email.value), isFavorite: true, score: 0 });
  }
  out.sort((a, b) => a.display.localeCompare(b.display));
  return out.slice(0, limit);
}

/** The reactive autocomplete controller returned by {@link createContactAutocomplete}. */
export interface ContactAutocomplete {
  /** The current query text. */
  query: Accessor<string>;
  setQuery(q: string): void;
  /** Ranked suggestions for the current query (empty when the query is blank). */
  suggestions: Accessor<ContactSuggestion[]>;
  /** Clear the query + suggestions (e.g. after a pick / on blur). */
  reset(): void;
}

/**
 * Create a recipient-autocomplete controller over a reactive card source. e10
 * calls this from Compose with `() => app.contacts()` as the source and reads
 * `suggestions()` to render the dropdown, calling `setQuery` from the input and
 * `reset` after a pick. Pure ranking lives in {@link rankSuggestions}.
 */
export function createContactAutocomplete(
  source: () => readonly ContactCard[],
  opts: { limit?: number; lookup?:(query:string,signal:AbortSignal)=>Promise<ContactSuggestion[]>; scope?:()=>unknown; debounceMs?:number } = {},
): ContactAutocomplete {
  const limit = opts.limit ?? 8;
  const [query, setQuery] = createSignal('');
  // Do not rerender local rows when an empty remote list is cleared or returned.
  const [remote,setRemote]=createSignal<ContactSuggestion[]>([],{
    equals:(a,b)=>a===b||(!a.length&&!b.length),
  });
  let generation=0;
  createEffect(()=>{
    const q=query().trim();opts.scope?.();const ticket=++generation;setRemote([]);
    if(!q||!opts.lookup)return;
    let request:AbortController|undefined;
    const timer=setTimeout(()=>{
      request=new AbortController();
      void opts.lookup!(q,request.signal).then(rows=>{
        if(ticket===generation)setRemote(rows);
      }).catch(()=>undefined);
    },opts.debounceMs??120);
    onCleanup(()=>{clearTimeout(timer);generation++;request?.abort();});
  });
  // A new book invalidates the indexes even if the input hasn't changed.
  // Build only on demand, so opening a draft does no address book work.
  let book:readonly ContactCard[]|undefined;
  let search:ReturnType<typeof bookSearch>|undefined;
  const local=createMemo(()=>{
    const q=query().trim().toLowerCase();
    const cards=source();
    if(cards!==book){book=cards;search=undefined;}
    if(!q)return [];
    search??=bookSearch(cards,limit);
    return search(q,favoritesFirstEnabled());
  });
  const suggestions = createMemo(() => {
    const seen=new Set<string>();
    const merged=[...local(),...remote()].filter(s=>{
      const key=s.email.toLowerCase();if(!s.email||seen.has(key))return false;seen.add(key);return true;
    });
    // Server matches arrive after the local ones; the favorites group still leads (stable partition).
    const ordered=favoritesFirstEnabled()?[...merged.filter(s=>s.isFavorite),...merged.filter(s=>!s.isFavorite)]:merged;
    return ordered.slice(0,limit);
  });
  return {
    query,
    setQuery,
    suggestions,
    reset: () => setQuery(''),
  };
}
