import {lazy,Show,Suspense,type JSX} from 'solid-js';
import {pendingSmartArchive} from '../state/smartArchiveRequest.ts';
import {AsyncBoundary} from './ErrorBoundary.tsx';
const SmartArchivePicker=lazy(()=>import('./SmartArchivePicker.tsx'));
/** The request queue handles account cancellation while the picker chunk loads. */
export function SmartArchiveDialog():JSX.Element{return <Show when={pendingSmartArchive()} keyed>{request=><AsyncBoundary name="SmartArchive/Picker"><Suspense fallback={null}><SmartArchivePicker request={request}/></Suspense></AsyncBoundary>}</Show>;}
