import {type JSX} from 'solid-js';
import {useApp} from '../state/context.ts';
import {preferenceAccount} from '../api/accountPreferenceLifecycle.ts';
import {SelectionBar} from './SelectionBar.tsx';
import {createMatchingMessageActions,matchingMessageBusy} from './matchingMessageActions.tsx';
import {createMailSelectionActions} from './mailSelectionActions.ts';
import type {ComposeInitial} from './compose/reply.ts';
export function MailSelectionBar(props:{onCompose?:((initial:ComposeInitial)=>void)|undefined;onClear:()=>void;onSelectAll?:()=>void|Promise<void>;selecting?:boolean;returnFocus:()=>void}):JSX.Element{
 const app=useApp(),matching=createMatchingMessageActions(app),model=createMailSelectionActions(app,{onCompose:props.onCompose,extraActions:matching.actions});
 return <><SelectionBar count={app.selectedIds().size} active={props.selecting===true} total={app.total?.()??app.listMessages().length} selectAll={()=>{if(props.onSelectAll)void props.onSelectAll();else void app.selectAllMatchingMessages(new AbortController().signal);}} clear={()=>app.clearSelection()} dismiss={props.onClear} actions={model.actions()} busy={model.busy()||matchingMessageBusy()} returnFocus={props.returnFocus} scope={`${app.accountId()}:${preferenceAccount()?.generation}:${app.selectedMailboxId()}:${app.searchActive()}:${app.search?.()??''}:${JSON.stringify([...app.selectedIds()].sort())}`}/>{matching.dialogs()}</>;
}
