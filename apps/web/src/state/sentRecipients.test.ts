import {clearSettings,loadSettings} from '../api/settings.ts';
import {beforeEach,afterEach,expect,it,vi} from 'vitest';
import type {Client} from '../api/client.ts';
import type {JmapResponse} from '../api/jmap-types.ts';
import {createSentRecipients} from './sentRecipients.ts';

const result=(accountId='a'):JmapResponse=>({sessionState:'s',methodResponses:[
  ['Email/query',{accountId,ids:['draft','new','old']},'q'],
  ['Email/get',{accountId,list:[
    {id:'old',to:[{email:'JANE@example.org',name:'Old'},{email:'invalid'}],bcc:[{email:'private@example.org'}]},
    {id:'new',to:[{email:'jane@example.org',name:'Jane'}],cc:[{email:'work@example.org'}]},
    {id:'draft',keywords:{$draft:true},to:[{email:'draft@example.org'}]},
  ]},'g'],
]});

it('loads recent headers once, preserves query order and learns direct sends during a read',async()=>{
  const jmap=vi.fn<Client['jmap']>().mockResolvedValue(result());
  const history=createSentRecipients({jmap} as unknown as Client);
  const pending=history.load('a','sent-id');
  history.remember([{email:'fresh@example.org',name:null}]);
  await Promise.all([pending,history.load('a','sent-id')]);
  await history.load('a','sent-id');
  expect(jmap).toHaveBeenCalledTimes(1);
  const request=jmap.mock.calls[0]![0];
  expect(request.methodCalls[0]![1]).toMatchObject({filter:{inMailbox:'sent-id'},limit:100,calculateTotal:false});
  expect(request.methodCalls[1]![1]['properties']).toEqual(['id','to','cc','bcc','keywords']);
  expect(history.people().map(p=>p.email)).toEqual(['fresh@example.org','jane@example.org','work@example.org','private@example.org']);
  expect(history.people()[1]?.name).toBe('Jane');
});
it('discards late and mismatched account reads and clears on logout',async()=>{
  const jmap=vi.fn<Client['jmap']>().mockResolvedValue(result());
  const history=createSentRecipients({jmap} as unknown as Client);
  const pending=history.load('a','sent');
  history.clear();
  await pending;
  expect(history.people()).toEqual([]);
  await history.load('other','sent');
  expect(history.people()).toEqual([]);
  history.remember([{email:'fresh@example.org',name:null}]);
  history.clear();
  expect(history.people()).toEqual([]);
});

async function policy(enabled:boolean){
  await loadSettings({refresh:true,fetcher:async()=>new Response(JSON.stringify({settings:{
    'mail.compose.suggestSentRecipients':{value:enabled,source:'global',locked:true},
  }}))});
}
beforeEach(()=>policy(true));
afterEach(()=>clearSettings());
it('aborts in-flight reads and forgets history when policy changes without an open composer',async()=>{
  const jmap=vi.fn<Client['jmap']>().mockResolvedValue(result());
  const history=createSentRecipients({jmap} as unknown as Client);
  history.remember([{email:'fresh@example.org',name:null}]);
  let finish!:(response:JmapResponse)=>void;
  jmap.mockReturnValueOnce(new Promise(resolve=>{finish=resolve;}));
  const pending=history.load('a','sent');
  await policy(false);
  expect(jmap.mock.calls[0]![1]?.signal?.aborted).toBe(true);
  finish(result());await pending;
  history.submitted('another@example.org');
  await history.load('a','sent');
  expect(jmap).toHaveBeenCalledTimes(1);
  expect(history.people()).toEqual([]);
});

it('shares completion across focus changes and ignores superseded folder responses',async()=>{
  const jmap=vi.fn<Client['jmap']>();
  let old!:(response:JmapResponse)=>void,newer!:(response:JmapResponse)=>void;
  jmap.mockReturnValueOnce(new Promise(resolve=>{old=resolve;}))
    .mockReturnValueOnce(new Promise(resolve=>{newer=resolve;}));
  const history=createSentRecipients({jmap} as unknown as Client);
  const first=history.load('a','sent');
  const current=history.load('a','replacement');
  expect(jmap.mock.calls[0]![1]?.signal?.aborted).toBe(true);
  old(result());await first;
  expect(history.people()).toEqual([]);
  const joined=history.load('a','replacement');
  expect(joined).toBe(current);
  expect(jmap).toHaveBeenCalledTimes(2);
  newer(result());await joined;
  expect(history.people()[0]?.email).toBe('jane@example.org');
});

it('backs off after mismatched responses and errors, and preserves unchanged suggestions across refreshes',async()=>{
  const now=vi.spyOn(Date,'now').mockReturnValue(1000);
  try{
    const jmap=vi.fn<Client['jmap']>().mockResolvedValueOnce(result('b'))
      .mockRejectedValueOnce(new Error('offline')).mockResolvedValue(result());
    const history=createSentRecipients({jmap} as unknown as Client);
    const load=()=>history.load('a','sent');
    await load();await load();
    expect(jmap).toHaveBeenCalledTimes(1);
    now.mockReturnValue(11_000);
    await load();await load();
    expect(jmap).toHaveBeenCalledTimes(2);
    now.mockReturnValue(21_000);
    await load();
    const before=history.people();
    expect(before).toHaveLength(3);
    now.mockReturnValue(80_999);
    await load();
    expect(jmap).toHaveBeenCalledTimes(3);
    now.mockReturnValue(81_000);
    await load();
    expect(jmap).toHaveBeenCalledTimes(4);
    expect(history.people()).toBe(before);
  }finally{now.mockRestore();}
});

it('skips repeated name cleanup and skips Sent when direct submissions fill the cache',async()=>{
  let names=0;
  const repeated={email:'jane@example.org',get name(){names++;return 'Jane';}};
  const jmap=vi.fn<Client['jmap']>();
  const history=createSentRecipients({jmap} as unknown as Client);
  history.remember([...Array.from({length:5000},()=>repeated),...Array.from({length:255},(_,i)=>({email:i+'@example.org',name:null})),repeated]);
  expect(names).toBe(1);
  expect(history.people()).toHaveLength(256);
  await history.load('a','sent');
  expect(jmap).not.toHaveBeenCalled();
  history.remember([{email:'JANE@example.org',name:null}]);
  expect(history.people()[0]).toEqual({email:'JANE@example.org',name:'Jane'});
});

it('does not publish replies received after settings lose confirmation',async()=>{
  const jmap=vi.fn<Client['jmap']>().mockResolvedValue(result());
  const history=createSentRecipients({jmap} as unknown as Client);
  history.remember([{email:'local@example.org',name:null}]);
  const pending=history.load('a','sent');
  clearSettings();
  await pending;
  expect(history.people()).toEqual([]);
});
