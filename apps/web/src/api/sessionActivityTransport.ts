import {apiFetch} from './http.ts';
import {withBase} from './basePath.ts';

const REFRESH_BEFORE_MS=60_000;
interface ActivityReply {cookieRefreshRequired?:boolean;cookieMaxAgeSecs?:number}

/** Only called by the foreground-activity throttle. Cookie completion reads the
 * existing deadline; no periodic task or socket heartbeat renews the session. */
export function createSessionActivityTransport(options:{send?:typeof apiFetch;now?:()=>number}={}):{send:(signal:AbortSignal)=>Promise<Response>;reset:()=>void}{
 const send=options.send??apiFetch,now=options.now??Date.now;
 let epoch=0,leaseUntil=0;
 const reply=async(response:Response):Promise<ActivityReply>=>{const value:unknown=await response.clone().json().catch(()=>null);return value&&typeof value==='object'&&!Array.isArray(value)?value as ActivityReply:{};};
 function remember(body:ActivityReply):void{
  const ttl=body.cookieMaxAgeSecs;
  if(typeof ttl==='number'&&Number.isSafeInteger(ttl)&&ttl>0&&ttl<=Number.MAX_SAFE_INTEGER/1000)leaseUntil=now()+ttl*1000;
 }
 return {
  reset:()=>{epoch++;leaseUntil=0;},
  send:async(signal)=>{
   const admitted=epoch;
   const current=():void=>{if(signal.aborted||admitted!==epoch)throw signal.reason??new DOMException('Authentication changed','AbortError');};
   current();
   const response=await send(withBase('/api/account/session/activity'),{method:'POST',signal});
   current();if(!response.ok)return response;
   const body=await reply(response);current();
   if(body.cookieRefreshRequired!==true){remember(body);return response;}
   // The cookie belongs to the authenticated browser session. A transport
   // reconnect does not change it. The account lifecycle resets this lease.
   if(leaseUntil-now()>REFRESH_BEFORE_MS)return response;
   // This HTTP-only control cannot replay the activity action or extend idle.
   const completed=await send(withBase('/api/account/session/cookies'),{method:'POST',signal});
   current();if(completed.ok){const renewed=await reply(completed);current();remember(renewed);}
   return completed;
  },
 };
}
