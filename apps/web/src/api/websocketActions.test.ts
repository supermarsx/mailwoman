import {afterEach,describe,expect,it,vi} from 'vitest';
import {createWebSocketActions,websocketAction,clearWebSocketActions,resetActionBackoff,actionSocketsNotBefore} from './websocketActions.ts';
import {actionRoute} from './websocketActionRoute.ts';
class Socket{
 static latest:Socket;onmessage:((event:{data:string})=>void)|null=null;onclose:((event?:{code?:number})=>void)|null=null;onerror:(()=>void)|null=null;
 readyState=1;closed=false;sent:string[]=[];constructor(){Socket.latest=this;}send(value:string){this.sent.push(value);}close(){this.readyState=3;this.closed=true;}receive(value:unknown){this.onmessage?.({data:JSON.stringify(value)});}
}
afterEach(()=>{clearWebSocketActions();resetActionBackoff();vi.useRealTimers();vi.unstubAllGlobals();});
const socketType=Socket as unknown as typeof WebSocket;
const readBody=JSON.stringify({methodCalls:[['Email/query',{accountId:'a',filter:{text:'name'}},'q'],['Email/get',{accountId:'a'},'g']]});
const writeBody=JSON.stringify({methodCalls:[['Email/set',{accountId:'a',update:{one:{'keywords/$seen':true}}},'s']]});
async function ready():Promise<Socket>{const socket=Socket.latest;socket.receive({type:'ready',protocol:'mailwoman-actions-v1'});await Promise.resolve();await Promise.resolve();await Promise.resolve();return socket;}

