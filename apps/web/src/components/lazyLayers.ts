// Page-wide layers that are not needed for the first paint load right after it,
// from the `core-lazy` chunk, instead of with the first download (t138): the
// tooltip layer (a tooltip opens only after a hover delay), the cookie consent
// layer (it waits for the consent configuration request anyway, which starts at
// boot as before), the custom snooze dialog (opened from a menu) and the storage
// and notification permission prompts (they ask after the mailbox is up).
import {createSignal} from 'solid-js';

/**
 * A reactive getter for a value that loads on the first read. It returns
 * undefined until the value arrives. A failed load is retried on the next read.
 */
export function lazyLayer<T>(load:()=>Promise<T>):()=>T|undefined {
 const [value,setValue]=createSignal<T>();
 let pending:Promise<void>|undefined;
 return ()=>{
  pending??=load().then(loaded=>{setValue(()=>loaded);},()=>{pending=undefined;});
  return value();
 };
}

export const tooltipLayer=lazyLayer(()=>import('./TooltipLayer.tsx').then(module=>module.TooltipLayer));
export const consentLayer=lazyLayer(()=>import('../cookies/ConsentLayer.tsx').then(module=>module.ConsentLayer));
export const snoozeDialog=lazyLayer(()=>import('./SnoozeDialog.tsx').then(module=>module.SnoozeDialog));
export const storagePersistencePrompt=lazyLayer(()=>import('./StoragePersistencePrompt.tsx').then(module=>module.StoragePersistencePrompt));
export const notificationPermissionPrompt=lazyLayer(()=>import('./NotificationPermissionPrompt.tsx').then(module=>module.NotificationPermissionPrompt));
