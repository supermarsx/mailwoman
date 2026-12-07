import {createSignal,type JSX} from 'solid-js';
import {t} from '../../i18n';
import {Icon} from '../Icon.tsx';

/** "Save as copy": the composer saves the open draft, then continues on a copy with a new tracking id. */
export function SaveAsCopyAction(props:{
 disabled?:boolean;
 onSave:()=>Promise<void>;
}):JSX.Element{
 const [busy,setBusy]=createSignal(false);
 async function run():Promise<void>{
  if(busy()||props.disabled)return;
  setBusy(true);
  try{await props.onSave();}finally{setBusy(false);}
 }
 return <button type="button" class="btn btn--ghost" data-testid="compose-save-copy" disabled={busy()||props.disabled} aria-busy={busy()} onClick={()=>void run()}>
   <Icon name="copy"/>{t(busy()?'mail-draft-save-copy-busy':'mail-draft-save-copy')}
  </button>;
}