it('cancels a known read without closing the socket or losing an unrelated mutation acknowledgement',async()=>{
 const client=createWebSocketActions({endpoint:'ws://localhost/jmap/actions',WebSocketImpl:socketType}),controller=new AbortController();
 const read=client.send('/jmap/api',{method:'POST',body:readBody,signal:controller.signal}),write=client.send('/jmap/api',{method:'POST',body:writeBody});const socket=await ready();expect(socket.sent).toHaveLength(2);
 const rejected=expect(read).rejects.toMatchObject({name:'AbortError'});controller.abort();await rejected;expect(socket.closed).toBe(false);
 socket.receive({id:JSON.parse(socket.sent[1]!).id,status:200,body:'{"updated":{"one":null}}'});expect(await write).toHaveProperty('status',200);
 socket.receive({id:JSON.parse(socket.sent[0]!).id,status:200,body:'{"ids":["old"]}'});expect(socket.sent).toHaveLength(2);expect(socket.closed).toBe(false);client.close();
});
it('retains a canceled read slot until its late ACK instead of exceeding the server concurrency limit',async()=>{
 const client=createWebSocketActions({endpoint:'ws://localhost/jmap/actions',WebSocketImpl:socketType,maxInFlight:1}),controller=new AbortController();const read=client.send('/jmap/api',{method:'POST',body:readBody,signal:controller.signal});const socket=await ready();const rejected=expect(read).rejects.toMatchObject({name:'AbortError'});controller.abort();await rejected;
 const write=client.send('/jmap/api',{method:'POST',body:writeBody});await Promise.resolve();expect(socket.sent).toHaveLength(1);socket.receive({id:JSON.parse(socket.sent[0]!).id,status:200,body:'{}'});await Promise.resolve();expect(socket.sent).toHaveLength(2);socket.receive({id:JSON.parse(socket.sent[1]!).id,status:200,body:'{}'});expect(await write).toHaveProperty('status',200);client.close();
});
it('expires an abandoned read without closing a newer write and ignores the late read ACK',async()=>{
 vi.useFakeTimers();const client=createWebSocketActions({endpoint:'ws://localhost/jmap/actions',WebSocketImpl:socketType,timeoutMs:100,maxInFlight:1}),controller=new AbortController();const read=client.send('/jmap/api',{method:'POST',body:readBody,signal:controller.signal});const socket=await ready();await vi.advanceTimersByTimeAsync(10);const rejected=expect(read).rejects.toMatchObject({name:'AbortError'});controller.abort();await rejected;
 await vi.advanceTimersByTimeAsync(80);const write=client.send('/jmap/api',{method:'POST',body:writeBody});await Promise.resolve();expect(socket.sent).toHaveLength(1);await vi.advanceTimersByTimeAsync(10);expect(socket.closed).toBe(false);expect(socket.sent).toHaveLength(2);
 socket.receive({id:JSON.parse(socket.sent[0]!).id,status:200,body:'{"old":"ignored"}'});expect(socket.closed).toBe(false);socket.receive({id:JSON.parse(socket.sent[1]!).id,status:200,body:'{"write":"accepted"}'});expect(await write).toHaveProperty('status',200);client.close();
});
it('retains the newer mutation own deadline after an abandoned read expires',async()=>{
 vi.useFakeTimers();const client=createWebSocketActions({endpoint:'ws://localhost/jmap/actions',WebSocketImpl:socketType,timeoutMs:100,maxInFlight:1}),controller=new AbortController();const read=client.send('/jmap/api',{method:'POST',body:readBody,signal:controller.signal});const socket=await ready();await vi.advanceTimersByTimeAsync(10);const rejected=expect(read).rejects.toMatchObject({name:'AbortError'});controller.abort();await rejected;
 await vi.advanceTimersByTimeAsync(80);const write=client.send('/jmap/api',{method:'POST',body:writeBody}),unknown=expect(write).rejects.toMatchObject({code:'outcomeUnknown'});await vi.advanceTimersByTimeAsync(99);expect(socket.closed).toBe(false);await vi.advanceTimersByTimeAsync(1);expect(socket.closed).toBe(true);await unknown;
});
it.each([['Email/set'],['Email/query','Email/set'],['Unknown/get']])('keeps outcome-unknown/no-replay semantics for canceled %j batches',async(...methods)=>{
 const client=createWebSocketActions({endpoint:'ws://localhost/jmap/actions',WebSocketImpl:socketType}),controller=new AbortController(),body=JSON.stringify({methodCalls:methods.map((method,index)=>[method,{},String(index)])});const request=client.send('/jmap/api',{method:'POST',body,signal:controller.signal});const socket=await ready(),rejected=expect(request).rejects.toMatchObject({code:'outcomeUnknown'});controller.abort();await rejected;expect(socket.closed).toBe(true);expect(socket.sent).toHaveLength(1);
});
it('sends JSON actions with CSRF, account fences and idempotency keys and matches acknowledgements',async()=>{
 const client=createWebSocketActions({endpoint:'ws://localhost/jmap/actions',WebSocketImpl:socketType});
 const request=client.send('/jmap/api',{method:'POST',headers:{'content-type':'application/json','X-CSRF-Token':'csrf','X-Mailwoman-Account':'a','Idempotency-Key':'move-1'},body:'{"methodCalls":[]}'});
 Socket.latest.receive({type:'ready',protocol:'mailwoman-actions-v1'});await Promise.resolve();await Promise.resolve();
 const frame=JSON.parse(Socket.latest.sent[0]!);expect(frame.headers['x-csrf-token']).toBe('csrf');expect(frame.headers['idempotency-key']).toBe('move-1');
 Socket.latest.receive({id:frame.id,status:200,headers:{'content-type':'application/json'},body:'{"methodResponses":[]}'});
 expect(await (await request)!.json()).toEqual({methodResponses:[]});client.close();
});
it('falls back only before sending, never after a lost mutation acknowledgement',async()=>{
 vi.useFakeTimers();const client=createWebSocketActions({endpoint:'ws://localhost/jmap/actions',WebSocketImpl:socketType,timeoutMs:100});
 const request=client.send('/jmap/api',{method:'POST',body:'{}'});Socket.latest.receive({type:'ready',protocol:'mailwoman-actions-v1'});await Promise.resolve();await Promise.resolve();
 const rejected=expect(request).rejects.toMatchObject({code:'outcomeUnknown'});Socket.latest.onclose?.();await rejected;expect(Socket.latest.sent).toHaveLength(1);client.close();
 const unavailable=createWebSocketActions({endpoint:'ws://localhost/jmap/actions',WebSocketImpl:socketType});const waiting=unavailable.send('/jmap/api',{});await vi.advanceTimersByTimeAsync(5000);await expect(waiting).resolves.toBeUndefined();expect(Socket.latest.sent).toHaveLength(0);unavailable.close();
});
it('bounds simultaneous actions even when they all wait for the same handshake',async()=>{
 const client=createWebSocketActions({endpoint:'ws://localhost/jmap/actions',WebSocketImpl:socketType});
 const requests=Array.from({length:10},()=>client.send('/jmap/api',{method:'POST',body:'{}'}));
 Socket.latest.receive({type:'ready',protocol:'mailwoman-actions-v1'});await Promise.resolve();await Promise.resolve();await Promise.resolve();
 expect(Socket.latest.sent).toHaveLength(8);
 for(const frame of [...Socket.latest.sent])Socket.latest.receive({id:JSON.parse(frame).id,status:200,body:'{}'});
 await Promise.resolve();expect(Socket.latest.sent).toHaveLength(10);
 for(const frame of Socket.latest.sent.slice(8))Socket.latest.receive({id:JSON.parse(frame).id,status:200,body:'{}'});
 const responses=await Promise.all(requests);expect(responses.every(value=>value?.status===200)).toBe(true);client.close();
});

