import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {activateAccountPreferences,suspendAccountPreferences} from './accountPreferenceLifecycle.ts';
import {downloadMatchingMessages} from './matchingMessageExport.ts';
const mocks=vi.hoisted(()=>({fetch:vi.fn(),native:false}));
vi.mock('./http.ts',()=>({apiFetch:mocks.fetch}));
vi.mock('./serverAddress.ts',()=>({isNativeAuth:()=>mocks.native}));
vi.mock('./linkedMailboxSession.ts',()=>({activeLinkedMailbox:()=>null}));
vi.mock('./transport.ts',()=>({transportBase:()=>''}));
beforeEach(()=>{activateAccountPreferences('account','authority_abcdefghijklmnop');mocks.native=false;mocks.fetch.mockReset();});
afterEach(()=>{suspendAccountPreferences();vi.restoreAllMocks();});
const prepared=(messages=2)=>Response.json({downloadId:'0123456789abcdef',messages,bytes:100,expiresAt:new Date(Date.now()+600000).toISOString()});
it('prepares exact IDs and streams through an ordinary authenticated anchor without buffering ZIP bytes',async()=>{
 mocks.fetch.mockResolvedValue(prepared());let clicked='';vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(function(this:HTMLAnchorElement){clicked=this.href;expect(this.isConnected).toBe(true);});
 await downloadMatchingMessages(['offscreen','visible'],()=>true,new AbortController().signal);
 expect(mocks.fetch).toHaveBeenCalledWith('/api/export/selection',expect.objectContaining({method:'POST',body:'{"ids":["offscreen","visible"]}'}));expect(clicked).toContain('/api/export/selection/0123456789abcdef.zip');expect(document.querySelector('a[download="messages.zip"]')).toBeNull();
});
it('refuses native bearer downloads, duplicates and explicit server limits without starting a misleading download',async()=>{
 const click=vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});mocks.native=true;
 await expect(downloadMatchingMessages(['one'],()=>true,new AbortController().signal)).rejects.toMatchObject({status:501,code:'nativeDownloadUnavailable'});expect(mocks.fetch).not.toHaveBeenCalled();mocks.native=false;
 await expect(downloadMatchingMessages(['one','one'],()=>true,new AbortController().signal)).rejects.toThrow('snapshot size');expect(mocks.fetch).not.toHaveBeenCalled();mocks.fetch.mockResolvedValue(new Response('',{status:413}));await expect(downloadMatchingMessages(['one'],()=>true,new AbortController().signal)).rejects.toMatchObject({status:413});expect(click).not.toHaveBeenCalled();
});
it('blocks a late prepared response after account or query replacement and rejects truncated manifests',async()=>{
 const click=vi.spyOn(HTMLAnchorElement.prototype,'click').mockImplementation(()=>{});mocks.fetch.mockImplementation(async()=>{activateAccountPreferences('different');return prepared();});await expect(downloadMatchingMessages(['one','two'],()=>true,new AbortController().signal)).rejects.toMatchObject({name:'AbortError'});expect(click).not.toHaveBeenCalled();
 activateAccountPreferences('account','authority_abcdefghijklmnop');mocks.fetch.mockResolvedValue(prepared(1));await expect(downloadMatchingMessages(['one','two'],()=>true,new AbortController().signal)).rejects.toThrow('Invalid complete selection export');expect(click).not.toHaveBeenCalled();
});
