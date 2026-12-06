import {beforeEach,expect,it,vi} from 'vitest';
const fixture=vi.hoisted(()=>({map:{} as Record<string,{value:unknown;source:'default'|'user'|'global'}>}));
vi.mock('../api/settings.ts', async (importOriginal) => ({ ...(await importOriginal<typeof import('../api/settings.ts')>()),settings:()=>fixture.map,settingsLoadStatus:()=>'ready',settingsConfirmed:()=>true}));
import {arrangeBulkActions,BULK_ACTION_LAYOUT_KEY,DEFAULT_BULK_ACTION_LAYOUT,isBulkActionLayout} from './bulkActionLayout.ts';
beforeEach(()=>{fixture.map={};});
it('keeps all-matching presets hidden by default and never grants unavailable actions',()=>{
 const available=['archive','delete','all-delete','all-download'].map(id=>({id}));
 expect(arrangeBulkActions(available).map(action=>action.id)).toEqual(['archive','delete']);
 fixture.map[BULK_ACTION_LAYOUT_KEY]={value:['quick:all-download','more:delete','quick:archive'],source:'user'};
 expect(arrangeBulkActions(available.filter(action=>action.id!=='all-download'))).toEqual([{id:'delete',placement:'more'},{id:'archive',placement:'quick'}]);
 fixture.map[BULK_ACTION_LAYOUT_KEY]={value:[],source:'user'};expect(arrangeBulkActions(available)).toEqual([]);
});
it('accepts only unique known IDs with quick or More placement',()=>{
 expect(isBulkActionLayout(DEFAULT_BULK_ACTION_LAYOUT)).toBe(true);expect(isBulkActionLayout(['more:all-delete','quick:all-smart-archive'])).toBe(true);
 for(const value of [['quick:delete','more:delete'],['hidden:archive'],['quick:unknown'],['quick:archive:extra'],[3]])expect(isBulkActionLayout(value)).toBe(false);
});
it('adds enabled Smart Archive to inherited defaults while preserving explicit administrator and user choices',()=>{
 fixture.map['mail.smartArchive.enabled']={value:true,source:'user'};
 const available=[{id:'archive'},{id:'smart-archive'}];expect(arrangeBulkActions(available).map(action=>action.id)).toEqual(['archive','smart-archive']);
 fixture.map[BULK_ACTION_LAYOUT_KEY]={value:['quick:archive'],source:'global'};expect(arrangeBulkActions(available).map(action=>action.id)).toEqual(['archive']);
 fixture.map[BULK_ACTION_LAYOUT_KEY]={value:['quick:smart-archive','quick:archive'],source:'user'};fixture.map['mail.smartArchive.replaceArchive']={value:true,source:'user'};
 expect(arrangeBulkActions(available).map(action=>action.id)).toEqual(['archive']);
});