it('opens a fresh authenticated socket when the CSRF proof rotates',async()=>{
 vi.stubGlobal('WebSocket',socketType);
 const request=(proof:string)=>websocketAction('/jmap/api',{method:'POST',headers:{'content-type':'application/json','x-csrf-token':proof},body:'{}'},location.origin);
 const first=request('first');Socket.latest.receive({type:'ready',protocol:'mailwoman-actions-v1'});await Promise.resolve();await Promise.resolve();await Promise.resolve();
 const before=Socket.latest;before.receive({id:JSON.parse(before.sent[0]!).id,status:200,body:'{}'});await first;
 const next=request('renewed');expect(Socket.latest).not.toBe(before);Socket.latest.receive({type:'ready',protocol:'mailwoman-actions-v1'});await Promise.resolve();await Promise.resolve();await Promise.resolve();Socket.latest.receive({id:JSON.parse(Socket.latest.sent[0]!).id,status:200,body:'{}'});expect((await next)?.status).toBe(200);
});

it('keeps an unrelated mutation in flight when one request requires HTTP',async()=>{
 const client=createWebSocketActions({endpoint:'ws://localhost/jmap/actions',WebSocketImpl:socketType});
 const unsupported=client.send('/api/example',{method:'GET'});
 const write=client.send('/jmap/api',{method:'POST',body:writeBody});
 const socket=await ready();expect(socket.sent).toHaveLength(2);
 socket.receive({id:JSON.parse(socket.sent[0]!).id,status:415,actionOutcome:'notDispatched',httpRequired:true,body:''});
 await expect(unsupported).resolves.toBeUndefined();expect(socket.closed).toBe(false);
 socket.receive({id:JSON.parse(socket.sent[1]!).id,status:200,actionOutcome:'completed',body:'{}'});
 await expect(write).resolves.toHaveProperty('status',200);client.close();
});

