import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@solidjs/testing-library';
import {activateAccountPreferences,preferenceAccount,suspendAccountPreferences} from '../api/accountPreferenceLifecycle.ts';
import {requestSmartArchive,finishSmartArchive,pendingSmartArchive} from '../state/smartArchiveRequest.ts';
import type {SmartArchiveGroup} from '../state/smartArchive.ts';
import {SmartArchiveDialog} from './SmartArchiveDialog.tsx';
vi.mock('../api/settings.ts', async (importOriginal) => ({ ...(await importOriginal<typeof import('../api/settings.ts')>()),settings:()=>({'mail.smartArchive.enabled':{value:true}}),settingsLoadStatus:()=> 'ready',settingsConfirmed:()=>true}));
const group=(extra:Partial<SmartArchiveGroup>={}):SmartArchiveGroup=>({key:'g',label:'alice@example.test',ids:['one','two'],candidates:[{id:'work',name:'Work',count:2,latest:'2026-11-20T12:00:00Z'}],target:'work',fallback:false,accountId:'acct',storageAuthority:'authority-123456789',messages:[{id:'one',subject:'First message',from:'alice@example.test'},{id:'two',subject:'Second message',from:'alice@example.test'}],...extra});
beforeEach(()=>activateAccountPreferences('acct','authority-123456789'));
afterEach(()=>{cleanup();while(pendingSmartArchive())finishSmartArchive();suspendAccountPreferences();});
async function open(groups:SmartArchiveGroup[]){const result=requestSmartArchive(preferenceAccount()!,groups);render(()=><SmartArchiveDialog/>);await screen.findByRole('dialog');return {result};}
it('allows excluding an individual message while accepting its sibling',async()=>{
 const {result}=await open([group()]);fireEvent.click(screen.getByRole('checkbox',{name:'Second message'}));fireEvent.click(screen.getByRole('button',{name:'Smart Archive'}));expect(await result).toMatchObject([{ids:['one'],target:'work',skip:false}]);
});
it('allows skipping the whole group and closes without accepted IDs',async()=>{
 const {result}=await open([group()]);fireEvent.change(screen.getByRole('combobox'),{target:{value:'skip'}});fireEvent.click(screen.getByRole('button',{name:'Keep messages'}));expect(await result).toMatchObject([{ids:[],target:'',skip:true}]);
});
it('requires an explicit remember opt-in and saves the exact captured sender before accepting',async()=>{
 const save=vi.fn(async()=>undefined),{result}=await open([group({rememberRule:save})]);const remember=screen.getByRole('checkbox',{name:/Remember this choice/});expect(remember).not.toBeChecked();fireEvent.click(remember);fireEvent.click(screen.getByRole('button',{name:'Smart Archive'}));await result;expect(save).toHaveBeenCalledWith(expect.objectContaining({sender:'alice@example.test',accountId:'acct',storageAuthority:'authority-123456789',action:'archive',folderId:'work'}));
});
it('keeps review open and performs no archive acceptance if remembering fails',async()=>{
 const save=vi.fn(async()=>{throw new Error('locked');});await open([group({rememberRule:save})]);fireEvent.click(screen.getByRole('checkbox',{name:/Remember this choice/}));fireEvent.click(screen.getByRole('button',{name:'Smart Archive'}));await waitFor(()=>expect(screen.getByRole('alert')).toBeVisible());expect(pendingSmartArchive()).toBeDefined();
});
it('does not offer remembered writes when the source policy is locked',async()=>{
 await open([group({rememberRule:vi.fn(),rulesLocked:true})]);expect(screen.queryByRole('checkbox',{name:/Remember this choice/})).not.toBeInTheDocument();
});

it('cancels a queued request if the authenticated account changes while the picker loads',async()=>{
 const result=requestSmartArchive(preferenceAccount()!,[group()]);render(()=><SmartArchiveDialog/>);activateAccountPreferences('other','different-authority-123');
 expect(await result).toBeUndefined();await waitFor(()=>expect(screen.queryByRole('dialog')).toBeNull());expect(pendingSmartArchive()).toBeUndefined();
});
