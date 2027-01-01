import {createRoot} from 'solid-js';
import {expect,it} from 'vitest';
import {draftToCard} from '../../state/slices/contacts.ts';
import {checkRecipientNames} from '../../components/compose/recipientNames.ts';
import {createContactAutocomplete} from './autocomplete.ts';

// Run alone with MW_RECIPIENT_BENCH=1. Report wall time, never gate CI on it.
it.skipIf(process.env['MW_RECIPIENT_BENCH']!=='1')('large address book and pasted recipient names',{timeout:60000},()=>{
  const cards=Array.from({length:10000},(_,i)=>{
    const id=String((i*7919)%10000);
    return draftToCard(id,'work',{
      name:{full:'Person '+id,given:'Person',surname:id,prefix:'',suffix:''},
      nicknames:['P'+id],organizations:['Example'],isFavorite:i%101===0,
      emails:[{value:id+'@example.org',context:'work',pref:1},{value:id+'@example.net',context:'home',pref:0}],
    });
  });
  const {ac,dispose}=createRoot(dispose=>({ac:createContactAutocomplete(()=>cards),dispose}));
  try{
    const times:number[]=[];
    for(let i=0;i<6;i++)for(const query of ['p','pe','person','person 7','person 77','person 777','person 7777']){
      const start=performance.now();
      ac.setQuery(query);
      const n=ac.suggestions().length;
      times.push(performance.now()-start);
      expect(n).toBeGreaterThan(0);
    }
    // Distinct queries, including a book with no favorites to shortcut ranking.
    for(const favorites of [true,false]){
      const book=favorites?cards:cards.map(c=>({...c,isFavorite:false}));
      const owner=createRoot(dispose=>({ac:createContactAutocomplete(()=>book),dispose}));
      try{
        const unique:number[]=[];
        for(let i=1;i<=9;i++)for(const query of ['person '+i,'person '+i+'2','person '+i+'23','person '+i+'234']){
          const start=performance.now();
          owner.ac.setQuery(query);
          const n=owner.ac.suggestions().length;
          unique.push(performance.now()-start);
          expect(n).toBeGreaterThan(0);
        }
        const first=unique.shift();
        unique.sort((a,b)=>a-b);
        console.info('unique-ms',JSON.stringify({favorites,first,median:unique[17],p95:unique[33]}));
      }finally{owner.dispose();}
    }
    const names=cards.slice(0,100).map(card=>card.name.full).join(', ');
    const start=performance.now();
    const result=checkRecipientNames(names,cards);
    const paste=performance.now()-start;
    expect(result.resolved).toBe(100);
    const cold=times.shift();
    times.sort((a,b)=>a-b);
    console.info('recipient-ms',JSON.stringify({cold,median:times[20],p95:times[38],paste}));
  }finally{dispose();}
});
