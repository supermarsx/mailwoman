import {createEffect,createSignal,createUniqueId,For,Show,type JSX} from 'solid-js';
import {CONTEXT_MENU_FAMILIES,CONTEXT_MENU_KEY,contextItemPath,validContextMenuLayout,type ContextMenuFamily} from '../../state/contextMenuLayout.ts';
import {CONTEXT_MENU_CATALOG,CONTEXT_MENU_MODULES} from '../../state/contextMenuCatalog.ts';
import {loadCatalog,t} from '../../i18n';
import {useSetting} from './useSetting.ts';
import {SettingsCard} from './layout/SettingsCard.tsx';
import {LockNote} from './LockNote.tsx';
import {Icon} from '../../components/Icon.tsx';
import * as css from './styles.css.ts';
import * as compact from './readerActionPreferences.css.ts';
import * as menuCss from './contextMenuPreferences.css.ts';
import {rowReset} from './layout/layout.css.ts';
void loadCatalog('settings');void loadCatalog('context-menus');void loadCatalog('mail');
const parentOf=(path:string)=>path.slice(0,path.lastIndexOf('/'));
const leafOf=(path:string)=>{const id=path.slice(path.lastIndexOf('/')+1);try{return decodeURIComponent(id);}catch{return id;}};
export function ContextMenuLayoutEditor(props:{value:readonly string[];onChange:(value:string[])=>void;disabled?:boolean|undefined;id?:string|undefined;describedBy?:string|undefined}):JSX.Element{
 const uid=createUniqueId();
 const familyId=()=>props.id??`${uid}-family`;
 const [family,setFamily]=createSignal<ContextMenuFamily>('message'),[error,setError]=createSignal(''),[query,setQuery]=createSignal('');
 const disabled=()=>props.disabled===true;
 const catalogs=()=>CONTEXT_MENU_CATALOG[family()].map(item=>({...item,path:item.segments.reduce(contextItemPath,family() as string)}));
 const label=(path:string)=>{const item=catalogs().find(item=>item.path===path);return item?t(item.label):leafOf(path);};
 const hidden=(path:string)=>props.value.includes(`hide:${path}`);
 const candidates=()=>[...new Set([...catalogs().map(item=>item.path),...props.value.map(entry=>entry.slice(entry.indexOf(':')+1)).filter(path=>path.startsWith(`${family()}/`))])];
 const parents=()=>[...new Set(candidates().map(parentOf))];
 const matches=(path:string)=>!query().trim()||label(path).toLocaleLowerCase().includes(query().trim().toLocaleLowerCase());
 const ordered=(parent:string)=>{const values=candidates().filter(path=>parentOf(path)===parent),ranks=new Map(props.value.map((entry,index)=>[entry.slice(entry.indexOf(':')+1),index]));return values.map((path,index)=>({path,index})).sort((a,b)=>Number(hidden(a.path))-Number(hidden(b.path))||(ranks.get(a.path)??Number.MAX_SAFE_INTEGER)-(ranks.get(b.path)??Number.MAX_SAFE_INTEGER)||a.index-b.index).map(row=>row.path);};
 createEffect(()=>{for(const module of CONTEXT_MENU_MODULES[family()])void loadCatalog(module);setError('');setQuery('');});
 function commit(parent:string,paths:string[],visibility?:{path:string;shown:boolean}):void{
  if(disabled())return;const next=[...props.value.filter(entry=>parentOf(entry.slice(entry.indexOf(':')+1))!==parent),...paths.map(path=>`${(visibility?.path===path?!visibility.shown:hidden(path))?'hide':'show'}:${path}`)];
  // Keep the persistence format bounded even when an administrator supplied extra paths.
  if(!validContextMenuLayout(next)){setError(t('context-menu-limit'));return;}setError('');props.onChange(next);
 }
 function move(parent:string,path:string,delta:number):void{const paths=ordered(parent),shown=paths.filter(path=>!hidden(path)),at=shown.indexOf(path),to=at+delta;if(at<0||to<0||to>=shown.length)return;[shown[at],shown[to]]=[shown[to]!,shown[at]!];commit(parent,[...shown,...paths.filter(hidden)]);}
 return <div aria-describedby={props.describedBy}><label for={familyId()}>{t('context-menu-family')}</label><select id={familyId()} class={css.select} value={family()} disabled={disabled()} onChange={event=>setFamily(event.currentTarget.value as ContextMenuFamily)}><For each={CONTEXT_MENU_FAMILIES.filter(key=>CONTEXT_MENU_CATALOG[key].length>0)}>{key=><option value={key}>{t(`context-menu-family-${key}`)}</option>}</For></select><input class={css.input} type="search" aria-label={t('context-menu-search')} placeholder={t('context-menu-search')} value={query()} onInput={event=>setQuery(event.currentTarget.value)}/><For each={parents().filter(parent=>ordered(parent).some(matches))}>{parent=><section><Show when={parent!==family()}><h4>{t('context-menu-submenu',{name:label(parent)})}</h4></Show><div class={compact.list}><For each={ordered(parent).filter(matches)}>{path=>{const shown=()=>ordered(parent).filter(path=>!hidden(path)),at=()=>shown().indexOf(path);return <div class={menuCss.row} data-context-path={path}><label class={`${compact.label} ${menuCss.label}`} for={`${uid}-${path}`}><input id={`${uid}-${path}`} type="checkbox" checked={!hidden(path)} disabled={disabled()} onChange={event=>commit(parent,ordered(parent),{path,shown:event.currentTarget.checked})}/>{label(path)}</label><span class={compact.order}><button type="button" class={css.ghost} aria-label={t('settings-row-action-up',{name:label(path)})} disabled={disabled()||hidden(path)||at()===0} onClick={()=>move(parent,path,-1)}><Icon name="chevronUp"/></button><button type="button" class={css.ghost} aria-label={t('settings-row-action-down',{name:label(path)})} disabled={disabled()||hidden(path)||at()===shown().length-1} onClick={()=>move(parent,path,1)}><Icon name="chevronDown"/></button></span></div>;}}</For></div></section>}</For><p>{t('context-menu-dynamic-help')}</p><Show when={error()}><p role="alert">{error()}</p></Show></div>;
}

export function ContextMenuPreferences():JSX.Element{
 const handle=useSetting<string[]>(CONTEXT_MENU_KEY,[],validContextMenuLayout);
 const disabled=()=>!handle.entry()||handle.locked()||handle.saving();
 return <SettingsCard id="settings-card-context-menus" title={t('context-menu-title')} description={t('context-menu-help')}><LockNote locked={handle.locked()}/><ContextMenuLayoutEditor value={handle.value()} onChange={value=>void handle.set(value)} disabled={disabled()}/><button type="button" class={rowReset} disabled={disabled()} onClick={()=>void handle.reset()}>{t('context-menu-inherit')}</button><Show when={handle.error()}><p role="alert">{handle.error()}</p></Show></SettingsCard>;
}
