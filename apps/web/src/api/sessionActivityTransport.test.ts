import {expect,it,vi} from 'vitest';
import {createSessionActivityTransport} from './sessionActivityTransport.ts';
import {actionRoute} from './websocketActionRoute.ts';

const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json'}});
const signal=()=>new AbortController().signal;
it('initializes a cookie lease once and refreshes only on foreground sends near its deadline',async()=>{
 let now=0;const send=vi.fn(async(path:string)=>path.endsWith('/cookies')?json({ok:true,cookieMaxAgeSecs:3600}):json({ok:true,cookieRefreshRequired:true}));
 const transport=createSessionActivityTransport({send,now:()=>now});
 await transport.send(signal());expect(send.mock.calls.map(call=>call[0])).toEqual(['/api/account/session/activity','/api/account/session/cookies']);
 now=30_000;await transport.send(signal());expect(send).toHaveBeenCalledTimes(3);
 now=3_540_000;await transport.send(signal());expect(send.mock.calls.filter(call=>call[0].endsWith('/cookies'))).toHaveLength(2);
 now+=86400_000;await Promise.resolve();expect(send).toHaveBeenCalledTimes(5); // no timer renews an unattended tab
});
it('reuses the browser lease until the authenticated account lifecycle resets it',async()=>{
 const send=vi.fn(async(path:string)=>path.endsWith('/cookies')?json({cookieMaxAgeSecs:3600}):json({cookieRefreshRequired:true}));
 const transport=createSessionActivityTransport({send,now:()=>0});
 await transport.send(signal());await transport.send(signal());
 expect(send.mock.calls.filter(call=>call[0].endsWith('/cookies'))).toHaveLength(1);
 transport.reset();await transport.send(signal());
 expect(send.mock.calls.filter(call=>call[0].endsWith('/cookies'))).toHaveLength(2);
});
it('keeps HTTP fallback and older servers to the original single activity request',async()=>{
 for(const body of [{ok:true,cookieMaxAgeSecs:600},{ok:true},null]){
  const send=vi.fn(async()=>json(body));const transport=createSessionActivityTransport({send});
  expect((await transport.send(signal())).status).toBe(200);expect(send).toHaveBeenCalledTimes(1);
 }
});
it('never completes cookies for an activity response from an earlier account',async()=>{
 let finish!:(response:Response)=>void;const send=vi.fn(()=>new Promise<Response>(resolve=>{finish=resolve;}));
 const transport=createSessionActivityTransport({send});const request=transport.send(signal());transport.reset();
 const refused=expect(request).rejects.toMatchObject({name:'AbortError'});finish(json({cookieRefreshRequired:true}));await refused;expect(send).toHaveBeenCalledTimes(1);
});
it('returns cookie authentication failure and retries no business action',async()=>{
 const send=vi.fn(async(path:string)=>path.endsWith('/cookies')?json({},401):json({cookieRefreshRequired:true}));
 const transport=createSessionActivityTransport({send});expect((await transport.send(signal())).status).toBe(401);
 expect(send.mock.calls.filter(call=>call[0].endsWith('/activity'))).toHaveLength(1);
});
it('allows activity on the authenticated socket while keeping cookie completion HTTP only',()=>{
 expect(actionRoute('/api/account/session/activity',{method:'POST'},location.origin,'/admin')?.actor).toBe('webmail');
 expect(actionRoute('/api/account/session/cookies',{method:'POST'},location.origin,'/admin')).toBeUndefined();
});
