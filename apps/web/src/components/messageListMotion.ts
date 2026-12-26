import {interfacePixels} from '../theme/interfaceScale.ts';
import * as loadingCss from './asyncState.css.ts';
import * as listLoadingCss from './messageListLoading.css.ts';
import * as css from './messageListMotion.css.ts';

const HOLD=160;
const COLLAPSE=190;
const DURATION=HOLD+COLLAPSE;
const EASING='cubic-bezier(.2,.7,.3,1)';
const MAX_GHOSTS=8;
const MAX_MOVING_ROWS=48;

export interface MessageListMotionFrame {
  host:HTMLElement|undefined;
  surface:HTMLElement|undefined;
  /** Account authority, folder/search, ordering, density and thread expansion. */
  scope:string;
  /** The complete visual query, not just the virtual window. */
  ids:readonly string[];
  busy:boolean;
}
interface PaintedRow {element:HTMLElement;top:number;height:number}
interface Viewport {
  host:HTMLElement;
  bounds:DOMRect;
  scrollTop:number;
}
interface Snapshot {
  viewport:Viewport;
  surface:HTMLElement;
  scope:string;
  ids:Set<string>;
  rows:Map<string,PaintedRow>;
}

function viewportFor(host:HTMLElement|undefined):Viewport|undefined {
  if(host?.isConnected)return {host,bounds:host.getBoundingClientRect(),scrollTop:host.scrollTop};
}

function sameViewport(before:Viewport|undefined,after:Viewport|undefined):boolean {
  if(!before||!after)return before===after;
  return before.host===after.host&&before.scrollTop===after.scrollTop&&
    (['top','left','width','height'] as const).every(edge=>Math.abs(before.bounds[edge]-after.bounds[edge])<=1);
}

/** Animate optimistic list changes without retaining messages in live state or
 * delaying the mutation. Virtual scrolling and query replacement never animate.
 * Individual `translate` composes with the virtualizer's existing `transform`. */
