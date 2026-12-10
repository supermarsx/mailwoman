import {createSignal} from 'solid-js';
import {preferenceAccount,preferenceAccountIsCurrent,type PreferenceAccount} from './accountPreferenceLifecycle.ts';
import {openStoreChannel} from '../worker/broadcast.ts';
import type {PortLike} from '../worker/protocol.ts';

const [identityChange,setIdentityChange]=createSignal<PreferenceAccount|undefined>(undefined,{equals:false});
let channel:PortLike|null=null;
let users=0;

export {identityChange};

/** Other windows re-read their own authority. The notification carries no identity data. */
export function startIdentityChanges():()=>void {
  if (++users === 1 && typeof window !== 'undefined') {
    try { channel=openStoreChannel('mw-identity-changes'); } catch { /* Local changes still work. */ }
    if (channel) channel.onmessage=({data})=>{
      const owner=preferenceAccount();
      if (data==='changed' && owner) setIdentityChange(owner);
    };
  }
  return ()=>{
    if (--users !== 0) return;
    channel?.close?.();
    channel=null;
  };
}

/** Refresh sending identities after a confirmed Settings mutation. */
export function notifyIdentityChange(owner:PreferenceAccount|null,share=true):void {
  if (!owner || !preferenceAccountIsCurrent(owner)) return;
  setIdentityChange(owner);
  if(share)try { channel?.postMessage('changed'); } catch { /* The confirmed save still succeeded. */ }
}
