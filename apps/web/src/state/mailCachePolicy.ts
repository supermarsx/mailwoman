import {settings,settingsConfirmed} from '../api/settings.ts';

export const MAIL_CACHE_FIELDS = [
 ['enabled',true],['refreshOnOpen',true],['mailboxes',true],['messages',true],['keepIndefinitely',false],
 ['persistLists',true],['listRetentionSeconds',2592000,3600,94608000],['deltaUpdates',true],
 ['freshSeconds',30,0,3600],['maxAgeSeconds',300,1,86400],
 ['maxEntries',32,1,512],['maxBytes',16777216,65536,268435456],
 ['prefetchEnabled',true],['preloadHeaders',false],['hoverEnabled',true],['focusEnabled',true],
 ['dwellMs',200,0,10000],['idleEnabled',true],['idleDelayMs',1500,100,60000],
 ['maxConcurrency',1,1,4],['maxQueued',8,1,64],['preloadMessages',true],
] as const;
export type MailCacheField = typeof MAIL_CACHE_FIELDS[number][0];
export interface MailCachePolicy {
 persistLists:boolean;listRetentionSeconds:number;deltaUpdates:boolean;
 enabled:boolean;refreshOnOpen:boolean;mailboxes:boolean;messages:boolean;keepIndefinitely:boolean;freshSeconds:number;maxAgeSeconds:number;
 maxEntries:number;maxBytes:number;prefetchEnabled:boolean;preloadHeaders:boolean;hoverEnabled:boolean;focusEnabled:boolean;
 dwellMs:number;idleEnabled:boolean;idleDelayMs:number;maxConcurrency:number;maxQueued:number;
 preloadMessages:boolean;excludedFolders:readonly string[];
}
export const DEFAULT_MAIL_CACHE_POLICY:MailCachePolicy={
 persistLists:true,listRetentionSeconds:2592000,deltaUpdates:true,
 enabled:true,refreshOnOpen:true,mailboxes:true,messages:true,keepIndefinitely:false,freshSeconds:30,maxAgeSeconds:300,maxEntries:32,maxBytes:16777216,
 prefetchEnabled:true,preloadHeaders:false,hoverEnabled:true,focusEnabled:true,dwellMs:200,idleEnabled:true,idleDelayMs:1500,
 maxConcurrency:1,maxQueued:8,preloadMessages:true,excludedFolders:['role:trash','role:junk'],
};
/** Unknown/unloaded effective policy never authorizes speculative work.
 * Before this visit's settings answer the map may be a kept copy: it can say
 * how to READ what is already stored (enabled, mailboxes, ages, bounds), and
 * never authorises prefetch, a persistent write or indefinite retention. */
export function readMailCachePolicy():MailCachePolicy {
 const result={...DEFAULT_MAIL_CACHE_POLICY};const map=settings();
 for(const field of MAIL_CACHE_FIELDS){
  const value=map[`mail.cache.${field[0]}`]?.value;
  if(typeof field[1]==='boolean'){
   if(typeof value==='boolean')Object.assign(result,{[field[0]]:value});
  }else if(typeof value==='number'&&Number.isInteger(value)&&value>=field[2]&&value<=field[3])Object.assign(result,{[field[0]]:value});
 }
 const excluded=map['mail.cache.excludedFolders']?.value;
 if(Array.isArray(excluded)&&excluded.length<=100&&excluded.every(v=>typeof v==='string'&&v.length>0&&v.length<=256&&![...v].some(c=>c.charCodeAt(0)<32||c.charCodeAt(0)===127)))result.excludedFolders=excluded as string[];
 if(!settingsConfirmed()){result.prefetchEnabled=false;result.keepIndefinitely=false;result.persistLists=false;}
 result.freshSeconds=Math.min(result.freshSeconds,result.maxAgeSeconds);
 return result;
}