it('uses an established matching action socket for mailbox status without starting or waiting for a handshake',async()=>{
 vi.stubGlobal('WebSocket',socketType);
 const sendStatus=(proof:string)=>websocketAction('/api/mail/status',{method:'POST',headers:{'content-type':'application/json','x-csrf-token':proof,'x-mailwoman-link':'link','x-mailwoman-account':'mailbox','x-mailwoman-storage-authority':'authority'},body:'{"accountId":"mailbox"}'},location.origin,true,()=>{},true);
 const prior=Socket.latest;
 await expect(sendStatus('current')).resolves.toBeUndefined();expect(Socket.latest).toBe(prior);
 const opening=websocketAction('/api/account/drafts',{headers:{'x-csrf-token':'current'}},location.origin);
 const socket=Socket.latest;
 await expect(sendStatus('current')).resolves.toBeUndefined();expect(socket.sent).toHaveLength(0);
 await ready();
 await expect(sendStatus('renewed')).resolves.toBeUndefined();expect(Socket.latest).toBe(socket);
 const status=sendStatus('current');
 const [draftsFrame,statusFrame]=socket.sent.map(frame=>JSON.parse(frame));
 expect(statusFrame).toMatchObject({method:'POST',path:'/api/mail/status',headers:{'x-csrf-token':'current','x-mailwoman-link':'link','x-mailwoman-account':'mailbox','x-mailwoman-storage-authority':'authority'},body:'{"accountId":"mailbox"}'});
 socket.receive({id:statusFrame.id,status:200,body:'{"accountId":"mailbox"}'});
 socket.receive({id:draftsFrame.id,status:200,body:'{}'});
 expect(await (await status)!.json()).toEqual({accountId:'mailbox'});
 await expect(opening).resolves.toHaveProperty('status',200);
});

it('falls back immediately when the action socket has no free slot and cancels status without losing a mutation acknowledgement',async()=>{
 const client=createWebSocketActions({endpoint:'ws://localhost/jmap/actions',WebSocketImpl:socketType,maxInFlight:2});
 const controller=new AbortController(),statusInit={method:'POST',body:'{"accountId":"mailbox"}',signal:controller.signal};
 const write=client.send('/jmap/api',{method:'POST',body:writeBody});
 const socket=await ready();
 const status=client.send('/api/mail/status',statusInit,()=>{},true);
 await expect(client.send('/api/mail/status',statusInit,()=>{},true)).resolves.toBeUndefined();
 expect(socket.sent).toHaveLength(2);
 const cancelled=expect(status).rejects.toMatchObject({name:'AbortError'});controller.abort();await cancelled;
 expect(socket.closed).toBe(false);
 const [writeFrame,statusFrame]=socket.sent.map(frame=>JSON.parse(frame));
 socket.receive({id:writeFrame.id,status:200,body:'{}'});
 socket.receive({id:statusFrame.id,status:200,body:'{}'});
 await expect(write).resolves.toHaveProperty('status',200);
 client.close();
});

it('allows a busy, explicitly undispatched status probe to use HTTP without closing the action socket',async()=>{
 const client=createWebSocketActions({endpoint:'ws://localhost/jmap/actions',WebSocketImpl:socketType});
 const write=client.send('/jmap/api',{method:'POST',body:writeBody});
 const socket=await ready();
 const status=()=>client.send('/api/mail/status',{method:'POST',body:'{"accountId":"mailbox"}'},()=>{},true);
 const refused=status();
 socket.receive({id:JSON.parse(socket.sent[1]!).id,status:503,actionOutcome:'notDispatched',body:''});
 await expect(refused).resolves.toBeUndefined();expect(socket.closed).toBe(false);
 const completed=status();
 socket.receive({id:JSON.parse(socket.sent[2]!).id,status:503,actionOutcome:'completed',body:'{}'});
 await expect(completed).resolves.toHaveProperty('status',503);
 socket.receive({id:JSON.parse(socket.sent[0]!).id,status:200,body:'{}'});
 await expect(write).resolves.toHaveProperty('status',200);client.close();
});

it('keeps remote-content bytes on HTTP and offers their JSON actions to the socket',()=>{
 for(const path of ['/api/rc/frame','/api/rc/i/token','/api/rc/p/token','/api/rc/f/token','/api/rc/d/token']){
  expect(actionRoute(path,{headers:{'x-mailwoman-account':'a'}},location.origin,'/admin')).toBeUndefined();
 }
 for(const path of ['/api/rc/sign','/api/rc/batch']){
  expect(actionRoute(path,{method:'POST',headers:{'content-type':'application/json'},body:'{}'},location.origin,'/admin'))
   .toMatchObject({actor:'webmail',path});
 }
});

