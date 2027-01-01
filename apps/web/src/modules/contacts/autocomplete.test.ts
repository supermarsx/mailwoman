import {afterEach,describe,expect,it,vi} from 'vitest';
import {createRoot,createSignal} from 'solid-js';
import {createContactAutocomplete,rankSuggestions,recipientToken,replaceRecipientToken,suggestionDisplay,type ContactSuggestion} from './autocomplete.ts';
import {createContactsSlice,draftToCard} from '../../state/slices/contacts.ts';
import {makeContactsClient} from './mockClient.ts';
import {suspendAccountPreferences} from '../../api/accountPreferenceLifecycle.ts';
import type {JmapResponse} from '../../api/jmap-types.ts';

afterEach(()=>vi.useRealTimers());
const suggestion=(email:string):ContactSuggestion=>({cardId:email,name:'',email,display:email,isFavorite:false,score:0});

describe('recipient token editing',()=>{
  it('ignores quoted separators and replaces only the mailbox at the caret',()=>{
    const value='"Last, First" <a@example.org>; bo, tail@example.org';
    const caret=value.indexOf(', tail');expect(recipientToken(value,caret).query).toBe('bo');
    const result=replaceRecipientToken(value,caret,'Bob <Bob@example.org>');
    expect(result.value).toBe('"Last, First" <a@example.org>; Bob <Bob@example.org>, tail@example.org');
    expect(result.caret).toBe(result.value.indexOf(', tail'));
  });
  it('quotes a display name containing punctuation without changing the canonical email',()=>{
    expect(suggestionDisplay('Last, First','Mixed.Case@example.org')).toBe('"Last, First" <Mixed.Case@example.org>');
    expect(suggestionDisplay('A "Quote"','a@example.org')).toBe('"A \\"Quote\\"" <a@example.org>');
  });
});

describe('remote contact completion lifecycle',()=>{
  it('debounces queries and refuses late results from earlier text, fields or authority',async()=>{
    vi.useFakeTimers();
    const pending:((rows:ContactSuggestion[])=>void)[]=[];
    const lookup=vi.fn(()=>new Promise<ContactSuggestion[]>(resolve=>pending.push(resolve)));
    const state=createRoot(dispose=>{
      const [scope,setScope]=createSignal('to/account1');
      return {dispose,setScope,ac:createContactAutocomplete(()=>[],{lookup,scope})};
    });
    state.ac.setQuery('a');state.ac.setQuery('al');await vi.advanceTimersByTimeAsync(120);
    expect(lookup).toHaveBeenCalledTimes(1);expect(lookup).toHaveBeenLastCalledWith('al',expect.objectContaining({aborted:false}));
    state.ac.setQuery('bo');await vi.advanceTimersByTimeAsync(120);
    pending[0]!([suggestion('old@example.org')]);await Promise.resolve();expect(state.ac.suggestions()).toEqual([]);
    pending[1]!([suggestion('bob@example.org')]);await Promise.resolve();expect(state.ac.suggestions()[0]?.email).toBe('bob@example.org');
    state.setScope('cc/account2');expect(state.ac.suggestions()).toEqual([]);await vi.advanceTimersByTimeAsync(120);
    state.ac.reset();pending[2]!([suggestion('late@example.org')]);await Promise.resolve();expect(state.ac.suggestions()).toEqual([]);
    state.dispose();
  });
  it('keeps local matching usable when the provider does not support completion',async()=>{
    vi.useFakeTimers();const lookup=vi.fn(async()=>{throw new Error('unknownMethod');});
    const local=draftToCard('local','book',{emails:[{value:'alice@example.org',context:'work',pref:1}]});
    const state=createRoot(dispose=>({dispose,ac:createContactAutocomplete(()=>[local],{lookup})}));
    state.ac.setQuery('alice');await vi.advanceTimersByTimeAsync(120);
    expect(state.ac.suggestions().map(s=>s.email)).toEqual(['alice@example.org']);state.dispose();
  });

  it('rejects a full-store response that arrived after storage authority was suspended',async()=>{
    const client=makeContactsClient();
    let resolve!:(value:JmapResponse)=>void;
    vi.spyOn(client,'jmap').mockImplementation(()=>new Promise(done=>{resolve=done;}));
    const state=createRoot(dispose=>({dispose,slice:createContactsSlice({client,showToast:()=>undefined})}));
    const pending=state.slice.autocompleteContacts('alice');await vi.waitFor(()=>expect(client.jmap).toHaveBeenCalled());
    suspendAccountPreferences();
    resolve({sessionState:'s',methodResponses:[['ContactCard/autocomplete',{accountId:'acct1',list:[{id:'old',name:'Alice',email:'alice@example.org',isFavorite:false}]},'ac']]});
    expect(await pending).toEqual([]);state.dispose();
  });

  it('stops probing an unsupported autocomplete method until authority changes',async()=>{
    const client=makeContactsClient();const call=vi.spyOn(client,'jmap').mockResolvedValue({sessionState:'s',methodResponses:[['error',{type:'unknownMethod'},'ac']]});
    const state=createRoot(dispose=>({dispose,slice:createContactsSlice({client,showToast:()=>undefined})}));
    expect(await state.slice.autocompleteContacts('al')).toEqual([]);expect(await state.slice.autocompleteContacts('alice')).toEqual([]);expect(call).toHaveBeenCalledTimes(1);
    suspendAccountPreferences();await state.slice.autocompleteContacts('bob');expect(call).toHaveBeenCalledTimes(2);state.dispose();
  });
});

