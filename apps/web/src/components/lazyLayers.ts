// Page-wide layers that are not needed for the first paint load right after it,
// from the `core-lazy` chunk, instead of with the first download (t138): the
// tooltip layer (a tooltip opens only after a hover delay), the cookie consent
// layer (it waits for the consent configuration request anyway, which starts at
// boot as before), the custom snooze dialog (opened from a menu) and the storage
// and notification permission prompts (they ask after the mailbox is up).
import {createSignal,type Component} from 'solid-js';

/**
 * A getter for a component that loads on the first read. It returns undefined
 * until the module is in; reading it in a computation (`<Dynamic component={get()}/>`)
 * renders the component once it arrives. A failed load is retried on the next read.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- any props: each call site names its component.
export function lazyLayer<T extends Component<any>>(load:()=>Promise<T>):()=>T|undefined {
 const [component,setComponent]=createSignal<T>();
 let pending:Promise<void>|undefined;
 return ()=>{
  pending??=load().then(value=>{setComponent(()=>value);},()=>{pending=undefined;});
  return component();
 };
}

export const tooltipLayer=lazyLayer(()=>import('./TooltipLayer.tsx').then(module=>module.TooltipLayer));
export const consentLayer=lazyLayer(()=>import('../cookies/ConsentLayer.tsx').then(module=>module.ConsentLayer));
export const snoozeDialog=lazyLayer(()=>import('./SnoozeDialog.tsx').then(module=>module.SnoozeDialog));
export const storagePersistencePrompt=lazyLayer(()=>import('./StoragePersistencePrompt.tsx').then(module=>module.StoragePersistencePrompt));
export const notificationPermissionPrompt=lazyLayer(()=>import('./NotificationPermissionPrompt.tsx').then(module=>module.NotificationPermissionPrompt));
