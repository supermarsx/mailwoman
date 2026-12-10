// t120: the deterministic world and the stub backend behind
// `sidebar-perf.spec.ts`, and the timing probe the spec installs in the page.
//
// The backend is a middleware on the spec's own `vite preview` server
// (127.0.0.1, ephemeral port): it answers every `/api/**` and `/jmap/**`
// request of the production build with fixed data after a fixed delay, and
// speaks just enough WebSocket and EventSource for the push channel. It is a
// middleware rather than `page.route` because the client sends `me`, the JMAP
// session and JMAP calls from a SharedWorker, which page routing does not see.
// Nothing here talks to another host.
//
// The probe is the spec's timing oracle. It reads only the document (a
// MutationObserver and animation frames) and the page's own `fetch` calls; it
// does not read the app's `mw:*` measures, so the two can be compared. The
// backend's request log is the other half of the oracle (when a response was
// released). Both clocks are `performance.timeOrigin + performance.now()`.
import {createHash} from 'node:crypto';
import type {IncomingMessage,ServerResponse} from 'node:http';
import {performance} from 'node:perf_hooks';
import type {Duplex} from 'node:stream';
import {KNOWN_KEYS} from '../src/screens/Admin/Settings/keys.ts';

export const CAP_CORE='urn:ietf:params:jmap:core',CAP_MAIL='urn:ietf:params:jmap:mail';
export const PAGE_ROWS=50;

export interface Box {id:string;name:string;parentId:string|null;role:string|null;sortOrder:number;totalEmails:number;unreadEmails:number;totalThreads:number;unreadThreads:number;isSubscribed:boolean;myRights:Record<string,boolean>}
export interface Account {linkId:string|null;accountId:string;storageAuthority:string;username:string;prefix:string;boxes:Box[];stateNumber:number;changes:{state:number;id:string}[];preferences:Record<string,unknown>}
export interface World {folders:number;primary:Account;linked:Account[]}

const RIGHTS={mayReadItems:true,mayAddItems:true,mayRemoveItems:true,maySetSeen:true,maySetKeywords:true,mayCreateChild:true,mayRename:true,mayDelete:true,maySubmit:true};
const ROLES=['inbox','drafts','sent','archive','junk','trash'] as const;

/** `count` folders: six with roles, the rest a custom tree four levels deep. */
export function folders(prefix:string,count:number):Box[] {
  const box=(id:string,name:string,parentId:string|null,role:string|null,index:number):Box=>({id:`${prefix}-${id}`,name,parentId:parentId===null?null:`${prefix}-${parentId}`,role,sortOrder:index,
    totalEmails:PAGE_ROWS,unreadEmails:index%7,totalThreads:PAGE_ROWS,unreadThreads:index%7,isSubscribed:true,myRights:RIGHTS});
  const list:Box[]=ROLES.slice(0,Math.min(count,ROLES.length)).map((role,index)=>box(role,role[0]!.toUpperCase()+role.slice(1),null,role,index));
  const last:(string|null)[]=[null,null,null,null];
  for(let index=0;list.length<count;index++){
    const level=index%4,id=`f${index}`;
    list.push(box(id,`Folder ${String(index).padStart(4,'0')}`,level===0?null:last[level-1]!,null,ROLES.length+index));
    last[level]=id;
  }
  return list;
}

// The storage authority must look like a real one (16 to 256 of [A-Za-z0-9_-]):
// the client drops any other value, and with it list persistence and linked mailboxes.
function account(linkId:string|null,prefix:string,count:number):Account {
  const boxes=folders(prefix,count),custom=boxes.filter(box=>box.role===null);
  // 10 pinned, 3 collapsed (parents at the top level), as far as the tree has them.
  const preferences={folderPinned:custom.filter((_,index)=>index%5===1).slice(0,10).map(box=>box.id),folderCollapsed:custom.filter(box=>box.parentId===null).slice(1,4).map(box=>box.id),userFoldersCollapsed:false};
  return {linkId,accountId:`${prefix}-account`,storageAuthority:`${prefix}-storage-authority-0001`,username:`${prefix}@example.test`,prefix,boxes,stateNumber:1,changes:[],preferences};
}

export function world(count:number):World {
  return {folders:count,primary:account(null,'main',count),linked:[account('link-a','a',count),account('link-b','b',count)]};
}

