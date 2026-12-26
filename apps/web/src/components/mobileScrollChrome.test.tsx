import {it,expect,vi,afterEach} from 'vitest';
import {render,fireEvent,screen} from '@solidjs/testing-library';
import {createSignal} from 'solid-js';
import {createMobileScrollChrome} from './mobileScrollChrome.ts';
afterEach(()=>vi.restoreAllMocks());
it('compacts only its mobile viewport and restores on upward scroll, top and scope changes',()=>{
 let root:HTMLDivElement|undefined;const [scope,setScope]=createSignal('inbox');const [active,setActive]=createSignal(true);let now=0;
 vi.spyOn(performance,'now').mockImplementation(()=>now);
 render(()=>{const state=createMobileScrollChrome({root:()=>root,selector:'.viewport',active,scope});return <div ref={root}><div class="viewport" data-testid="viewport"/><div data-testid="unrelated"/><output>{state.hidden()?'compact':'expanded'}</output></div>;});
 const scroll=(id:string,y:number)=>{now+=200;const node=screen.getByTestId(id);Object.defineProperty(node,'scrollTop',{value:y,configurable:true});fireEvent.scroll(node);};
 scroll('unrelated',200);expect(screen.getByText('expanded')).toBeInTheDocument();
 scroll('viewport',100);expect(screen.getByText('compact')).toBeInTheDocument();
 scroll('viewport',70);expect(screen.getByText('expanded')).toBeInTheDocument();
 scroll('viewport',130);expect(screen.getByText('compact')).toBeInTheDocument();
 setScope('sent');expect(screen.getByText('expanded')).toBeInTheDocument();
 scroll('viewport',180);expect(screen.getByText('compact')).toBeInTheDocument();
 scroll('viewport',0);expect(screen.getByText('expanded')).toBeInTheDocument();
 setActive(false);scroll('viewport',100);expect(screen.getByText('expanded')).toBeInTheDocument();
});

it('restores on the first upward movement from a saved position and ignores clamping after the header folds',()=>{
 let root:HTMLDivElement|undefined, extent=500;
 let now=0;
 vi.spyOn(performance,'now').mockImplementation(()=>now);
 const [scope,setScope]=createSignal('first');
 const direction=vi.fn();
 render(()=>{
  const state=createMobileScrollChrome({root:()=>root,selector:'.reader',active:()=>true,scope,onDirection:direction});
  return <div class="reader" ref={root}><output>{state.hidden()?'compact':'expanded'}</output></div>;
 });
 const viewport=root!;
 Object.defineProperties(viewport,{scrollHeight:{get:()=>extent+100},clientHeight:{get:()=>100}});
 const scroll=(y:number)=>{viewport.scrollTop=y;fireEvent.scroll(viewport);};
 viewport.scrollTop=180;setScope('restored');
 scroll(150);expect(direction).toHaveBeenLastCalledWith(false);
 scroll(500);expect(screen.getByText('compact')).toBeInTheDocument();
 now=250;extent=430;scroll(430);expect(screen.getByText('compact')).toBeInTheDocument();
 scroll(410);expect(screen.getByText('expanded')).toBeInTheDocument();
 extent=96;scroll(80);scroll(96);expect(screen.getByText('compact')).toBeInTheDocument();
 now=500;extent=0;scroll(0);expect(screen.getByText('expanded')).toBeInTheDocument();
});

it('reveals on quick reversal, overscroll and loss of the list scroll range',()=>{
 let root!:HTMLDivElement, max=200, now=0;
 vi.spyOn(performance,'now').mockImplementation(()=>now);
 render(()=>{
  const state=createMobileScrollChrome({root:()=>root,selector:'.list',active:()=>true,scope:()=>1});
  return <div ref={root} class="list"><output>{state.hidden()?'compact':'expanded'}</output></div>;
 });
 Object.defineProperties(root,{scrollHeight:{get:()=>100+max},clientHeight:{value:100}});
 const scroll=(y:number,expected:string)=>{root.scrollTop=y;fireEvent.scroll(root);expect(screen.getByText(expected)).toBeInTheDocument();};
 scroll(90,'compact');scroll(80,'expanded');scroll(110,'expanded');
 now+=200;scroll(150,'compact');scroll(-4,'expanded');
 now+=200;scroll(160,'compact');max=0;scroll(0,'expanded');
 now+=200;max=200;scroll(80,'expanded');max=300;scroll(130,'compact');
});

it('seeds a restored list offset without reporting downward scroll',()=>{
 let root!:HTMLDivElement;
 const restoring=vi.fn<(node:HTMLElement)=>void>();
 render(()=>{
  const state=createMobileScrollChrome({root:()=>root,selector:'.list',active:()=>true,scope:()=>1});
  restoring.mockImplementation(state.seed);
  return <div ref={root} class="list"><output>{state.hidden()?'compact':'expanded'}</output></div>;
 });
 root.scrollTop=180;
 restoring(root);
 fireEvent.scroll(root);
 expect(screen.getByText('expanded')).toBeInTheDocument();
 root.scrollTop=230;
 fireEvent.scroll(root);
 expect(screen.getByText('compact')).toBeInTheDocument();
});

it('reuses tracked list offsets without measuring layout on a folder change',()=>{
 let root:HTMLDivElement|undefined;
 const [scope,setScope]=createSignal('inbox');
 render(()=>{
  const state=createMobileScrollChrome({root:()=>root,selector:'.list',active:()=>scope()!=='hidden',scope,trackedOffsets:true});
  return <div ref={root} class="list"><output>{state.hidden()?'compact':'expanded'}</output></div>;
 });
 const list=root!;
 const height=vi.fn(()=>500);
 Object.defineProperty(list,'scrollHeight',{get:height});
 list.scrollTop=100;fireEvent.scroll(list);
 expect(screen.getByText('compact')).toBeInTheDocument();
 height.mockClear();
 setScope('sent');
 expect(height).not.toHaveBeenCalled();
 expect(screen.getByText('expanded')).toBeInTheDocument();
 list.scrollTop=105;fireEvent.scroll(list);
 expect(screen.getByText('expanded')).toBeInTheDocument();
 list.scrollTop=130;fireEvent.scroll(list);
 expect(screen.getByText('compact')).toBeInTheDocument();
});
