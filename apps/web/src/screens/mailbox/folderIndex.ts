/**
 * Lookups for the folder tree of the sidebar, so that a row finds its folder and its place in the tree by id instead
 * of scanning the folder list. Pure: the screen wraps these in memos.
 */
export interface IndexedRow {box:{id:string};depth:number;hasChildren:boolean;expanded:boolean}
/** What a row needs to know about its place in the tree. */
export interface RowPlace {depth:number;hasChildren:boolean;expanded:boolean}

/** The folders by id. A repeated id keeps its first folder, as `Array.prototype.find` did. */
export function indexById<T extends {id:string}>(boxes:readonly T[]):Map<string,T> {
 const out=new Map<string,T>();
 for(const box of boxes)if(!out.has(box.id))out.set(box.id,box);
 return out;
}
/** The rows of the tree by folder id, over one or more sections; the first row of an id wins. */
export function rowIndex<T extends IndexedRow>(...sections:readonly (readonly T[])[]):Map<string,T> {
 const out=new Map<string,T>();
 for(const rows of sections)for(const row of rows)if(!out.has(row.box.id))out.set(row.box.id,row);
 return out;
}
/** Whether two rows sit at the same place and state in the tree (their folders are compared separately). */
export function samePlace(a:RowPlace|undefined,b:RowPlace|undefined):boolean {
 return a===b||(!!a&&!!b&&a.depth===b.depth&&a.hasChildren===b.hasChildren&&a.expanded===b.expanded);
}
function sameValue(a:unknown,b:unknown):boolean {
 if(a===b)return true;
 if(typeof a!=='object'||typeof b!=='object'||a===null||b===null)return false;
 if(Array.isArray(a)!==Array.isArray(b))return false;
 const keys=Object.keys(a),other=Object.keys(b);
 if(keys.length!==other.length)return false;
 for(const key of keys)if(!Object.prototype.hasOwnProperty.call(b,key)||!sameValue((a as Record<string,unknown>)[key],(b as Record<string,unknown>)[key]))return false;
 return true;
}
/**
 * Whether two folder records carry the same data (every own field, nested rights included). A list answer from the
 * network is made of new objects; a row keeps its previous folder object when this holds, so nothing below it runs.
 */
export function sameFolder<T extends object>(a:T|undefined,b:T|undefined):boolean {return sameValue(a,b);}
/** The ids in `ids` and every ancestor of each, walking parents through the index (a cycle in bad data ends the walk). */
export function withAncestors<T extends {id:string;parentId?:string|null}>(byId:ReadonlyMap<string,T>,ids:readonly string[]):Set<string> {
 const keep=new Set<string>();
 for(const id of ids){
  let cursor=byId.get(id),guard=0;
  while(cursor&&!keep.has(cursor.id)&&guard++<64){keep.add(cursor.id);cursor=cursor.parentId?byId.get(cursor.parentId):undefined;}
 }
 return keep;
}
/**
 * Whether a folder is hidden from navigation: it or a folder above it is in `hidden`; never the inbox itself. The
 * same answer as `folderIsHidden` (Settings/folderPreferenceModel.ts), with each parent found through the index
 * (`folder` may carry a visual parent; the folders above it come from the index). A cycle in bad data ends the walk.
 */
export function hiddenFromNavigation<T extends {id:string;parentId?:string|null;role?:string|null}>(folder:T,byId:ReadonlyMap<string,T>,hidden:ReadonlySet<string>):boolean {
 if(folder.role==='inbox'||hidden.size===0)return false;
 const visited=new Set<string>();
 let current:T|undefined=folder;
 while(current&&!visited.has(current.id)){
  if(current.role!=='inbox'&&hidden.has(current.id))return true;
  visited.add(current.id);current=current.parentId==null?undefined:byId.get(current.parentId);
 }
 return false;
}
