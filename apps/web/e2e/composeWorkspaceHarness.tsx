import {createSignal,onMount,Show,Suspense} from 'solid-js';
import {render} from 'solid-js/web';
import {AppContext} from '../src/state/context.ts';
import {createAppState} from '../src/state/store.ts';
import {Compose} from '../src/components/Compose.tsx';
import {Outbox} from '../src/components/Outbox.tsx';
import {Settings} from '../src/screens/Settings.tsx';
import {createSettingsNavigation} from '../src/screens/Settings/navigation.tsx';
import {makeContactsClient,defaultSeed} from '../src/modules/contacts/mockClient.ts';
import {ToastRegion} from '../src/components/toast/ToastRegion.tsx';
import {CAP_MAIL,type Identity} from '../src/api/jmap-types.ts';
import {apiFetch} from '../src/api/http.ts';
import type {ComposeInitial} from '../src/components/compose/reply.ts';
import '../src/styles/app.css';
import '../src/styles/workspace.css.ts';
import '../src/components/detachedWorkspace.css.ts';
import '../src/theme/themes.css.ts';

const query=new URLSearchParams(location.search),outboxWorkspace=query.has('outbox-workspace');
const identityWorkspace=query.has('identity-workspace');
const fontReply: ComposeInitial | undefined = query.has('font-reply') ? {
  mode: 'reply', to: 'recipient@example.org', cc: '', subject: 'Re: Test',
  bodyHtml: '<p>My reply</p><p>On Tuesday:</p><blockquote><p>Original message</p></blockquote>',
  bodyText: 'My reply\n\nOn Tuesday:\n> Original message',
  inReplyTo: ['original@example.org'], references: [], attachments: [], quotesDecrypted: false,
} : undefined;
const client=makeContactsClient(defaultSeed()),jmap=client.jmap,session=client.session;
const sendAt=new Date(Date.now()+86_400_000).toISOString();
const submissions=[
 {id:'scheduled',emailId:'queued-email',undoStatus:'pending',sendAt,mailwomanDueAt:sendAt,mailwomanHoldSeconds:0},
 {id:'sent',emailId:'old-draft',mailwomanSentEmailId:'sent-email',undoStatus:'final',sendAt,mailwomanHoldSeconds:0},
 {id:'canceled',emailId:'canceled-email',undoStatus:'canceled',sendAt,mailwomanHoldSeconds:0},
];
const subjects:Record<string,string>={'queued-email':'Scheduled report','sent-email':'Delivered report','canceled-email':'Canceled reminder'};
client.login=async()=>({username:'me@example.org',accountId:'acct1',storageAuthority:'compose-fixture-authority'});
client.session=async()=>({...await session(),primaryAccounts:{[CAP_MAIL]:'acct1'}});
client.jmap=async(request,options)=>{
 if(outboxWorkspace&&request.methodCalls.some(([method])=>method==='EmailSubmission/query')){
  return {methodResponses:request.methodCalls.map(([name,,tag])=>{
   const list=tag.endsWith('p')?submissions.slice(0,1):submissions;
   return [name,{accountId:'acct1',state:'s',position:0,total:list.length,ids:list.map(row=>row.id),list},tag];
  }),sessionState:'s'};
 }
 if(outboxWorkspace&&request.methodCalls[0]?.[0]==='Email/get'){
  const [,args,tag]=request.methodCalls[0];
  const ids=args['ids'] as string[];
  return {methodResponses:[['Email/get',{accountId:'acct1',state:'s',notFound:[],list:ids.filter(id=>subjects[id]).map(id=>({
   id,subject:subjects[id],to:[{email:'recipient@example.org'}],cc:[],from:[{email:'me@example.org'}],attachments:[],
   textBody:[{partId:'text'}],htmlBody:[{partId:'html'}],bodyValues:{text:{value:'Plain report'},html:{value:'<table><tr><td><strong>Formatted report</strong></td></tr></table>'}},
  }))},tag]],sessionState:'s'};
 }
 const response=await jmap(request,options);
 for(const call of response.methodResponses){
  if(identityWorkspace&&call[0]==='Identity/get'){
   const profiles=await apiFetch('/api/account/identities',{cache:'no-store'});
   const {identities}=await profiles.json() as {identities:Identity[]};
   call[1]={accountId:'acct1',state:'s',notFound:[],list:identities};
   continue;
  }
  if(call[0]==='Identity/get')call[1]={accountId:'acct1',state:'s',notFound:[],list:[{id:'identity',name:'Sender',email:'me@example.org',replyTo:null,sentMailboxId:null,signatureText:'Mailwoman Team\nteam@example.org',signatureHtml:'<p><strong>Mailwoman Team</strong><br>team@example.org</p>',signatureFormat:'html'},{id:'work',name:'Work',email:'work@example.org',replyTo:null,sentMailboxId:null,signatureText:'Work Team',signatureHtml:null,signatureFormat:'plain'}]};
  if(call[0]==='Mailbox/get')call[1]={accountId:'acct1',state:'s',notFound:[],list:[{id:'inbox',name:'Inbox',role:'inbox',parentId:null,sortOrder:0,totalEmails:0,unreadEmails:0}]};
  if(call[0]==='Email/query')call[1]={accountId:'acct1',queryState:'q',position:0,total:0,ids:[]};
  if(call[0]==='Email/get')call[1]={accountId:'acct1',state:'s',notFound:[],list:[]};
 }
 return response;
};
render(()=>{
 const app=createAppState(client),[ready,setReady]=createSignal(false);
 onMount(()=>{void app.login({username:'me@example.org',password:'fixture'}).then(async()=>{await app.loadIdentities();setReady(true);});});
 return <AppContext.Provider value={app}><Show when={ready()}><Show when={query.has('settings-workspace')} fallback={outboxWorkspace?<Suspense fallback={<p data-testid="outbox-pane-loading">Loading</p>}><Outbox/></Suspense>:<Compose {...(fontReply ? {initial:fontReply} : {})} onClose={()=>{}}/>}>
  <section class="workspace-pane" data-testid="settings-workspace-pane"><div class="detached-workspace__home"><div class="detached-workspace__portal"><Settings embedded navigation={createSettingsNavigation({section:identityWorkspace?'identities':'appearance'})} onClose={()=>{}}/></div></div></section>
 </Show></Show><ToastRegion/></AppContext.Provider>;
},document.getElementById('root')!);
