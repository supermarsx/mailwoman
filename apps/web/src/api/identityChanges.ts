import {createSignal} from 'solid-js';
import {preferenceAccountIsCurrent,type PreferenceAccount} from './accountPreferenceLifecycle.ts';

const [identityChange,setIdentityChange]=createSignal<PreferenceAccount|undefined>(undefined,{equals:false});

export {identityChange};

/** Refresh sending identities after a confirmed Settings mutation. */
export function notifyIdentityChange(owner:PreferenceAccount|null):void {
  if(owner&&preferenceAccountIsCurrent(owner))setIdentityChange(owner);
}