it('shares discovery across concurrent and sequential lookups and resets on authority changes',async()=>{
  const client=makeContactsClient();
  const session=vi.spyOn(client,'session');
  vi.spyOn(client,'jmap').mockResolvedValue({sessionState:'s',methodResponses:[
    ['ContactCard/autocomplete',{accountId:'acct1',list:[]},'ac'],
  ]});
  const state=createRoot(dispose=>({dispose,slice:createContactsSlice({client,showToast:()=>undefined})}));
  try{
    await Promise.all(['a','al','ali'].map(q=>state.slice.autocompleteContacts(q)));
    await state.slice.autocompleteContacts('alice');
    expect(session).toHaveBeenCalledTimes(1);
    suspendAccountPreferences();
    session.mockRejectedValueOnce(new Error('offline'));
    await expect(state.slice.autocompleteContacts('bo')).rejects.toThrow('offline');
    await state.slice.autocompleteContacts('bob');
    expect(session).toHaveBeenCalledTimes(3);
  }finally{state.dispose();}
});

it('preserves stable full ranking for small limits, tied labels, multiple emails and favorites',()=>{
  const cards=Array.from({length:128},(_,i)=>draftToCard(String(i),'book',{
    name:{full:'Lee '+(i%4),given:'Lee',surname:'Fox',prefix:'',suffix:''},
    isFavorite:i%9===0,nicknames:['Alex'],organizations:['Design'],
    emails:[{value:'a'+(i%11)+'@example.org',context:'home',pref:0},{value:'b'+(i%7)+'@example.org',context:'work',pref:1}],
  }));
  for(const query of ['b','lee','lee 1','fox','alex','design','@example','a3@example.org']){
    for(const favorites of [true,false]){
      const full=rankSuggestions(cards,query,cards.length,favorites);
      for(const size of [1,8,30])expect(rankSuggestions(cards,query,size,favorites)).toEqual(full.slice(0,size));
    }
  }
});

it('reuses local scores on remote completion and refreshes changed cards',async()=>{
  vi.useFakeTimers();
  const card=draftToCard('one','book',{emails:[{value:'amy@example.org',pref:1,context:'work'}]});
  const seen=vi.fn(()=>card.emails);
  const [cards,replace]=createSignal([{...card,get emails(){return seen();}}]);
  const state=createRoot(dispose=>({dispose,ac:createContactAutocomplete(cards,{lookup:async()=>[suggestion('annie@example.org')]})}));
  try{
    state.ac.setQuery('a');
    expect(state.ac.suggestions()).toHaveLength(1);
    seen.mockClear();
    await vi.advanceTimersByTimeAsync(120);
    expect(state.ac.suggestions()).toHaveLength(2);
    expect(seen).not.toHaveBeenCalled();
    replace([{...card,emails:[{value:'alex@example.org',pref:1,context:'home'}]}]);
    expect(state.ac.suggestions()[0]?.email).toBe('alex@example.org');
  }finally{state.dispose();}
});

it('narrows all matches, reopens the search on edits and promotes ordinary cards when favorites run out',()=>{
  const read=vi.fn();
  const book=Array.from({length:200},(_,i)=>{
    const card=draftToCard(String(i),'book',{
      isFavorite:i<10,
      emails:[{value:(i===199?'betty':'alice'+i)+'@test.org',pref:1,context:'work'}],
    });
    return {...card,get emails(){read(i);return card.emails;}};
  });
  const state=createRoot(dispose=>({dispose,ac:createContactAutocomplete(()=>book)}));
  try{
    for(const q of ['a','ali','alice1','alice19','alice198','alice19','alice17','x','be','BETTY','a']){
      read.mockClear();
      state.ac.setQuery(q);
      const actual=state.ac.suggestions();
      if(q==='a'||q==='ali')expect(read.mock.calls.every(([i])=>i<10)).toBe(true);
      if(q==='alice198'||q==='alice17')expect(read.mock.calls.every(([i])=>i!==199)).toBe(true);
      expect(actual).toEqual(rankSuggestions(book,q,book.length,true).slice(0,8));
    }
  }finally{state.dispose();}
});

it('cancels superseded full-store calls through the JMAP transport on edits and disposal',async()=>{
  vi.useFakeTimers();
  const client=makeContactsClient();
  const signals:AbortSignal[]=[];
  vi.spyOn(client,'jmap').mockImplementation((_body,opts)=>new Promise((_resolve,reject)=>{
    const signal=opts!.signal!;
    signals.push(signal);
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
  }));
  const state=createRoot(dispose=>{
    const slice=createContactsSlice({client,showToast:()=>undefined});
    return {dispose,ac:createContactAutocomplete(slice.contacts,{lookup:slice.autocompleteContacts})};
  });
  state.ac.setQuery('a');
  await vi.advanceTimersByTimeAsync(120);
  expect(signals[0]?.aborted).toBe(false);
  state.ac.setQuery('ab');
  expect(signals[0]?.aborted).toBe(true);
  await vi.advanceTimersByTimeAsync(120);
  state.dispose();
  expect(signals[1]?.aborted).toBe(true);
});
