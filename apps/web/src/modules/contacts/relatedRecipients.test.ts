import {afterEach,expect,it,vi} from 'vitest';
import {relatedRecipients} from './relatedRecipients.ts';

afterEach(()=>vi.useRealTimers());
const recent=[
  {name:'Robert Sánchez',email:'r@example.org'},
  {name:'Alice Brown',email:'a@example.org'},
  {name:'Alcie Jones',email:'b@example.org'},
];

it('supports accents, related names, multiword input and one edit without changing the address',()=>{
  vi.useFakeTimers();
  for(const q of ['sanchez','bob','Bob Sanches','Roberrt','robrt','robetr','R@exmaple.org']){
    const done=vi.fn();
    relatedRecipients(q,[],recent,new Set(),8,done);
    vi.runAllTimers();
    expect(done.mock.calls[0]?.[0],q).toMatchObject([{email:'r@example.org',approximate:true}]);
  }
});

it('ranks literal names first, skips duplicates and cancels work between batches',()=>{
  vi.useFakeTimers();
  const done=vi.fn();
  relatedRecipients('alice',[],recent,new Set(),1,done);
  vi.runAllTimers();
  expect(done.mock.calls[0]?.[0]).toMatchObject([{email:'a@example.org'}]);
  relatedRecipients('alcie',[],recent,new Set(['b@example.org']),8,done);
  vi.runAllTimers();
  expect(done.mock.calls[1]?.[0]).toMatchObject([{email:'a@example.org'}]);
  const cancel=relatedRecipients('bob',[],Array(600).fill(recent[0]),new Set(),8,done);
  vi.advanceTimersByTime(85);
  cancel?.();
  vi.runAllTimers();
  expect(done).toHaveBeenCalledTimes(2);
});
