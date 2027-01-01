import {createSignal} from 'solid-js';
import {observeSettingsOutcome,settings,settingsConfirmed} from '../api/settings.ts';
import type {Client} from '../api/client.ts';
import {isMailbox,listMailbox,parseRecipients,responseFor} from '../api/jmap.ts';
import type {EmailAddress,EmailGetResponse,EmailQueryResponse} from '../api/jmap-types.ts';

export const recipientAutocompleteEnabled=()=>settings()['mail.compose.recipientAutocomplete']?.value!==false;
export const sentSuggestionsEnabled=()=>settingsConfirmed()&&recipientAutocompleteEnabled()
  &&settings()['mail.compose.suggestSentRecipients']?.value!==false;

// Sent is the durable source. Keep a bounded, session-only address cache.
const LIMIT=256;
function unique(...groups:{entries:Iterable<EmailAddress>;cached?:boolean}[]):EmailAddress[]{
  const people=new Map<string,EmailAddress>();
  for(const {entries,cached} of groups){
    for(const entry of entries){
      const email=cached?entry.email:entry?.email?.trim();
      if(!email)continue;
      const key=email.toLowerCase();
      const previous=people.get(key);
      // Repeated recipients in long threads need no further validation or
      // name cleanup unless an older message can supply a missing name.
      if(previous?.name)continue;
      if(!cached&&previous?.email!==email&&!isMailbox(email))continue;
      const name=cached?entry.name:entry.name?.replace(/[\p{Cc}\p{Cf}]/gu,' ').trim().slice(0,200)||null;
      if(!previous)people.set(key,{name,email});
      else if(name)previous.name=name;
      if(people.size>=LIMIT)return [...people.values()];
    }
  }
  return [...people.values()];
}

export function createSentRecipients(client:Client){
  const [people,setPeople]=createSignal<EmailAddress[]>([],{
    // Do not rerun active composers' suggestion ranking on unchanged refreshes.
    equals:(a,b)=>a.length===b.length&&a.every((p,i)=>p.email===b[i]!.email&&p.name===b[i]!.name),
  });
  let pending:{controller:AbortController;done:Promise<void>}|undefined;
  let nextRead=0;
  let folder:string|undefined;
  let recent:EmailAddress[]=[];
  let unwatch:(()=>void)|undefined;
  function allowed(){
    if(!sentSuggestionsEnabled())return false;
    // A policy can change while every compose window is closed.
    unwatch??=observeSettingsOutcome(()=>{if(!sentSuggestionsEnabled())clear();});
    return true;
  }
  function clear(){
    unwatch?.();
    unwatch=undefined;
    pending?.controller.abort();
    pending=undefined;
    nextRead=0;
    folder=undefined;
    recent=[];
    setPeople([]);
  }
  function remember(addresses:EmailAddress[]){
    if(!allowed())return;
    recent=unique({entries:addresses},{entries:recent,cached:true});
    setPeople(previous=>unique({entries:recent,cached:true},{entries:previous,cached:true}));
  }
  function load(account:string,mailbox:string):Promise<void>{
    if(!allowed())return Promise.resolve();
    const key=JSON.stringify([account,mailbox]);
    if(folder!==undefined&&key!==folder){clear();if(!allowed())return Promise.resolve();}
    folder=key;
    if(pending)return pending.done;
    // Direct submissions take precedence and may already fill every slot.
    if(recent.length===LIMIT||Date.now()<nextRead)return Promise.resolve();
    const controller=new AbortController();
    const done=read(account,mailbox,controller).finally(()=>{
      if(pending?.controller===controller)pending=undefined;
    });
    pending={controller,done};
    return done;
  }
  async function read(account:string,mailbox:string,controller:AbortController){
    try{
      const request=listMailbox(account,mailbox,100,{calculateTotal:false});
      request.methodCalls[1]![1]['properties']=['id','to','cc','bcc','keywords'];
      const result=await client.jmap(request,{signal:controller.signal,pace:'background'});
      if(controller.signal.aborted)return;
      if(!sentSuggestionsEnabled()){clear();return;}
      const query=responseFor<EmailQueryResponse>(result,'q');
      const page=responseFor<EmailGetResponse>(result,'g');
      if(query.accountId!==account||page.accountId!==account){nextRead=Date.now()+10_000;return;}
      const byId=new Map(page.list.map(row=>[row.id,row]));
      // Email/get is not required to preserve Email/query order.
      function* recipients(){
        for(const id of query.ids){
          const row=byId.get(id);
          if(!row||row.keywords?.['$draft'])continue;
          yield* row.to??[];
          yield* row.cc??[];
          yield* row.bcc??[];
        }
      }
      const next=unique({entries:recent,cached:true},{entries:recipients()});
      nextRead=Date.now()+60_000;
      setPeople(next);
    }catch{
      // Contact completion and sending must work without access to Sent.
      if(!controller.signal.aborted)nextRead=Date.now()+10_000;
    }
  }
  function submitted(addresses:string|null){
    pending?.controller.abort();
    pending=undefined;
    nextRead=0;
    if(addresses)remember(parseRecipients(addresses));
  }
  return {people,load,remember,clear,submitted};
}