export function messageId(folderId:string,index:number):string {return `${folderId}--m${index}`;}
function message(folderId:string,index:number):Record<string,unknown> {
  const at=new Date(Date.UTC(2026,10,28,10,0,0)-index*60_000).toISOString();
  return {id:messageId(folderId,index),threadId:`${folderId}--t${index}`,blobId:`${folderId}--b${index}`,mailboxIds:{[folderId]:true},subject:`${folderId} message ${index}`,
    from:[{name:`Sender ${index}`,email:`sender${index}@example.test`}],to:[{name:null,email:'reader@example.test'}],cc:[],bcc:[],replyTo:[],receivedAt:at,sentAt:at,
    preview:`Preview text for ${folderId} ${index}`,keywords:index%3===0?{}:{$seen:true},hasAttachment:false,size:2048+index};
}

export type Endpoint='bootstrap'|'me'|'session'|'settings'|'preferences'|'accounts'|'authorize'|'mailboxGet'|'list'|'jmapOther'|'other';
export interface FixtureOptions {
  /** `seed`: `/api/bootstrap` answers me, session, accounts, settings and preferences in one response, as a current server does. `absent`: 404, every read goes to its own route. */
  bootstrap:'seed'|'absent';
  /** Delay in ms for every endpoint in `Endpoint` except `other`, or one value per endpoint. */
  latency:number|Partial<Record<Endpoint,number>>;
  /** `mail.cache.*` values the settings stub answers. */
  cache?:{enabled?:boolean;mailboxes?:boolean;persistLists?:boolean};
  /** `webPerformance` of `/api/public-config` (idle prefetch policy). Absent: the route answers 404 and nothing is fetched ahead. */
  webPerformance?:{prefetchEnabled:boolean;prefetchModules:boolean;idleDelayMs:number};
}
/** One request as the backend saw it. Times are epoch ms with fractions (`performance.timeOrigin + performance.now()`). */
export interface RequestRecord {received:number;released:number|null;path:string;method:string;link:string|null;calls?:string[];endpoint:Endpoint;status:number}
export interface FixtureControl {
  readonly world:World;
  readonly requests:RequestRecord[];
  readonly unknownPaths:Set<string>;
  readonly unknownMethods:Set<string>;
  /** Change one folder's unread count on the server side and announce it on the push channel. Returns when it was sent (epoch ms). */
  pushCountChange(target:Account,boxId:string):number;
  /** Hold every response for these endpoints until the returned function is called. */
  gate(endpoints:readonly Endpoint[]):()=>void;
  setCache(cache:NonNullable<FixtureOptions['cache']>):void;
  /** Resolves true once no request has been in flight for `quietMs` (push streams do not count). */
  quiet(quietMs:number,timeoutMs?:number):Promise<boolean>;
}
export interface Backend {
  middleware(request:IncomingMessage,response:ServerResponse,next:()=>void):void;
  upgrade(request:IncomingMessage,socket:Duplex):void;
  /** Make `given` the world every later request is answered from. */
  start(options:FixtureOptions,given:World):FixtureControl;
  /** Close the push sockets and event streams, so the server can stop. */
  stop():void;
}

export const epoch=():number=>performance.timeOrigin+performance.now();
const wait=(ms:number):Promise<void>=>ms>0?new Promise(resolve=>setTimeout(resolve,ms)):Promise.resolve();

interface Active {options:FixtureOptions;world:World;control:FixtureControl;cache:{enabled:boolean;mailboxes:boolean;persistLists:boolean};gates:Map<Endpoint,Promise<void>>;inFlight:number;lastSettled:number}

