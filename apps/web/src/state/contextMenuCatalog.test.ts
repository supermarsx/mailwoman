import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {expect,it} from 'vitest';
import {CONTEXT_MENU_CATALOG,CONTEXT_MENU_MODULES} from './contextMenuCatalog.ts';
import type {ContextMenuFamily} from './contextMenuLayout.ts';
it('loads every namespace defining a rendered family command label',()=>{
 const root=join(process.cwd(),'locales/en'),owners=new Map<string,string>();
 for(const file of readdirSync(root).filter(file=>file.endsWith('.ftl')))for(const match of readFileSync(join(root,file),'utf8').matchAll(/^([a-z][a-z0-9-]*)\s*=/gm))owners.set(match[1]!,file.slice(0,-4));
 for(const family of Object.keys(CONTEXT_MENU_CATALOG) as ContextMenuFamily[])for(const item of CONTEXT_MENU_CATALOG[family]){
  const owner=owners.get(item.label);expect(owner,`${family}: ${item.label} is registered`).toBeDefined();expect(new Set(['common','mail','settings','context-menus',...CONTEXT_MENU_MODULES[family]]).has(owner!),`${family}: ${item.label} loads ${owner}`).toBe(true);
 }
});
