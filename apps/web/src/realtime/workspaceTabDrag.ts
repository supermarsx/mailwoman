import {createSignal} from 'solid-js';
import {preferenceAccount,preferenceAccountIsCurrent,type PreferenceAccount} from '../api/accountPreferenceLifecycle.ts';
import {randomUuid} from '../platform/uuid.ts';

const MIME='application/x-mailwoman-workspace-tab';
let current:{id:string;token:string;owner:PreferenceAccount}|null=null;
const [dragging,setDragging]=createSignal(false);
export function workspaceTabDragging():boolean{return dragging()&&!!current&&preferenceAccountIsCurrent(current.owner);}
/** Native drags carry an opaque token, never an externally trusted tab ID. */
export function beginWorkspaceTabDrag(event:DragEvent,tabId:string):void {
  endWorkspaceTabDrag();
  const owner=preferenceAccount();
  if(!owner||!event.dataTransfer){event.preventDefault();return;}
  // Version 4: holding the token authorises the drop, so it must not be guessable.
  const token=randomUuid();current={id:tabId,token,owner};
  event.dataTransfer.effectAllowed='move';event.dataTransfer.setData(MIME,token);
  setDragging(true);
}
/** Data is unreadable during dragover; drop must request token verification. */
export function workspaceTabDragId(event:DragEvent,verifyToken=false):string|null {
  const drag=current;
  if(!drag||!preferenceAccountIsCurrent(drag.owner)||!event.dataTransfer?.types.includes(MIME))return null;
  if(verifyToken&&event.dataTransfer.getData(MIME)!==drag.token)return null;
  return drag.id;
}
export function endWorkspaceTabDrag():void {current=null;setDragging(false);}
