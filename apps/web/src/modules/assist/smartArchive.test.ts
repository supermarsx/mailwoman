import {expect,it,vi} from 'vitest';
import {suggestArchiveFolder} from './smartArchive.ts';
import {ASSIST_DEFAULTS} from './policy.ts';
import {AssistService} from './service.ts';
import type {Email} from '../../api/jmap-types.ts';
const email={id:'m',to:[],receivedAt:'2026-11-28T10:00:00Z',from:[{name:'Alice',email:'a@example.com'}],subject:'Project Phoenix',preview:'Can we send the budget?',mailboxIds:{inbox:true}} as Email;
const folders=[{id:'work',name:'Work / Phoenix',count:3,latest:''}];
function service(answer:string){const service=new AssistService();vi.spyOn(service,'getConfig').mockResolvedValue({availability:'enabled',capabilities:['assistant'],endpointHost:'provider.test',includeE2ee:false,includeAttachments:false});const invoke=vi.spyOn(service,'invoke').mockResolvedValue({text:answer,actions:[],disclosure:{endpointHost:'provider.test',sent:[],withheld:[]}});return {service,invoke};}
it('passes bounded message previews and folder-scoped names with exact prompt rules',async()=>{
 const mock=service('{"folderId":"work"}'),disclosure=vi.fn();
 expect(await suggestArchiveFolder(email,[email],folders,'acct',{service:mock.service,policy:{...ASSIST_DEFAULTS,allowArchive:true,archiveInstructions:'Keep projects together'},onDisclosure:disclosure})).toBe('work');
 const request=mock.invoke.mock.calls[0]![0];expect(request.prompt).toContain('Keep projects together');expect(request.prompt).not.toContain('Work / Phoenix');
 expect(request.context).toHaveLength(2);expect(request.context[1]).toMatchObject({account:'acct',folder:'work',kind:'plain'});expect(disclosure).toHaveBeenCalledOnce();
});
it('refuses invented destinations and privacy-disabled context before invocation',async()=>{
 const mock=service('{"folderId":"inbox"}');
 await expect(suggestArchiveFolder(email,[],folders,'acct',{service:mock.service,policy:{...ASSIST_DEFAULTS,allowArchive:true}})).rejects.toThrow('destination');
 mock.invoke.mockClear();await expect(suggestArchiveFolder(email,[],folders,'acct',{service:mock.service,policy:{...ASSIST_DEFAULTS,allowArchive:true,includeMessageContext:false}})).rejects.toThrow('unavailable');expect(mock.invoke).not.toHaveBeenCalled();
});