it('carries account JSON reads over the action socket',async()=>{
 vi.stubGlobal('WebSocket',socketType);
 const request=websocketAction('/api/account/drafts',{headers:{'x-mailwoman-account':'a','x-mailwoman-storage-authority':'authority'}},location.origin);
 Socket.latest.receive({type:'ready',protocol:'mailwoman-actions-v1'});await Promise.resolve();await Promise.resolve();await Promise.resolve();
 const frame=JSON.parse(Socket.latest.sent[0]!);expect(frame.path).toBe('/api/account/drafts');expect(frame.method).toBe('GET');
 Socket.latest.receive({id:frame.id,status:200,body:'{"items":[]}'});expect(await (await request)!.json()).toEqual({items:[]});
});

it('reports established action-socket losses without treating intentional closure as failure',async()=>{
 const changes=vi.fn();const client=createWebSocketActions({endpoint:'ws://localhost/jmap/actions',WebSocketImpl:socketType,onConnection:changes});
 const request=client.send('/api/account/preferences',{});Socket.latest.receive({type:'ready',protocol:'mailwoman-actions-v1'});
 await Promise.resolve();await Promise.resolve();
 const frame=JSON.parse(Socket.latest.sent[0]!);Socket.latest.receive({id:frame.id,status:200,body:'{}'});await request;
 expect(changes.mock.calls).toEqual([[true]]);Socket.latest.onclose?.();expect(changes.mock.calls).toEqual([[true],[false]]);
 const next=client.send('/api/account/preferences',{});Socket.latest.receive({type:'ready',protocol:'mailwoman-actions-v1'});
 await Promise.resolve();await Promise.resolve();
 Socket.latest.receive({id:JSON.parse(Socket.latest.sent[0]!).id,status:200,body:'{}'});await next;
 client.close();expect(changes.mock.calls).toEqual([[true],[false],[true]]);
});

it('drains in-flight sends before retiring a socket for a new CSRF proof',async()=>{
 vi.stubGlobal('WebSocket',socketType);
 const request=(proof:string)=>websocketAction('/jmap/api',{method:'POST',headers:{'content-type':'application/json','x-csrf-token':proof},body:'{}'},location.origin);
 const first=request('old');Socket.latest.receive({type:'ready',protocol:'mailwoman-actions-v1'});await Promise.resolve();await Promise.resolve();await Promise.resolve();
 const old=Socket.latest;expect(old.sent).toHaveLength(1);
 const second=request('new');const fresh=Socket.latest;expect(fresh).not.toBe(old);expect(old.closed).toBe(false);
 fresh.receive({type:'ready',protocol:'mailwoman-actions-v1'});await Promise.resolve();await Promise.resolve();await Promise.resolve();
 fresh.receive({id:JSON.parse(fresh.sent[0]!).id,status:200,body:'{}'});await expect(second).resolves.toHaveProperty('status',200);
 old.receive({id:JSON.parse(old.sent[0]!).id,status:200,body:'{}'});await expect(first).resolves.toHaveProperty('status',200);expect(old.closed).toBe(true);
});
it('settles a request waiting for a handshake when its socket is closed',async()=>{
 const client=createWebSocketActions({endpoint:'ws://localhost/jmap/actions',WebSocketImpl:socketType});
 // t52w: settled as unsent, so the caller sends this read over HTTP (a write is refused, see below).
 const pending=client.send('/api/account/drafts',{});const settled=expect(pending).resolves.toBeUndefined();client.close();await settled;expect(Socket.latest.closed).toBe(true);
});
it('hands a queued read back unsent when its channel closes; a queued write is still refused (t52w)',async()=>{
 const client=createWebSocketActions({endpoint:'ws://localhost/jmap/actions',WebSocketImpl:socketType});
 const read=client.send('/api/public-config',{method:'GET'});const write=client.send('/api/settings/x',{method:'PUT',body:'{}'});
 client.close();
 await expect(read).resolves.toBeUndefined();await expect(write).rejects.toMatchObject({code:'actionNotDispatched'});
 expect(Socket.latest.sent).toHaveLength(0);
});
it('a read queued when the account changes falls back to HTTP instead of failing the caller (t52w)',async()=>{
 vi.stubGlobal('WebSocket',socketType);
 const read=websocketAction('/api/public-config',{method:'GET',headers:{'x-csrf-token':'proof'}},location.origin);
 await Promise.resolve();clearWebSocketActions();
 await expect(read).resolves.toBeUndefined();
});

