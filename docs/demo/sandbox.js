/* A same-page fixture transport for the unmodified Mailwoman production bundle.
   No server credentials, delivery, provider connections or admin writes. */
(() => {
  'use strict';
  const base = new URL('./', document.currentScript.src).pathname.replace(/\/$/, '');
  const isAdmin = document.querySelector('meta[name="mw-console"]') !== null;
  const bundlerFetch = window.fetch.bind(window);
  const scope = location.origin + base;
  window.__MW_BASE__ = base;

  // API work must remain in this page, not in background/shared network workers.
  Object.defineProperty(window, 'SharedWorker', { value: undefined, configurable: true });
  Object.defineProperty(window, 'BroadcastChannel', { value: undefined, configurable: true });
  Object.defineProperty(window, 'WebSocket', { value: undefined, configurable: true });
  // The actual client can show its ordinary connected layout without a live SSE server.
  class DemoEventSource extends EventTarget {
    readyState = 0;
    constructor(url) {
      super();
      if (new URL(url, location.href).pathname !== base + '/jmap/eventsource') throw new TypeError('Demo stream unavailable');
      queueMicrotask(() => { if (this.readyState !== 0) return; this.readyState=1; this.onopen?.(new Event('open')); });
    }
    close() { this.readyState=2; }
  }
  Object.defineProperty(window, 'EventSource', { value: DemoEventSource, configurable: true });
  // Keep the product’s ordinary foreground workers, but prevent offline replay registration.
  if ('serviceWorker' in Navigator.prototype) Reflect.deleteProperty(Navigator.prototype, 'serviceWorker');


  const accountId = 'mailwoman-demo';
  const identity = { username: 'alex@studio.example.org', accountId, storageAuthority: 'mailwoman-demo-sandbox-v1' };
  const displayName = 'Alex Morgan';
  const core = 'urn:ietf:params:jmap:core', mail = 'urn:ietf:params:jmap:mail';
  const domains = ['studio.example.org', 'archive.example.org'].map((name, i) => ({
    name, enabled: true, preferred: i === 0, upstream: {}, settings: {}, allowlist: [],
    blocklist: [], aliases: [], hosts: [], updatedAt: 1796896800, mode: 'proxy',
    mappingEtag: '"demo-map"', preferenceEtag: '"demo-preference"',
    overview: { connectedAccounts: i === 0 ? 3 : 1 },
  }));
  const names = [['Alex Morgan', identity.username], ['Priya Raman', 'priya@studio.example.org'],
    ['Nadia Haddad', 'nadia@studio.example.org'], ['Jordan Ellis', 'jordan@archive.example.org']];
  const users = names.map(([name, username], index) => ({
    accountId: index ? 'demo-user-' + index : accountId, username, displayName: name,
    domain: username.split('@')[1], status: 'active', lastSigninAt: 1796896800 - index * 3600,
    quota: { bytesLimit: 2147483648, msgLimit: 10000 },
    flags: { disabled: false, zeroAccess: false, forcePasswordChange: false, remoteCacheWipe: false },
  }));

  const letters = [
    ['Priya Raman', 'priya@studio.example.org', 'Spring catalogue: print proof', 'Hi Alex,\n\nThe updated cover proof is ready. Could you check how the blue looks on the uncoated stock before Thursday?\n\nIf page 3 still feels too dark, I can send another proof before we commit to the print run.\n\nThanks,\nPriya', 'inbox', false],
    ['Nadia Haddad', 'nadia@studio.example.org', 'Venue options for the launch evening', 'Hi Alex,\n\nThe Long Gallery can hold 120 guests, and the Garden Room can hold 80. The Long Gallery is available on both dates.\n\nCan we decide after the walkthrough on Wednesday?\n\nNadia', 'inbox', false],
    ['City Library', 'library@example.org', 'A reading list for spring', 'Our spring list is ready: twelve new titles, a poetry evening and an April reading group. Drop by the library desk for the printed list.', 'inbox', false],
    ['Jordan Ellis', 'jordan@archive.example.org', 'Thursday agenda · room change', 'We’re in meeting room 4 this week. We’ll cover the catalogue, launch evening and copy for the new site. Please add any other items by Wednesday.', 'inbox', true],
    ['Fernhill Print', 'billing@example.org', 'Invoice 2026-031', 'Hello Alex,\n\nYour proofing invoice is ready for review. The invoice covers two colour proofs and a paper stock sample.\n\nThanks,\nFernhill Print', 'inbox', true],
    ['Mei Lindqvist', 'mei@example.org', 'April team offsite', 'Let’s keep the morning for planning and take a longer lunch together. I’ve pencilled in 17 April.', 'archive', true],
    ['Alex Morgan', identity.username, 'Re: Website copy review', 'Thanks for the notes. I’ll send the revised About page on Monday.', 'sent', true],
    ['Priya Raman', 'priya@studio.example.org', 'Production checklist', 'Here are the timings for the next print run. Please file this alongside the budget notes.', 'projects', true],
  ];
  const messages = new Map(letters.map(([name, email, subject, body, folder, seen], i) => {
    const id = 'msg-' + (i + 1);
    const at = new Date(Date.UTC(2026, 11, 10, 10, 0) - i * 1200000).toISOString();
    const part = { partId: 'text', blobId: 'blob-' + id, type: 'text/plain', size: body.length, charset: 'utf-8' };
    return [id, {
      id, threadId: 'thread-' + id, blobId: 'blob-' + id, mailboxIds: { [folder]: true },
      subject, from: [{ name, email }], to: [{ name: displayName, email: identity.username }],
      cc: [], bcc: [], replyTo: [], sender: [{ name, email }], sentAt: at, receivedAt: at,
      messageId: [id + '@studio.example.org'], inReplyTo: [], references: [], preview: body.replace(/\s+/g,' '),
      keywords: seen ? { '$seen': true } : {}, hasAttachment: false, attachments: [], size: body.length + 380,
      bodyStructure: part, textBody: [part], htmlBody: [],
      bodyValues: { text: { value: body, isEncodingProblem: false, isTruncated: false } },
    }];
  }));
  const folderRoles = [['inbox','Inbox'],['drafts','Drafts'],['sent','Sent'],['archive','Archive'],['junk','Spam'],['trash','Trash'],['projects','Projects']];
  const rights = { mayReadItems:true,mayAddItems:false,mayRemoveItems:true,maySetSeen:true,maySetKeywords:true,
    mayCreateChild:false,mayRename:false,mayDelete:false,maySubmit:false,mayAdmin:false };
  const mailboxList = () => folderRoles.map(([id, name], sortOrder) => {
    const rows = [...messages.values()].filter((m) => m.mailboxIds[id]);
    const unread = rows.filter((m) => !m.keywords.$seen).length;
    return { id,name,sortOrder,parentId:null,role:id === 'projects' ? null : id,isSubscribed:true,myRights:rights,
      totalEmails:rows.length,unreadEmails:unread,totalThreads:rows.length,unreadThreads:unread };
  });
  const session = {
    capabilities: { [core]: { maxSizeUpload:0,maxConcurrentUpload:1,maxSizeRequest:1000000,maxConcurrentRequests:4,
      maxCallsInRequest:32,maxObjectsInGet:500,maxObjectsInSet:50,collationAlgorithms:[] }, [mail]:{} },
    accounts:{ [accountId]:{ name:identity.username,isPersonal:true,isReadOnly:false,
      accountCapabilities:{ [mail]:{ maxMailboxesPerEmail:null,maxMailboxDepth:null,maxSizeMailboxName:255,
        maxSizeAttachmentsPerEmail:0,emailQuerySortOptions:['receivedAt','sentAt','subject','from','size'],
        mayCreateTopLevelMailbox:false } } } },
    primaryAccounts:{ [mail]:accountId }, username:identity.username,state:'demo-session',
    apiUrl:scope+'/jmap/api',downloadUrl:scope+'/jmap/download/{accountId}/{blobId}/{name}?accept={type}',
    uploadUrl:scope+'/jmap/upload/{accountId}',eventSourceUrl:scope+'/jmap/eventsource',
  };

  let generation = 1;
  let preferences = {};
  let adminPreferences = {};
  let signedOut = false;
  const version = document.querySelector('meta[name="mw-demo-version"]')?.content ?? 'Demo';
  const settings = { settings: Object.fromEntries(Object.entries({
    'mail.cache.enabled':false, 'mail.cache.persistLists':false, 'mail.cache.preloadMessages':false,
    'mail.cache.deltaUpdates':false, 'realtime.actions.preferWebSocket':false,
  }).map(([key,value]) => [key,{value,source:'user',locked:false}])) };
  const pub = { brandName:'Mailwoman',theme:'',accent:'',loginNotice:null,usernameDomainHint:null };
  const caps = ['dashboard.read','users.read','domains.read','security.read','audit.read'];
  const dashboard = {
    server:{ version,buildSha:null,mode:'proxy',uptimeSecs:79540,basePath:base,startedAt:1796817260 },
    counts:{ provisionedUsers:4,accountsSignedIn24h:3,accountsSignedIn7d:4,domains:2,
      domainsWithUpstream:1,domainsDisabled:0,activeSessions:3,activeAdminSessions:1 },
    security:{failedLogins24h:{webmail:2,admin:0},activeBlocks:0,allowlists:{admin:'off',webmail:'off'},
      trustedProxiesConfigured:false,forwardedFromUntrustedPeer24h:0},
    storage:{dbBytes:12582912,walBytes:0,searchIndexBytes:null,dataVolume:null},health:null,
    traffic:{windowMins:60,series:[18,36,21,54,30,44].map((requests,i) => ({
      t:1796896800+i*600,requests,errors5xx:0,p50Ms:12+i,p95Ms:35+i*2,p99Ms:53+i*2,
    }))},
    recentAudit:[],blockedAccounts:{total:0,byDomain:[]},warnings:[],
    checklist:[{id:'domain-exists',done:true,href:base+'/admin/#/domains'},
      {id:'domain-upstream',done:true,href:base+'/admin/#/domains'},
      {id:'preferred-domain',done:true,href:base+'/admin/#/domains',optional:true}],
  };

  function filterMessage(m,f) {
    if (!f) return true;
    if (f.operator === 'AND') return (f.conditions ?? []).every((x) => filterMessage(m,x));
    if (f.operator === 'OR') return (f.conditions ?? []).some((x) => filterMessage(m,x));
    if (f.operator === 'NOT') return !(f.conditions ?? []).some((x) => filterMessage(m,x));
    if (f.inMailbox && !m.mailboxIds[f.inMailbox]) return false;
    if (f.inMailboxOtherThan && !Object.keys(m.mailboxIds).some((k)=>!f.inMailboxOtherThan.includes(k))) return false;
    if (f.hasKeyword && !m.keywords[f.hasKeyword]) return false;
    if (f.notKeyword && m.keywords[f.notKeyword]) return false;
    const contains = (part,value) => String(part).toLowerCase().includes(String(value).toLowerCase());
    return (!f.text || contains([m.subject,m.preview,m.from[0].name,m.from[0].email].join(' '),f.text)) &&
      (!f.subject || contains(m.subject,f.subject)) && (!f.from || contains(m.from[0].name+' '+m.from[0].email,f.from)) &&
      (!f.to || contains(identity.username,f.to));
  }
  function patch(target, updates, allowed) {
    if (!updates || typeof updates!=='object' || Object.keys(updates).some((key) => !allowed.has(key) || !/^[a-zA-Z0-9_$-]+$/.test(key))) return false;
    for (const [key,value] of Object.entries(updates)) { if(value===true)target[key]=true; else delete target[key]; }
    return true;
  }
  const keywords = new Set(['$seen','$flagged','$answered','$draft','$forwarded','$junk','$notjunk']);
  const folderIds = new Set(folderRoles.map(([id])=>id));
  function jmap(input) {
    if (!Array.isArray(input?.methodCalls)) return { methodResponses:[],sessionState:'demo-session' };
    const responses = [];
    const byTag = new Map();
    for (const [name,args,tag] of input.methodCalls) {
      const current = 'd'+generation;
      const common = { accountId,state:current,notFound:[] };
      let data, responseName=name;
      const ids = args['#ids'] ? byTag.get(args['#ids'].resultOf)?.ids : args.ids;
      if(name==='Mailbox/get') data={ ...common,list:mailboxList().filter((x)=>!ids||ids.includes(x.id)) };
      else if(name==='Email/query') {
        const rows=[...messages.values()].filter((m)=>filterMessage(m,args.filter));
        const first=args.sort?.[0];
        if(first) rows.sort((a,b)=>String(a[first.property]??'').localeCompare(String(b[first.property]??''))*(first.isAscending===false?-1:1));
        const position=Math.max(0,Number(args.position??0));
        data={ accountId,queryState:current,canCalculateChanges:false,position,ids:rows.slice(position,position+Number(args.limit??100)).map(m=>m.id),total:rows.length };
      } else if(name==='Email/get') data={ ...common,list:[...messages.values()].filter((m)=>!ids||ids.includes(m.id)) };
      else if(name==='Thread/get') data={ ...common,list:[...messages.values()].filter((m)=>!ids||ids.includes(m.threadId)).map((m)=>({id:m.threadId,emailIds:[m.id]})) };
      else if(name==='Identity/get') data={...common,list:[{id:'demo-identity',name:displayName,email:identity.username,replyTo:null,bcc:[],textSignature:'',htmlSignature:'',mayDelete:false}]};
      else if(name==='Email/set') {
        const updated={},notUpdated={};
        for(const [id,changes] of Object.entries(args.update??{})){
          const m=messages.get(id);
          const modified=structuredClone(m??{});
          let valid=!!m;
          for(const [key,value] of Object.entries(changes)){
            const [group,sub,...rest]=key.split('/');
            const allowed=group==='keywords'?keywords:group==='mailboxIds'?folderIds:null;
            if(!allowed||rest.length){valid=false;break;}
            if(sub===undefined){modified[group]={};valid=valid&&patch(modified[group],value,allowed);}
            else valid=valid&&patch(modified[group],{[sub]:value},allowed);
          }
          if(valid&&Object.keys(modified.mailboxIds).length){messages.set(id,modified);updated[id]=null;}
          else notUpdated[id]={type:'forbidden',description:'This demo supports read, flag, and folder moves only.'};
        }
        const refused=(list)=>Object.fromEntries(list.map((id)=>[id,{type:'forbidden',description:'This operation is disabled in the demo.'}]));
        if(Object.keys(updated).length)generation++;
        data={accountId,oldState:current,newState:'d'+generation,updated,notUpdated,
          notCreated:refused(Object.keys(args.create??{})),notDestroyed:refused(args.destroy??[])};
      } else if(name.endsWith('/queryChanges')) { responseName='error';data={type:'cannotCalculateChanges'}; }
      else if(name.endsWith('/changes')) data={accountId,oldState:args.sinceState,newState:current,hasMoreChanges:false,created:[],updated:[...messages.keys()],destroyed:[]};
      else if(name.endsWith('/query')) data={accountId,queryState:current,canCalculateChanges:false,position:0,total:0,ids:[]};
      else if(name.endsWith('/get')) data={...common,list:[]};
      else {responseName='error';data={type:'forbidden',description:'Sending and server changes are disabled in this demo.'};}
      byTag.set(tag,data);
      responses.push([responseName,data,tag]);
    }
    return { methodResponses:responses,sessionState:'demo-session' };
  }

  const json = (body,status=200,headers={}) => new Response(JSON.stringify(body),{status,headers:{
    'content-type':'application/json','cache-control':'no-store',...headers,
  }});
  const notFound = () => json({error:'Not available in the demo'},404);
  const denied = () => json({error:'This action is disabled in the public demo'},403);
  const empty = () => new Response(null,{status:204});
  const readPublic = {
    '/api/public-config':pub, '/api/cookies/config':{enabled:false}, '/api/version':{version},
    '/api/features':{}, '/api/policy':{maxSecurityFloor:null,capturePolicy:'off'},
  };
  const readMail = {
    '/api/me':identity, '/jmap/session':session, '/.well-known/jmap':session,
    '/api/settings':settings, '/api/account/appearance':{}, '/api/account/notifications':{
      enabled:false, rules:[], presentation:{}, quietHours:{enabled:false}, pushAllowed:false, persistentStorageAllowed:false,
    },
    '/api/accounts':{primary:{accountId,address:identity.username,storageAuthority:identity.storageAuthority},
      accounts:[],primaryMailbox:null,policy:{enabled:false,maxAccounts:0,supportedAuthentication:[]}},
    '/api/account/focused-senders':{senders:[]}, '/api/account/drafts':{drafts:[]},
    '/api/ui-plugins':{plugins:[]}, '/api/privacy/restriction':{restricted:false},
  };
  const readAdmin = {
    '/admin/session':{username:'demo-administrator'}, '/admin/me':{username:'demo-administrator',
      displayName:'Demo administrator',roles:['Viewer'],capabilities:caps,unscopedCapabilities:caps,
      domainScope:null,totpEnrolled:false},
    '/admin/dashboard':dashboard, '/admin/users':users, '/admin/domains':domains,
    '/admin/domains/status':{mode:'proxy',blockedAccounts:{total:0,byDomain:[]},upstreamChoices:[]},
    '/admin/audit':[], '/admin/branding':{},
    '/admin/security/dashboard':{
      generatedAt:Math.floor(Date.now()/1000),
      factors:{adminsWithoutFactor:0,staleApiKeys:0,environmentAdminLoginEnabled:false,
        knownAccounts:4,withFactor:3,totp:2,passkey:1,both:0,withoutFactorRequired:0,requiredGlobally:true,requiredDomains:1},
      signins:{failed24h:2,blocked24h:0,failed7d:6,blocked7d:1,hourly:[],daily:[],
        topSources:[],topCountries:[],sourcesMasked:true,geoipReady:false},
      protection:{protectionEnforced24h:1,protectionObserved24h:4,activeLocks:0,activeAdminLocks:0,activeBans:0},
      admins:{activeSessions:1,adminsSignedIn:1,recentSignins:[],sourcesMasked:true},
      audit:{recent:[]},
      posture:{checks:5,warnings:0,https:'pass',hsts:'pass',secureCookies:'pass',csrf:'pass',adminFactors:'pass',geoipReady:false,analyticsTag:false},
    },
    '/admin/security-policy':{
      minTls:'1.3', require2fa:true, argon2MCost:65536,argon2TCost:3,argon2PCost:1,
      capturePolicy:'off',maxSecurityFloor:null,dlpRulesJson:'[]',envDlpRules:[],pinnedByEnv:[],
    },
  };
  const staticAsset = /^\/(?:assets|fonts|themes|icons|pdfjs)\//;

  window.fetch = async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : input, location.href);
    const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();
    if(url.origin!==location.origin||!url.pathname.startsWith(base+'/')) return denied();
    const path = url.pathname.slice(base.length);
    if((method==='GET'||method==='HEAD')&&
      (staticAsset.test(path)||['/software-bom.frontend.json','/pdf.worker.mjs'].includes(path))) {
      return bundlerFetch(input,{...init,credentials:'omit'});
    }
    const body = async () => {
      try { return init?.body == null && input instanceof Request
        ? await input.clone().json() : JSON.parse(init?.body ?? 'null'); } catch { return null; }
    };
    if(path==='/api/observability/client-errors/policy') return json({enabled:false});
    if (method==='GET' && Object.hasOwn(readPublic,path)) return json(readPublic[path]);
    if (path==='/api/bootstrap'&&method==='GET') return notFound(); // use normal individual API reads
    if (path===(isAdmin?'/admin/logout':'/api/logout')&&method==='POST') {signedOut=true;return empty();}
    if (signedOut) return json({error:'Reload the page to reopen the demo'},401);
    if(isAdmin) {
      if(path==='/admin/me/preferences'&&(method==='GET'||method==='PUT')){
        if(method==='PUT')adminPreferences=(await body())??{};return json(adminPreferences,200,{etag:'"demo-admin-prefs"'});
      }
      if(method!=='GET')return denied();
      const now = Math.floor(Date.now()/1000);
      if(path==='/admin/session'||path==='/admin/session/status')return json({username:'demo-administrator',
        idleTimeoutSeconds:1800,absoluteTimeoutSeconds:28800,signedInAt:now-600,
        idleExpiresAt:now+1800,absoluteExpiresAt:now+28200,expiresAt:now+1800,serverNow:now});
      if(path==='/admin/metrics/history'){
        const to=Number(url.searchParams.get('to'))||now,from=Number(url.searchParams.get('from'))||to-3600;
        const bucketSeconds=Math.max(60,Math.floor((to-from)/12));
        return json({from,to,bucketSeconds,series:Array.from({length:12},(_,i)=>({t:from+i*bucketSeconds,
          requests:23+(i*19)%53,errors5xx:0,p50Ms:12+i,p95Ms:35+i*2,p99Ms:53+i*2,coverage:'complete'})),
          coverage:{observedSeconds:to-from,requestedSeconds:to-from,gaps:[]},
          policy:{defaultRangeSeconds:3600,maxRangeSeconds:2592000,retentionDays:30},
          scope:'server',timing:'response-ready'});
      }
      if(path==='/admin/users/table'){
        const q=(url.searchParams.get('q')??'').toLowerCase();
        const filtered=users.filter((user)=>(user.displayName+' '+user.username).toLowerCase().includes(q));
        const offset=Math.max(0,Number(url.searchParams.get('offset'))||0),limit=Math.max(1,Math.min(100,Number(url.searchParams.get('limit'))||50));
        return json({rows:filtered.slice(offset,offset+limit).map((u,i)=>({...u,loginAddress:u.username,
          directoryAddress:u.username,legacyBinding:false,state:u.status,deletedAt:null,lastSeenAt:u.lastSigninAt,
          createdAt:1795190400,twoFactor:i%2?'totp':'passkey',twoFactorMethods:[i%2?'totp':'passkey'],
          adminRole:null,profile:null,linkedMailboxes:0})),total:filtered.length,unfilteredTotal:users.length,offset,limit,
          facets:{domains:domains.map(d=>d.name),roles:[],profiles:[]}});
      }
      if(Object.hasOwn(readAdmin,path))return json(readAdmin[path]);
      if(path.startsWith('/admin/domains/')) {
        const row=domains.find((d)=>d.name===decodeURIComponent(path.slice('/admin/domains/'.length)));
        if(row)return json(row,200,{etag:'"demo-domain"'});
      }
      return notFound();
    }
    if(path==='/api/account/session/activity'&&method==='POST')return empty();
    if(path==='/api/mail/status'&&method==='POST')return json({accountId,upstream:false});
    if(path==='/api/mail/refresh'&&method==='POST')return json({accountId,updated:0});

    if(path==='/jmap/api'&&method==='POST')return json(jmap(await body()));
    if(path==='/api/account/preferences'&&(method==='GET'||method==='PUT')){
      if(method==='PUT')preferences=(await body())?.preferences??{};return json({version:1,preferences},200,{etag:'"demo-prefs"'});
    }
    if(method==='GET'&&Object.hasOwn(readMail,path))return json(readMail[path]);
    if(method==='GET')return notFound();
    return denied();
  };
})();
