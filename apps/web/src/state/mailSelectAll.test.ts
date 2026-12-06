import {afterEach,beforeEach,expect,it,vi} from 'vitest';
const fixture=vi.hoisted(()=>({map:{} as Record<string,{value:unknown}>}));
vi.mock('../api/settings.ts', async (importOriginal) => ({ ...(await importOriginal<typeof import('../api/settings.ts')>()),settings:()=>fixture.map}));
import {registerMailSelectAllTarget,selectAllDestination} from './mailSelectAll.ts';
const stops:(()=>void)[]=[];
beforeEach(()=>{fixture.map={};vi.spyOn(HTMLElement.prototype,'getClientRects').mockImplementation(()=>[{width:100,height:100}] as unknown as DOMRectList);});
afterEach(()=>{for(const stop of stops.splice(0))stop();document.body.replaceChildren();vi.restoreAllMocks();});
function setup(){const list=document.createElement('section'),reader=document.createElement('section');list.tabIndex=0;reader.tabIndex=0;document.body.append(list,reader);const listRun=vi.fn(),readerRun=vi.fn();stops.push(registerMailSelectAllTarget({kind:'list',element:()=>list,available:()=>true,run:listRun}),registerMailSelectAllTarget({kind:'reader',element:()=>reader,available:()=>true,run:readerRun}));return {list,reader,listRun,readerRun};}
function press(node:HTMLElement,options:KeyboardEventInit={}){const event=new KeyboardEvent('keydown',{key:'a',ctrlKey:true,bubbles:true,cancelable:true,...options});node.dispatchEvent(event);return event;}
it('uses the hovered pane before focused context and does not overwrite hover during keyboard focus',()=>{
 const h=setup();h.reader.dispatchEvent(new Event('pointerenter'));h.list.focus();expect(press(h.list).defaultPrevented).toBe(true);expect(h.readerRun).toHaveBeenCalledOnce();expect(h.listRun).not.toHaveBeenCalled();
 fixture.map['mail.selectAllPreferHovered']={value:false};press(h.list);expect(h.listRun).toHaveBeenCalledOnce();
});
it('preserves native text editing and other OS modifier chords',()=>{
 const h=setup();for(const input of [document.createElement('input'),document.createElement('textarea'),document.createElement('select')]){h.list.append(input);expect(press(input).defaultPrevented).toBe(false);}
 const editor=document.createElement('div');editor.contentEditable='true';editor.setAttribute('contenteditable','true');h.reader.append(editor);expect(press(editor).defaultPrevented).toBe(false);
 for(const modifiers of [{shiftKey:true},{altKey:true},{metaKey:true},{isComposing:true}])expect(press(h.list,modifiers).defaultPrevented).toBe(false);
 expect(h.listRun).not.toHaveBeenCalled();expect(h.readerRun).not.toHaveBeenCalled();
});
it('obeys effective fixed/native policy values and supports Command+A',()=>{
 const h=setup();fixture.map['mail.selectAllMode']={value:'list'};expect(press(h.reader,{ctrlKey:false,metaKey:true}).defaultPrevented).toBe(true);expect(h.listRun).toHaveBeenCalledOnce();
 fixture.map['mail.selectAllMode']={value:'message'};press(h.list);expect(h.readerRun).toHaveBeenCalledOnce();
 fixture.map['mail.selectAllMode']={value:'native'};expect(press(h.list).defaultPrevented).toBe(false);
});
it('falls back to the open reader or list and never chooses unavailable panes',()=>{
 expect(selectAllDestination('context',true,{messageAvailable:true,listAvailable:true})).toBe('reader');
 expect(selectAllDestination('context',true,{hovered:'reader',messageAvailable:false,listAvailable:true})).toBe('list');
 expect(selectAllDestination('message',true,{messageAvailable:false,listAvailable:true})).toBeNull();
 expect(selectAllDestination('native',true,{messageAvailable:true,listAvailable:true})).toBeNull();
});
