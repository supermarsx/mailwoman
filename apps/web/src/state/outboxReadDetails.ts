import type {Client} from '../api/client.ts';
import {CAP_CORE,CAP_MAIL,CAP_SUBMISSION,type EmailAddress,type EmailSubmission,type EmailSubmissionGetResponse,type EmailSubmissionQueryResponse,type Id} from '../api/jmap-types.ts';
import {outboxPendingPage} from '../api/jmap.ts';
import {request,responseFor} from '../api/jmapWire.ts';
import type {OutboxMessage} from './slices/outbox.ts';

/** Continue a live queue query beyond the first page, retaining its original filter. */
export async function readMoreOutboxSubmissions(
  client:Pick<Client,'jmap'>,accountId:Id,limit:number,includeInFlight:boolean,
  firstPage:EmailSubmissionQueryResponse,submissions:Map<Id,EmailSubmission>,
):Promise<void> {
  const seenIds=new Set<Id>();
  let position=0;
  let page:EmailSubmissionQueryResponse|undefined=firstPage;
  while(page) {
    const next=page.position+page.ids.length;
    if(!Number.isSafeInteger(next)||next<=position||!page.ids.some(id=>!seenIds.has(id))||
      (page.total===undefined?page.ids.length<limit:next>=page.total))return;
    page.ids.forEach(id=>seenIds.add(id));
    position=next;
    const response=await client.jmap(outboxPendingPage(accountId,limit,position,includeInFlight));
    const pending=response.methodResponses.find(call=>call[2]==='gp'&&call[0]==='EmailSubmission/get');
    if(!pending) { responseFor<EmailSubmissionGetResponse>(response,'gp'); return; }
    for(const row of (pending[1] as unknown as EmailSubmissionGetResponse).list)submissions.set(row.id,row);
    page=response.methodResponses.find(call=>call[2]==='qp'&&call[0]==='EmailSubmission/query')?.[1] as unknown as EmailSubmissionQueryResponse|undefined;
  }
}

/** Recheck previously visible submissions that have fallen outside the latest page. */
export async function resolveMissingOutbox(client:Pick<Client,'jmap'>,accountId:Id,ids:Id[]) {
  const detail=await client.jmap(request([CAP_CORE,CAP_MAIL,CAP_SUBMISSION],[[
    'EmailSubmission/get',{accountId,ids},'finished',
  ]]));
  const confirmed=responseFor<EmailSubmissionGetResponse>(detail,'finished');
  if(confirmed.accountId!==accountId)throw new Error('Outbox account changed');
  const requested=new Set(ids);
  return confirmed.list.filter(row=>requested.has(row.id));
}

/** Hydrate the subject and recipients after the submission list is available. */
export async function readOutboxMessages(client:Pick<Client,'jmap'>,accountId:Id,emailIds:Id[],previous:Record<Id,OutboxMessage>):Promise<Record<Id,OutboxMessage>> {
  const ids=[...new Set(emailIds)];
  const messages:Record<Id,OutboxMessage>={};
  for(let offset=0;offset<ids.length;offset+=100) {
    const batch=ids.slice(offset,offset+100);
    try {
      const response=await client.jmap(request([CAP_CORE,CAP_MAIL],[[
        'Email/get',{accountId,ids:batch,properties:['id','subject','to']},'e',
      ]]));
      const {list}=responseFor<{list?:{id:Id;subject?:string|null;to?:EmailAddress[]|null}[]}>(response,'e');
      for(const row of list??[])messages[row.id]={subject:row.subject??null,to:row.to??[]};
    } catch {
      for(const id of batch)if(previous[id])messages[id]=previous[id];
    }
  }
  return messages;
}
