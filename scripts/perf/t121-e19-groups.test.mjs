// t121-e19 (plan t121-p6 R0): the Email/get shape without the read-intent header, and the optional
// published-lookup and search-read counters passed through the fixture diagnostics whitelist.
import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareFixtureRequests,EMAIL_GET_PLAIN_GROUP} from './fixture-requests.mjs';
import {nativeReadContract} from './native-read-intent.mjs';
import {campaignOptions} from './http-campaign.mjs';
import {requestInputCounters,requestInputsStatusReport,publishedLookupCounters,requestInputsGroupConsumes} from './request-inputs-experiment.mjs';
import {searchTimingReport,fixtureDiagnosticsReport} from './fixture-clients.mjs';

function users(count=4,messages=50){
 return Array.from({length:count},(_,index)=>({cookie:`mw_session=private-${index}; mw_csrf=csrf-${index}`,csrfToken:`csrf-${index}`,accountId:`acct-${index}`,ownerAccountId:`acct-${index}`,
  messageIds:Array.from({length:messages},(_,n)=>`m-${index}-${n}`),inboxId:`inbox-${index}`,archiveId:`archive-${index}`,trashId:`trash-${index}`,draftsId:`drafts-${index}`,plantedQuarterly:10,attachmentBlobId:`blob-${index}`,attachmentSampleBytes:65536,bodySampleBytes:4096,clientAddress:`198.18.0.${index+1}`}));
}
const profile={kind:'representative',messagesPerPrincipal:50,bodySampleBytes:4096,attachmentSampleBytes:65536,seededMessages:50*4,seedSeconds:1};

test('Email/get-plain is the goal Email/get request without the read-intent header, for every user',()=>{
 const seeded=users(),fixture=prepareFixtureRequests({principals:seeded,clientSimulation:{mode:'fixture-loopback-trusted-proxy',clientCount:seeded.length},engineMode:'native',representative:true,workloadProfile:profile});
 const plain=fixture.groups[EMAIL_GET_PLAIN_GROUP],declared=fixture.groups['goal-shape-Email/get'];
 assert.equal(plain.length,1);assert.equal(plain[0].name,'Email/get');
 const header=nativeReadContract.header;
 for(let sequence=0;sequence<seeded.length;sequence++){
  const a=declared[0].materialize(sequence,{requestCount:1}),b=plain[0].materialize(sequence,{requestCount:1});
  assert.equal(a.headers[header],nativeReadContract.value,'the goal shape is declared');
  assert.equal(Object.hasOwn(b.headers,header),false,'the plain shape is not');
  assert.equal(b.body,a.body);assert.equal(b.path,a.path);assert.equal(b.principalIndex,a.principalIndex);
  assert.equal(b.headers.cookie,a.headers.cookie);assert.equal(b.serializePrincipal,true);
  const {[header]:_,...rest}=a.headers;assert.deepEqual(b.headers,rest);
 }
 assert.deepEqual(campaignOptions({MW_LOAD_FIXTURE_ENDPOINTS:'goal-shape-Email/get,'+EMAIL_GET_PLAIN_GROUP}).endpoints,['goal-shape-Email/get',EMAIL_GET_PLAIN_GROUP]);
 assert.equal(requestInputsGroupConsumes(EMAIL_GET_PLAIN_GROUP),false);
});

test('published lookup counters are optional, whitelisted and strict',()=>{
 const base={mode:'published',processImmutable:true,...Object.fromEntries(requestInputCounters.map(key=>[key,1]))};
 assert.deepEqual(requestInputsStatusReport(base),base);
 const lookups=Object.fromEntries(publishedLookupCounters.map((key,index)=>[key,index]));
 assert.deepEqual(requestInputsStatusReport({...base,publishedLookups:{...lookups,secret:'x'}}),{...base,publishedLookups:lookups});
 assert.equal(JSON.stringify(fixtureDiagnosticsReport({ordinaryRequestInputs:{...base,publishedLookups:{...lookups,secret:'private'}}})).includes('private'),false);
 for(const patch of [{inputsHit:-1},{hintQueued:NaN},{declaredAbsent:undefined}])assert.throws(()=>requestInputsStatusReport({...base,publishedLookups:{...lookups,...patch}}));
 assert.throws(()=>requestInputsStatusReport({...base,publishedLookups:[]}));
});

test('search read timings are optional, whitelisted and strict',()=>{
 const sample={calls:2,failures:0,totalMicros:40,maxMicros:30,bytes:50};
 const phases=Object.fromEntries(['writerLockWait','commit','readerReload','sealedRead','sealedDecode','sealedEncode','sealedWrite','directorySync'].map(name=>[name,sample]));
 const value={scope:'process',enabled:true,phases,writeCategories:null};
 assert.equal('searchReads' in searchTimingReport(value),false);
 const reads={hitSearch:sample,hitDocLoad:{...sample,totalMicros:10}};
 assert.deepEqual(searchTimingReport({...value,searchReads:{...reads,privatePath:'secret'}}).searchReads,reads);
 assert.throws(()=>searchTimingReport({...value,searchReads:{hitSearch:sample}}));
 assert.throws(()=>searchTimingReport({...value,searchReads:{...reads,hitDocLoad:{...sample,calls:-1}}}));
});
