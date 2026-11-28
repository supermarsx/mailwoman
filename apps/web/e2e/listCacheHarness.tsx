import {planSmartArchive,SMART_ARCHIVE_DEFAULTS} from '../src/state/smartArchive.ts';
import type {Email,Mailbox} from '../src/api/jmap-types.ts';
import {persistentMailStore} from '../src/offline/persistentMail.ts';
import {preferenceAccount} from '../src/api/accountPreferenceLifecycle.ts';
import {onMount} from 'solid-js';
import {render} from 'solid-js/web';
import {AppContext} from '../src/state/context.ts';
import {createAppState} from '../src/state/store.ts';
import {MessageList} from '../src/components/MessageList.tsx';
import type {Client} from '../src/api/client.ts';
import {CAP_MAIL} from '../src/api/jmap-types.ts';
import {loadSettings} from '../src/api/settings.ts';
import '../src/styles/app.css';
import '../src/theme/themes.css.ts';

const identity={username:'reader@example.test',accountId:'acct1',storageAuthority:new URLSearchParams(location.search).get('source')??'list-cache-fixture-authority'};
const client:Client={
 login:async()=>identity,logout:async()=>{},me:async()=>identity,
 session:async()=>({capabilities:{},accounts:{acct1:{name:'Fixture',isPersonal:true,isReadOnly:false,accountCapabilities:{}}},primaryAccounts:{[CAP_MAIL]:'acct1'},username:identity.username,apiUrl:'/fixture-jmap',downloadUrl:'/d',uploadUrl:'/u',eventSourceUrl:'/e',state:'s'}),
 sanitize:async html=>html,onNetwork:()=>()=>{},
 jmap:async request=>{const response=await fetch('/fixture-jmap',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(request)});return response.json();},
};
const probe=persistentMailStore<{marker:string}>();
Object.assign(window,{listCacheProbe:{planBody:async()=>{
 const owner=preferenceAccount()!;const html='<p>Actual <b>body</b> text</p><script>window.bodyRuleScriptRan=true</script><img src="https://unwanted.invalid/body-rule.png"><iframe src="https://unwanted.invalid/body-rule-frame"></iframe><style>body{background:url(https://unwanted.invalid/body-rule-css)}</style>';
 const message={id:'body-rule',from:[],mailboxIds:{inbox:true},receivedAt:'2026-11-28T10:00:00Z',htmlBody:[{partId:'body',type:'text/html'}],bodyValues:{body:{value:html}}} as unknown as Email;
 const boxes=[{id:'inbox',name:'Inbox',role:'inbox'},{id:'work',name:'Work',role:null}] as Mailbox[];
 const groups=await planSmartArchive([message],boxes,{...SMART_ARCHIVE_DEFAULTS,enabled:true,rules:[{id:'body-rule',enabled:true,accountId:owner.id,storageAuthority:owner.storageAuthority!,bodyContains:'Actual body text',action:'archive',folderId:'work'}]},'sender',owner.id,async()=>{throw new Error('Body rule must resolve without history');},undefined,{storageAuthority:owner.storageAuthority!});
 return groups.map(group=>group.target);
},put:()=>probe.put(preferenceAccount()!,'legacy-fixture-list','mailbox',{marker:'legacy'},{maxBytes:1000000,maxEntries:32}),get:()=>probe.get(preferenceAccount()!,'legacy-fixture-list','mailbox',{maxAgeSeconds:10})}});
render(()=>{
 const app=createAppState(client);
 onMount(()=>{void app.login({username:identity.username,password:'fixture'}).then(()=>loadSettings({refresh:true}));});
 return <AppContext.Provider value={app}><div style={{height:'90vh',width:'600px'}}><button onClick={()=>void app.selectMailbox('inbox')}>Open Inbox</button><button onClick={()=>void loadSettings({refresh:true})}>Refresh cache settings</button><button onClick={()=>app.clearMailCache()}>Clear cached mail</button><MessageList/></div></AppContext.Provider>;
},document.getElementById('root')!);
