// Requests for the custom snooze / follow-up time dialog. Apart from SnoozeDialog.tsx so
// the message menus that open it do not load the dialog itself: App.tsx loads it on the
// first request (t138).
import {createSignal} from 'solid-js';
import {preferenceAccount,type PreferenceAccount} from '../api/accountPreferenceLifecycle.ts';

export interface SnoozeRequest {kind:'snooze'|'followUp';owner:PreferenceAccount;save:(until:string)=>Promise<void>;trigger:HTMLElement|null}
const [snoozeRequest,setSnoozeRequest]=createSignal<SnoozeRequest>();
export {snoozeRequest,setSnoozeRequest};
export function requestCustomSnooze(save:(until:string)=>Promise<void>,kind:'snooze'|'followUp'='snooze'):void{
 const owner=preferenceAccount();if(!owner)return;
 setSnoozeRequest({kind,owner,save,trigger:document.activeElement instanceof HTMLElement?document.activeElement:null});
}
export function requestCustomFollowUp(save:(until:string)=>Promise<void>):void{requestCustomSnooze(save,'followUp');}
