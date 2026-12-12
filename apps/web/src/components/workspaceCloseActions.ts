import type {SubTab} from '../realtime/subTabs.ts';
import {loadCatalog,t} from '../i18n/index.ts';
void loadCatalog('workspace-tabs');
import type {ContextAction} from './ContextMenu.tsx';
export function workspaceCloseTargets(tabs: readonly SubTab[], id: string | null, canClose: (id: string) => boolean, rtl = false) {
 const index=tabs.findIndex(tab=>tab.id===id);
 if(index<0)return {current:undefined,others:[],left:[],right:[],all:[]};
 const eligible=(tab:SubTab)=>!tab.pinned&&canClose(tab.id);
 const before=tabs.slice(0,index).filter(eligible).map(tab=>tab.id);
 const after=tabs.slice(index+1).filter(eligible).map(tab=>tab.id);
 return {current:id!==null&&canClose(id)?id:undefined,others:[...before,...after],left:rtl?after:before,right:rtl?before:after,all:tabs.filter(eligible).map(tab=>tab.id)};
}

/** Shared closing choices for the tab strip and visible split panes. */
export function workspaceCloseAction(options:{tabs:()=>readonly SubTab[];id:()=>string;canClose:(id:string)=>boolean;rtl:()=>boolean;close:()=>void;closeMany:(ids:string[])=>void}):ContextAction {
 const sides=()=>workspaceCloseTargets(options.tabs(),options.id(),options.canClose,options.rtl());
 const tab=options.tabs().find(tab=>tab.id===options.id()),available=sides();
 const children:ContextAction[]=[];
 if(tab&&available.current)children.push({id:'close-current',label:t('mail-subtab-close',{title:tab.title}),icon:'close',run:()=>{if(sides().current)options.close();}});
 for(const key of ['others','left','right','all'] as const)children.push({id:`close-${key}`,label:t(`workspace-tabs-close-${key}`),icon:'close',disabled:available[key].length===0,run:()=>{const ids=sides()[key];if(ids.length)options.closeMany(ids);}});
 return {id:'close',label:t('common-close'),icon:'close',disabled:children.every(child=>child.disabled),children,run:()=>{}};
}