export function createBackend():Backend {
  let active:Active|undefined;
  const sockets=new Set<Duplex>(),streams=new Set<ServerResponse>();

  const me=(a:Account)=>({username:a.username,accountId:a.accountId,storageAuthority:a.storageAuthority});
  const session=(a:Account)=>({capabilities:{[CAP_CORE]:{maxSizeUpload:50_000_000,maxConcurrentUpload:4,maxSizeRequest:10_000_000,maxConcurrentRequests:4,maxCallsInRequest:16,maxObjectsInGet:500,maxObjectsInSet:500,collationAlgorithms:[]},[CAP_MAIL]:{}},
    accounts:{[a.accountId]:{name:a.username,isPersonal:true,isReadOnly:false,accountCapabilities:{[CAP_MAIL]:{maxMailboxesPerEmail:null,maxMailboxDepth:null,maxSizeMailboxName:255,maxSizeAttachmentsPerEmail:50_000_000,emailQuerySortOptions:['receivedAt'],mayCreateTopLevelMailbox:true}}}},
    primaryAccounts:{[CAP_MAIL]:a.accountId},username:a.username,apiUrl:'/jmap/api',downloadUrl:'/jmap/download/{accountId}/{blobId}/{name}?accept={type}',uploadUrl:'/jmap/upload/{accountId}/',eventSourceUrl:'/jmap/eventsource',state:'s1'});
  const entry=(value:unknown)=>({value,source:'user',locked:false});
  // The size of a real answer: 200 registry keys at their default (no value of their own), plus the cache switches.
  const registry=Object.fromEntries(KNOWN_KEYS.filter(key=>!key.startsWith('mail.cache.')&&!key.includes('*')).slice(0,200).map(key=>[key,{value:null,source:'default',locked:false}]));
  const settings=(state:Active)=>({settings:{...registry,'mail.cache.enabled':entry(state.cache.enabled),'mail.cache.mailboxes':entry(state.cache.mailboxes),'mail.cache.persistLists':entry(state.cache.persistLists),'mail.cache.prefetchEnabled':entry(false)}});
  const preferences=(a:Account)=>({version:1,preferences:a.preferences});
  const accounts=(w:World)=>({primary:{accountId:w.primary.accountId,address:w.primary.username,storageAuthority:w.primary.storageAuthority},
    accounts:w.linked.map(item=>({id:item.linkId!,accountId:item.accountId,address:item.username,displayName:item.username,storageAuthority:item.storageAuthority,status:'ready',revision:'r1'})),
    primaryMailbox:null,policy:{enabled:true,maxAccounts:8,supportedAuthentication:['password']}});
  const section=(body:unknown,etag?:string)=>({status:200,...(etag?{etag}:{}),body});

  function jmap(state:Active,a:Account,body:{methodCalls:[string,Record<string,unknown>,string][]}):{methodResponses:unknown[];sessionState:string} {
    const results=new Map<string,Record<string,unknown>>(),responses:unknown[]=[];
    for(const [method,args,tag] of body.methodCalls){
      let value:Record<string,unknown>;
      const current=`b${a.stateNumber}`;
      if(method==='Mailbox/get'){
        const ids=args['ids'] as string[]|null|undefined;
        value={accountId:a.accountId,state:current,list:ids?a.boxes.filter(box=>ids.includes(box.id)):a.boxes,notFound:[]};
      }else if(method==='Mailbox/changes'){
        const since=Number(String(args['sinceState']).slice(1));
        value={accountId:a.accountId,oldState:args['sinceState'],newState:current,hasMoreChanges:false,created:[],destroyed:[],updated:[...new Set(a.changes.filter(change=>change.state>since).map(change=>change.id))],updatedProperties:null};
      }else if(method==='Email/query'){
        const folder=inMailbox(args['filter']),position=Number(args['position']??0),limit=Number(args['limit']??PAGE_ROWS);
        const ids=folder&&a.boxes.some(box=>box.id===folder)?Array.from({length:PAGE_ROWS},(_,index)=>messageId(folder,index)).slice(position,position+limit):[];
        value={accountId:a.accountId,queryState:'q1',canCalculateChanges:true,position,ids,total:folder?PAGE_ROWS:0};
      }else if(method==='Email/get'){
        const reference=args['#ids'] as {resultOf:string}|undefined;
        const ids=(reference?results.get(reference.resultOf)?.['ids']:args['ids']) as string[]|undefined;
        value={accountId:a.accountId,state:'e1',notFound:[],list:(ids??[]).map(id=>{const [folder,row]=id.split('--m');return message(folder!,Number(row));})};
      }else if(method==='Email/queryChanges')value={accountId:a.accountId,oldQueryState:args['sinceQueryState'],newQueryState:'q1',removed:[],added:[],total:PAGE_ROWS};
      else if(method.endsWith('/changes'))value={accountId:a.accountId,oldState:args['sinceState'],newState:args['sinceState'],hasMoreChanges:false,created:[],updated:[],destroyed:[]};
      else if(method.endsWith('/query'))value={accountId:a.accountId,queryState:'q1',canCalculateChanges:false,position:0,ids:[],total:0};
      else{if(!method.endsWith('/get'))state.control.unknownMethods.add(method);value={accountId:a.accountId,state:'s1',list:[],notFound:[]};}
      results.set(tag,value);
      responses.push([method,value,tag]);
    }
    return {methodResponses:responses,sessionState:'s1'};
  }

  async function body(request:IncomingMessage):Promise<unknown> {
    const chunks:Buffer[]=[];
    for await(const chunk of request)chunks.push(chunk as Buffer);
    if(chunks.length===0)return undefined;
    try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{return undefined;}
  }

  async function respond(state:Active,request:IncomingMessage,response:ServerResponse,path:string):Promise<void> {
    const method=(request.method??'GET').toUpperCase(),header=request.headers['x-mailwoman-link'],link=typeof header==='string'&&header?header:null;
    const w=state.world,all=[w.primary,...w.linked],a=all.find(item=>item.linkId===link)??w.primary;
    const record:RequestRecord={received:epoch(),released:null,path,method,link,endpoint:'other',status:200};
    state.control.requests.push(record);
    // The event stream stays open; frames are written by `pushCountChange`.
    if(path==='/jmap/eventsource'){
      response.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-store'});response.write(': open\n\n');
      streams.add(response);response.on('close',()=>streams.delete(response));
      return;
    }
    const sent=method==='GET'||method==='HEAD'?undefined:await body(request);
    let json:unknown={},headers:Record<string,string>={};
    const authorize=/^\/api\/accounts\/([^/]+)\/switch$/.exec(path);
    if(path==='/api/bootstrap'){
      record.endpoint='bootstrap';
      if(state.options.bootstrap==='absent'){record.status=404;json={error:'not found'};}
      else json={v:1,sections:{me:section(me(w.primary)),jmapSession:section(session(w.primary)),accounts:section(accounts(w)),settings:section(settings(state)),preferences:section(preferences(w.primary),'"p1"')}};
    }else if(path==='/api/public-config'&&state.options.webPerformance){
      json={brandName:'Mailwoman',theme:'',accent:'',loginNotice:null,usernameDomainHint:null,webPerformance:state.options.webPerformance};
    }else if(path==='/api/me'){record.endpoint='me';json=me(a);}
    else if(path==='/jmap/session'||path==='/.well-known/jmap'){record.endpoint='session';json=session(a);}
    else if(path==='/api/settings'&&method==='GET'){record.endpoint='settings';json=settings(state);}
    else if(path==='/api/account/preferences'){
      record.endpoint='preferences';
      if(method==='PUT'&&sent&&typeof sent==='object')a.preferences=(sent as {preferences:Record<string,unknown>}).preferences;
      json=preferences(a);headers={etag:'"p1"'};
    }else if(path==='/api/accounts'&&method==='GET'){record.endpoint='accounts';json=accounts(w);}
    else if(authorize&&method==='POST'){
      const target=all.find(item=>item.linkId===decodeURIComponent(authorize[1]!))??w.primary;
      record.endpoint='authorize';json={context:{linkId:target.linkId,accountId:target.accountId,storageAuthority:target.storageAuthority}};
    }else if(path==='/jmap/api'&&method==='POST'){
      const calls=sent as {methodCalls:[string,Record<string,unknown>,string][]};
      record.calls=calls.methodCalls.map(call=>call[0]);
      record.endpoint=record.calls.includes('Mailbox/get')?'mailboxGet':record.calls.includes('Email/query')?'list':'jmapOther';
      json=jmap(state,a,calls);
    }else{
      // Anything else is a route this stub does not have: 404, as a server without that feature answers.
      state.control.unknownPaths.add(`${method} ${path}`);record.status=404;json={error:'not found'};
    }
    state.inFlight++;
    try{
      const latency=state.options.latency;
      await wait(record.endpoint==='other'?0:typeof latency==='number'?latency:latency[record.endpoint]??0);
      await state.gates.get(record.endpoint);
      response.writeHead(record.status,{'content-type':'application/json','cache-control':'no-store',...headers});
      response.end(JSON.stringify(json));
      record.released=epoch();
    }finally{state.inFlight--;state.lastSettled=epoch();}
  }

  // RFC 6455, as far as the push client needs it: text frames out, masked text and control frames in.
  const frame=(opcode:number,payload:Buffer):Buffer=>{
    const length=payload.length,head=length<126?Buffer.from([0x80|opcode,length]):length<65536?Buffer.from([0x80|opcode,126,length>>8,length&255]):Buffer.from([0x80|opcode,127,0,0,0,0,(length>>>24)&255,(length>>>16)&255,(length>>>8)&255,length&255]);
    return Buffer.concat([head,payload]);
  };
  function readFrame(buffer:Buffer):{size:number;opcode:number;payload:Buffer}|undefined {
    if(buffer.length<2)return undefined;
    const opcode=buffer[0]!&15,masked=(buffer[1]!&128)!==0;let length=buffer[1]!&127,offset=2;
    if(length===126){if(buffer.length<4)return undefined;length=buffer.readUInt16BE(2);offset=4;}
    else if(length===127){if(buffer.length<10)return undefined;length=Number(buffer.readBigUInt64BE(2));offset=10;}
    const mask=masked?buffer.subarray(offset,offset+4):undefined;if(masked)offset+=4;
    if(buffer.length<offset+length)return undefined;
    const payload=Buffer.from(buffer.subarray(offset,offset+length));
    if(mask)for(let index=0;index<payload.length;index++)payload[index]=payload[index]!^mask[index%4]!;
    return {size:offset+length,opcode,payload};
  }

  return {
    middleware(request,response,next){
      const path=new URL(request.url??'/','http://localhost').pathname;
      if(!active||!/^\/(?:api|jmap|\.well-known)\//.test(path)){next();return;}
      void respond(active,request,response,path).catch(()=>{if(!response.headersSent)response.statusCode=500;response.end();});
    },
    upgrade(request,socket){
      const path=new URL(request.url??'/','http://localhost').pathname,key=request.headers['sec-websocket-key'];
      if(path!=='/jmap/ws'||typeof key!=='string'){socket.destroy();return;}
      const protocol=String(request.headers['sec-websocket-protocol']??'').split(',')[0]!.trim();
      socket.write(['HTTP/1.1 101 Switching Protocols','Upgrade: websocket','Connection: Upgrade',`Sec-WebSocket-Accept: ${createHash('sha1').update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64')}`,...(protocol?[`Sec-WebSocket-Protocol: ${protocol}`]:[]),'',''].join('\r\n'));
      sockets.add(socket);
      const drop=():void=>{sockets.delete(socket);};
      socket.on('close',drop);socket.on('error',drop);
      let pending:Buffer=Buffer.alloc(0);
      socket.on('data',(chunk:Buffer)=>{
        pending=Buffer.concat([pending,chunk]);
        for(let next=readFrame(pending);next;next=readFrame(pending)){
          pending=pending.subarray(next.size);
          if(next.opcode===8){socket.end(frame(8,Buffer.alloc(0)));return;}
          if(next.opcode===9)socket.write(frame(10,next.payload));
          // The client's keepalive is a JSON `ping` object; it is answered in kind.
          if(next.opcode===1&&next.payload.includes('"ping"'))socket.write(frame(1,next.payload));
        }
      });
    },
    stop(){
      for(const socket of sockets)socket.destroy();
      for(const stream of streams)stream.end();
      sockets.clear();streams.clear();active=undefined;
    },
    start(options,given){
      const state:Active={options,world:given,cache:{enabled:true,mailboxes:true,persistLists:true,...options.cache},gates:new Map(),inFlight:0,lastSettled:epoch(),control:undefined as unknown as FixtureControl};
      state.control={
        world:given,requests:[],unknownPaths:new Set(),unknownMethods:new Set(),
        pushCountChange(target,boxId){
          const box=target.boxes.find(item=>item.id===boxId)!;
          target.boxes=target.boxes.map(item=>item===box?{...box,unreadEmails:box.unreadEmails+1,unreadThreads:box.unreadThreads+1}:item);
          target.stateNumber++;target.changes.push({state:target.stateNumber,id:boxId});
          const change=JSON.stringify({'@type':'StateChange',changed:{[target.accountId]:{Mailbox:`b${target.stateNumber}`}}});
          const at=epoch();
          for(const socket of sockets)socket.write(frame(1,Buffer.from(change)));
          for(const stream of streams)stream.write(`data: ${change}\n\n`);
          return at;
        },
        gate(endpoints){
          let open=():void=>undefined;
          const held=new Promise<void>(resolve=>{open=resolve;});
          for(const endpoint of endpoints)state.gates.set(endpoint,held);
          return()=>{for(const endpoint of endpoints)state.gates.delete(endpoint);open();};
        },
        setCache(next){state.cache={...state.cache,...next};},
        async quiet(quietMs,timeoutMs=20_000){
          for(const started=epoch();epoch()-started<timeoutMs;await wait(20))if(state.inFlight===0&&epoch()-state.lastSettled>=quietMs)return true;
          return false;
        },
      };
      active=state;
      return state.control;
    },
  };
}

function inMailbox(filter:unknown):string|undefined {
  if(!filter||typeof filter!=='object')return undefined;
  const value=filter as {inMailbox?:unknown;conditions?:unknown[]};
  if(typeof value.inMailbox==='string')return value.inMailbox;
  for(const condition of value.conditions??[]){const found=inMailbox(condition);if(found)return found;}
  return undefined;
}

// ── The probe ────────────────────────────────────────────────────────────────
// Installed with `page.addInitScript(probe)`: it runs before any page script.
// Its times are `performance.now()` of the page; add `origin` for epoch ms.

export interface Seen {
  /** `performance.now()` when the observer first saw the condition hold. */
  at:number;
  /** The next animation frame after `at`. */
  frame:number;
  /** A task after that frame (the frame has been presented or is being presented). */
  painted:number;
}
export interface FetchSeen {path:string;method:string;start:number;end:number|null;status?:number}
export interface Measure {name:string;start:number;duration:number;detail:unknown}
export interface Probe {
  origin:number;
  fetches:FetchSeen[];
  longTasks:{start:number;duration:number}[];
  dom:{added:number;removed:number;records:number};
  boot:{tree:Promise<Seen|null>;rows:Promise<Seen|null>};
  skew(ms:number):void;
  watch(kind:string,arg:string,timeoutMs?:number):Promise<Seen|null>;
  /** Install the watches, click, and report when each was first seen. */
  click(selector:string,watches:Record<string,[string,string]>,timeoutMs?:number):Promise<{t0:number;sync:number;seen:Record<string,Seen|null>}>;
  /** Resolves once no page `fetch` has been in flight for `quietMs`. */
  idle(quietMs:number,timeoutMs?:number):Promise<boolean>;
  measures():Measure[];
  /** Files the page loaded since `from` (page time): chunks, stylesheets and catalogs, by file name without the hash. */
  assets(from:number):string[];
  snapshot():{longTasks:number;added:number;removed:number;records:number;now:number};
}

export function probe():void {
  const now=():number=>performance.now();
  const escape=(value:string):string=>CSS.escape(value);
  // A page-controlled offset on Date.now only (the identity cache's 120 s rule reads it); performance.now is untouched.
  const realNow=Date.now.bind(Date);let offset=0;
  Date.now=()=>realNow()+offset;
  const fetches:FetchSeen[]=[];let inFlight=0,lastSettled=now();
  const realFetch=window.fetch;
  window.fetch=function(input:RequestInfo|URL,init?:RequestInit):Promise<Response>{
    let seen:FetchSeen|undefined;
    try{
      const url=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url,location.href);
      seen={path:url.pathname,method:(init?.method??(input instanceof Request?input.method:'GET')).toUpperCase(),start:now(),end:null};
      fetches.push(seen);
    }catch{/* an unreadable request is still sent */}
    inFlight++;
    const done=(status?:number):void=>{inFlight--;lastSettled=now();if(seen){seen.end=lastSettled;if(status!==undefined)seen.status=status;}};
    // Always on `window`: the app also calls fetch as a property of its own objects.
    const result=realFetch.call(window,input,init);
    result.then(response=>done(response.status),()=>done());
    return result;
  } as typeof fetch;

  const tests:Record<string,(arg:string)=>boolean>={
    // An attached, laid-out, enabled folder row that is not under a busy container.
    tree:id=>{const row=document.querySelector<HTMLButtonElement>(id?`.sidebar [data-folder-id="${escape(id)}"]`:'.sidebar [data-folder-id]');return !!row&&!row.disabled&&row.getClientRects().length>0&&!row.closest('[aria-busy="true"]');},
    highlight:id=>document.querySelector(`.sidebar [data-folder-id="${escape(id)}"]`)?.classList.contains('sidebar__box--active')===true,
    // A message row of that folder (ids are `<folder>--m<n>`); '' = any message row.
    rows:id=>document.querySelector(id?`[data-email-id^="${escape(id)}--m"]`:'[data-email-id]')!==null,
    ack:()=>document.querySelector('[data-account-picker][aria-busy="true"]')!==null,
    // Settings shows a section with an enabled, laid-out control; with an id, the navigation marks that section current.
    settings:id=>{
      if(id&&!document.querySelector(`[data-settings-entry="${escape(id)}"][aria-current="page"]`))return false;
      for(const control of document.querySelectorAll<HTMLElement>('[data-settings-workspace] [data-settings-section]:not([hidden]) :is(input,select,textarea,button):not(:disabled)'))if(control.getClientRects().length>0)return true;
      return false;
    },
    // `<folder id>|<badge text before>`: the folder's count badge shows something else.
    badge:arg=>{const split=arg.indexOf('|'),badge=document.querySelector(`.sidebar [data-folder-id="${escape(arg.slice(0,split))}"] .sidebar__badge`);return !!badge&&badge.textContent!==arg.slice(split+1);},
  };
  const dom={added:0,removed:0,records:0};
  const waiting=new Set<()=>void>();
  new MutationObserver(records=>{
    for(const record of records){dom.records++;dom.added+=record.addedNodes.length;dom.removed+=record.removedNodes.length;}
    for(const check of [...waiting])check();
  }).observe(document,{subtree:true,childList:true,attributes:true,characterData:true});
  function watch(kind:string,arg:string,timeoutMs=20_000):Promise<Seen|null>{
    return new Promise(resolve=>{
      const test=tests[kind]!;
      let timer=0;
      const check=():void=>{
        let ok=false;try{ok=test(arg);}catch{ok=false;}
        if(!ok)return;
        const at=now();waiting.delete(check);clearTimeout(timer);
        requestAnimationFrame(()=>{const frame=now();const channel=new MessageChannel();channel.port1.onmessage=()=>resolve({at,frame,painted:now()});channel.port2.postMessage(0);});
      };
      waiting.add(check);
      timer=window.setTimeout(()=>{waiting.delete(check);resolve(null);},timeoutMs);
      check();
    });
  }
  const longTasks:{start:number;duration:number}[]=[];
  try{new PerformanceObserver(list=>{for(const item of list.getEntries())longTasks.push({start:item.startTime,duration:item.duration});}).observe({type:'longtask',buffered:true});}catch{/* not supported */}
  const api:Probe={
    origin:performance.timeOrigin,fetches,longTasks,dom,
    boot:{tree:watch('tree','',120_000),rows:watch('rows','',120_000)},
    skew:ms=>{offset+=ms;},
    watch,
    click:async(selector,watches,timeoutMs)=>{
      const element=document.querySelector<HTMLElement>(selector);
      if(!element)throw new Error(`No element for ${selector}`);
      const pending=Object.entries(watches).map(([name,[kind,arg]])=>{
        // A switch can finish without ever painting its optional acknowledgement.
        const deadline=kind==='ack'?Math.min(timeoutMs??2_000,2_000):timeoutMs;
        return watch(kind,arg,deadline).then(seen=>[name,seen] as const);
      });
      const t0=now();element.click();const sync=now()-t0;
      return {t0,sync,seen:Object.fromEntries(await Promise.all(pending))};
    },
    idle:(quietMs,timeoutMs=20_000)=>new Promise(resolve=>{
      const started=now();
      const step=():void=>{
        if(inFlight===0&&now()-lastSettled>=quietMs){resolve(true);return;}
        if(now()-started>timeoutMs){resolve(false);return;}
        setTimeout(step,25);
      };
      step();
    }),
    measures:()=>performance.getEntriesByType('measure').filter(item=>item.name.startsWith('mw:')).map(item=>({name:item.name,start:item.startTime,duration:item.duration,detail:(item as PerformanceMeasure).detail as unknown})),
    assets:from=>performance.getEntriesByType('resource').filter(item=>item.startTime>=from&&item.name.includes('/assets/')).map(item=>item.name.slice(item.name.lastIndexOf('/')+1).replace(/[-.][A-Za-z0-9_-]{8}(?=\.[a-z]+$)/,'')),
    snapshot:()=>({longTasks:longTasks.length,added:dom.added,removed:dom.removed,records:dom.records,now:now()}),
  };
  (window as unknown as {__sidebarProbe:Probe}).__sidebarProbe=api;
}
