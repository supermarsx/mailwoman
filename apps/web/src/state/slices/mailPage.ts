import type {Email, Id} from '../../api/jmap-types.ts';

/** A continuation can overlap the previous rows when the server window shifts.
 * Index only the incoming page, and keep the original array if nothing is new. */
function appendPage(prev: Email[], page: Email[]): Email[] {
  if (page.length === 0) return prev;
  const incoming = new Set(page.map(message => message.id));
  for (const message of prev) {
    if (incoming.delete(message.id) && incoming.size === 0) return prev;
  }
  return incoming.size === page.length
    ? [...prev, ...page]
    : [...prev, ...page.filter(message => incoming.has(message.id))];
}

/** Outside a jump or a windowed list every previous header is still on screen,
 * so there cannot be any selected off-window headers to retain. */
export function mergeMailPage(
  before: Email[], beforeWindow: Email[], page: Email[], jump: boolean, selected: ReadonlySet<Id>,
): {nextWindow: Email[]; next: Email[]} {
  const nextWindow = jump ? page : appendPage(beforeWindow, page);
  if ((!jump && beforeWindow === before) || selected.size === 0) return {nextWindow, next: nextWindow};
  const active = new Set(nextWindow.map(message => message.id));
  const retained = before.filter(message => selected.has(message.id) && !active.has(message.id));
  return {nextWindow, next: retained.length ? [...nextWindow, ...retained] : nextWindow};
}

// List headers come from JSON. Check every field, including extensions, and
// conservatively replace deeply nested values rather than recursing forever.
function sameHeader(a:unknown,b:unknown,depth=0):boolean {
  if(a===b)return true;
  if(depth>=10||!a||!b||typeof a!=='object'||typeof b!=='object')return false;
  if(Array.isArray(a)||Array.isArray(b)){
    if(!Array.isArray(a)||!Array.isArray(b)||a.length!==b.length)return false;
    for(let i=0;i<a.length;i++)if(!sameHeader(a[i],b[i],depth+1))return false;
    return true;
  }
  const keys=Object.keys(a);
  if(keys.length!==Object.keys(b).length)return false;
  for(const key of keys){
    if(!Object.hasOwn(b,key)||!sameHeader((a as Record<string,unknown>)[key],(b as Record<string,unknown>)[key],depth+1))return false;
  }
  return true;
}

/** Preserve Solid row identity on a refresh of the same view. A delta can
 * already share most headers. Build an ID index only if positions shift. */
export function reconcileHeaders(before:Email[],page:Email[],index:()=>ReadonlyMap<Id,Email>):Email[]{
  if(!before.length||before===page)return page;
  let changed=before.length!==page.length;
  let reused:Email[]|undefined;
  let byId:ReadonlyMap<Id,Email>|undefined;
  for(let i=0;i<page.length;i++){
    const fresh=page[i]!;
    if(before[i]===fresh)continue;
    const old=before[i]?.id===fresh.id?before[i]:(byId??=index()).get(fresh.id);
    if(!old||!sameHeader(old,fresh)){changed=true;continue;}
    if(old!==before[i])changed=true;
    if(old!==fresh)(reused??=page.slice())[i]=old;
  }
  return changed?reused??page:before;
}