export function createMessageListMotion():{
  update(frame:MessageListMotionFrame):void;
  markDeleting(ids:readonly string[]):void;
  clear():void;
  dispose():void;
} {
  let previous:Snapshot|undefined;
  let generation=0;
  let disposed=false;
  let watched:HTMLElement|undefined;
  let sourceIds:readonly string[]|undefined;
  let sourceSet=new Set<string>();
  let latest:MessageListMotionFrame|undefined;
  let painted:{frame:MessageListMotionFrame;viewport:Viewport|undefined}|undefined;
  const running=new Set<()=>void>();
  const deleting=new Map<string,number>();
  const media=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):undefined;
  const reduced=():boolean=>document.documentElement.hasAttribute('data-reduced-motion')||media?.matches===true;
  const cancelPaint=():void=>{painted=undefined;for(const stop of [...running])stop();};
  let baselineObserver:ResizeObserver|undefined;
  const stopBaseline=():void=>{baselineObserver?.disconnect();baselineObserver=undefined;};
  const clear=():void=>{generation++;stopBaseline();previous=undefined;deleting.clear();cancelPaint();};
  // A new folder or scroll has no prior positions to animate. Capture its
  // baseline after layout instead of forcing a layout in the input task.
  function baseline(frame:MessageListMotionFrame,mine:number):void{
    stopBaseline();
    if(!frame.host?.isConnected)return;
    if(typeof ResizeObserver==='undefined'){previous=snapshot(frame);return;}
    const pending=new ResizeObserver(()=>{
      if(baselineObserver!==pending)return;
      stopBaseline();
      if(!disposed&&mine===generation&&!reduced())previous=snapshot(frame);
    });
    baselineObserver=pending;
    pending.observe(frame.host);
  }
  const onScroll=():void=>{
    clear();
    const mine=generation;
    // Solid's delegated scroll handler may have already updated the virtual
    // window before this native listener runs. Refresh the baseline in either
    // listener order so the first real deletion after scrolling still moves.
    queueMicrotask(()=>{if(!disposed&&mine===generation&&latest&&!latest.busy&&!reduced())baseline(latest,mine);});
  };
  const onMotion=():void=>{if(reduced())clear();};
  media?.addEventListener('change',onMotion);
  const observer=typeof MutationObserver==='undefined'?undefined:new MutationObserver(onMotion);
  observer?.observe(document.documentElement,{attributes:true,attributeFilter:['data-reduced-motion']});

  function snapshot(frame:MessageListMotionFrame,viewport=viewportFor(frame.host)):Snapshot|undefined {
    if(!viewport||!frame.surface?.isConnected)return;
    const {host,bounds}=viewport;
    const rows=new Map<string,PaintedRow>();
    for(const element of host.querySelectorAll<HTMLElement>('[data-motion-row]')){
      const key=element.dataset.motionRow;
      const rect=element.getBoundingClientRect();
      if(key&&rect.bottom>bounds.top&&rect.top<bounds.bottom&&rect.height>0)rows.set(key,{element,top:rect.top,height:rect.height});
    }
    if(sourceIds!==frame.ids){sourceIds=frame.ids;sourceSet=new Set(frame.ids);}
    return {viewport,surface:frame.surface,scope:frame.scope,ids:sourceSet,rows};
  }

  function animate(element:HTMLElement,keyframes:Keyframe[],options:KeyframeAnimationOptions,after?:()=>void):void {
    if(typeof element.animate!=='function'){after?.();return;}
    const animation=element.animate(keyframes,options);
    let stopped=false;
    const stop=():void=>{
      if(stopped)return;
      stopped=true;
      clearTimeout(timer);
      running.delete(stop);
      animation.removeEventListener('finish',stop);
      animation.removeEventListener('cancel',stop);
      animation.cancel();
      after?.();
    };
    const timer=setTimeout(stop,DURATION+80);
    running.add(stop);
    animation.addEventListener('finish',stop,{once:true});
    animation.addEventListener('cancel',stop,{once:true});
  }

  function makeOverlay(before:Snapshot):HTMLElement {
    const {surface,viewport:{host,bounds}}=before;
    const doc=surface.ownerDocument;
    const area=surface.getBoundingClientRect();
    const overlay=doc.createElement('div');
    overlay.className=css.departures;
    overlay.setAttribute('aria-hidden','true');
    overlay.setAttribute('inert','');
    overlay.style.top=`${interfacePixels(bounds.top-area.top,doc)-surface.clientTop}px`;
    overlay.style.left=`${interfacePixels(bounds.left-area.left,doc)-surface.clientLeft}px`;
    overlay.style.width=`${host.clientWidth||interfacePixels(bounds.width,doc)}px`;
    overlay.style.height=`${interfacePixels(bounds.height,doc)}px`;
    surface.append(overlay);
    return overlay;
  }

  function depart(row:PaintedRow,overlay:HTMLElement,before:Snapshot,trash:boolean):void {
    const doc=overlay.ownerDocument;
    const skeleton=doc.createElement('div');
    skeleton.className=css.departure;
    skeleton.dataset.listExitGhost=trash?'trash':'';
    skeleton.dataset.skeleton='message-row';
    skeleton.style.top=`${interfacePixels(row.top-before.viewport.bounds.top,doc)}px`;
    skeleton.style.height=`${interfacePixels(row.height,doc)}px`;

    const table=before.surface.dataset.listStyle==='table';
    const contents=doc.createElement('div');
    contents.className=`${table?listLoadingCss.table:loadingCss.messageSkeleton} ${listLoadingCss.row}`;
    const shape=(className:string):HTMLElement=>{
      const span=doc.createElement('span');
      span.className=className;
      return span;
    };
    const date=shape(loadingCss.messageSkeletonDate);
    const subject=shape(`${loadingCss.skeletonLine} ${listLoadingCss.subject}`);
    if(table){
      contents.append(subject,shape(`${loadingCss.skeletonLine} ${listLoadingCss.subjectWithoutPreview}`),date);
    }else{
      const head=doc.createElement('div');
      head.className=loadingCss.messageSkeletonHead;
      head.append(shape(loadingCss.messageSkeletonAvatar),shape(`${loadingCss.skeletonLine} ${listLoadingCss.sender}`),date);
      contents.append(head,subject);
    }
    skeleton.append(contents);
    overlay.append(skeleton);
    animate(skeleton,[
      {opacity:1,translate:'0 0',scale:'1',offset:0},
      {opacity:1,translate:'0 0',scale:'1',offset:HOLD/DURATION,easing:EASING},
      {opacity:0,translate:trash?'0 4px':'0 0',scale:'1 .08',offset:1},
    ],{duration:DURATION},()=>{
      skeleton.remove();
      if(!overlay.childElementCount)overlay.remove();
    });
  }

  return {
    markDeleting(ids):void {
      if(!previous||reduced())return;
      const selected=new Set(ids);
      for(const [key,row] of previous.rows){
        const id=row.element.querySelector<HTMLElement>('[data-email-id]')?.dataset.emailId;
        if(id&&selected.has(id))deleting.set(key,Date.now()+5000);
      }
    },
    update(frame):void {
      if(disposed)return;
      latest=frame;
      if(watched!==frame.host){watched?.removeEventListener('scroll',onScroll);watched=frame.host;watched?.addEventListener('scroll',onScroll,{passive:true});}
      if(frame.busy||reduced()){clear();return;}
      if(previous&&previous.scope!==frame.scope)clear();
      const mine=++generation;
      queueMicrotask(()=>{
        if(disposed||mine!==generation)return;
        if(!previous&&!running.size){baseline(frame,mine);return;}
        const viewport=viewportFor(frame.host);
        const active=painted?.frame;
        if(running.size&&active?.scope===frame.scope&&active.surface===frame.surface&&sameViewport(painted?.viewport,viewport)&&
          (active.ids===frame.ids||active.ids.length===frame.ids.length&&active.ids.every((id,index)=>id===frame.ids[index])))return;
        // Cancel old paint before reading geometry: WAAPI translations must
        // never become the next animation's baseline.
        cancelPaint();
        const before=previous,next=snapshot(frame,viewport);
        previous=next;
        if(!before||before.surface!==frame.surface||!before.surface.isConnected||before.scope!==frame.scope||reduced())return;
        // The last row can unmount the scroller and reveal the empty state.
        // Its skeleton still has the same viewport on the persistent surface.
        if(viewport?!sameViewport(before.viewport,viewport):frame.ids.length!==0)return;
        if(before.ids===next?.ids)return;
        let overlay:HTMLElement|undefined;
        let ghosts=0,moving=0,removed=false;
        for(const id of before.ids){
          if(next?.ids.has(id))continue;
          removed=true;
          const row=before.rows.get(id),trash=(deleting.get(id)??0)>Date.now();
          deleting.delete(id);
          if(!row||ghosts>=MAX_GHOSTS||typeof row.element.animate!=='function')continue;
          ghosts++;
          overlay??=makeOverlay(before);
          depart(row,overlay,before,trash);
        }
        if(!removed)return;
        painted={frame,viewport};
        if(!next)return;
        for(const [id,row] of next.rows){
          const old=before.rows.get(id);
          if(!old||old.element!==row.element||moving>=MAX_MOVING_ROWS)continue;
          const delta=old.top-row.top;
          if(Math.abs(delta)<1||Math.abs(delta)>next.viewport.bounds.height)continue;
          moving++;
          animate(row.element,[{translate:`0 ${interfacePixels(delta,row.element.ownerDocument)}px`},{translate:'0 0'}],{
            duration:COLLAPSE,delay:overlay?HOLD:0,fill:'backwards',easing:EASING,
          });
        }
      });
    },
    clear,
    dispose():void {if(disposed)return;disposed=true;clear();latest=undefined;sourceIds=undefined;sourceSet.clear();watched?.removeEventListener('scroll',onScroll);media?.removeEventListener('change',onMotion);observer?.disconnect();},
  };
}