describe('shared reconnect window (t52w)',()=>{
 const ready=()=>{Socket.latest.receive({type:'ready',protocol:'mailwoman-actions-v1'});};
 const open=(client:ReturnType<typeof createWebSocketActions>)=>client.send('/api/settings',{method:'GET'});
 it('a failed open holds every action socket of the page for 30 s +-50 % and requests go to HTTP meanwhile',async()=>{
  vi.useFakeTimers();resetActionBackoff(()=>0.5);
  const first=createWebSocketActions({endpoint:'ws://localhost/jmap/actions',WebSocketImpl:socketType});
  const waiting=open(first);const failed=Socket.latest;failed.onclose?.();await expect(waiting).resolves.toBeUndefined();
  expect(actionSocketsNotBefore()-Date.now()).toBe(30000);
  const second=createWebSocketActions({endpoint:'ws://localhost/jmap/actions',WebSocketImpl:socketType});
  await expect(open(second)).resolves.toBeUndefined();expect(Socket.latest).toBe(failed);
  vi.advanceTimersByTime(30000);const later=open(second);expect(Socket.latest).not.toBe(failed);
  ready();await Promise.resolve();await Promise.resolve();Socket.latest.receive({id:JSON.parse(Socket.latest.sent[0]!).id,status:200,body:'{}'});
  expect((await later)?.status).toBe(200);first.close();second.close();
 });
 it('spreads the failed-open window between 15 and 45 s',async()=>{
  for(const [r,ms] of [[0,15000],[0.999999,45000]] as const){
   vi.useFakeTimers();resetActionBackoff(()=>r);
   const client=createWebSocketActions({endpoint:'ws://localhost/jmap/actions',WebSocketImpl:socketType});
   const waiting=open(client);Socket.latest.onclose?.();await waiting;
   expect(Math.abs(actionSocketsNotBefore()-Date.now()-ms)).toBeLessThanOrEqual(1);client.close();vi.useRealTimers();
  }
 });
 it.each([[1012,7500],[1013,22500]])('an established socket closed with %i waits the push stream window',async(code,ms)=>{
  vi.useFakeTimers();resetActionBackoff(()=>0.5);
  const client=createWebSocketActions({endpoint:'ws://localhost/jmap/actions',WebSocketImpl:socketType});
  const first=open(client);ready();await Promise.resolve();await Promise.resolve();
  Socket.latest.receive({id:JSON.parse(Socket.latest.sent[0]!).id,status:200,body:'{}'});await first;
  const closed=Socket.latest;closed.onclose?.({code});
  expect(actionSocketsNotBefore()-Date.now()).toBe(ms);
  await expect(open(client)).resolves.toBeUndefined();expect(Socket.latest).toBe(closed);
  vi.advanceTimersByTime(ms);void open(client);expect(Socket.latest).not.toBe(closed);client.close();
 });
 it('an ordinary drop of an established socket reconnects on the next send; ready clears the count',async()=>{
  vi.useFakeTimers();resetActionBackoff(()=>0.5);
  const client=createWebSocketActions({endpoint:'ws://localhost/jmap/actions',WebSocketImpl:socketType});
  const first=open(client);ready();await Promise.resolve();await Promise.resolve();
  Socket.latest.receive({id:JSON.parse(Socket.latest.sent[0]!).id,status:200,body:'{}'});await first;
  const dropped=Socket.latest;dropped.onclose?.({code:1006});expect(actionSocketsNotBefore()).toBe(0);
  void open(client);expect(Socket.latest).not.toBe(dropped);client.close();
 });
});
