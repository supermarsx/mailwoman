import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {fireEvent,render,screen,waitFor,within} from '@solidjs/testing-library';
import {DraftAttachmentOpen} from './DraftAttachmentOpen.tsx';
import {activateAccountPreferences,preferenceAccount,suspendAccountPreferences} from '../../api/accountPreferenceLifecycle.ts';
import {loadAttachmentPolicy,type AttachmentPolicy} from '../../api/attachmentPolicy.ts';
import {fetchObjectUrl} from '../../viewers/attachments.ts';

vi.mock('../../api/attachmentPolicy.ts',async importOriginal=>{
 const actual=await importOriginal<typeof import('../../api/attachmentPolicy.ts')>();
 return {...actual,loadAttachmentPolicy:vi.fn()};
});
vi.mock('../../viewers/attachments.ts',async importOriginal=>{
 const actual=await importOriginal<typeof import('../../viewers/attachments.ts')>();
 return {...actual,fetchObjectUrl:vi.fn()};
});
vi.mock('../../viewers/AttachmentViewer.tsx',()=>({AttachmentViewer:(props:{blobUrl:string})=><span data-testid="draft-file-viewer">{props.blobUrl}</span>}));

const policy:AttachmentPolicy={previewAllowed:true,downloadAllowed:true,maxBytes:0,allowedExtensions:[],allowedMimeTypes:[],blockedExtensions:[],blockedMimeTypes:[],warnExtensions:[],warnMimeTypes:[]};
beforeEach(()=>{
 activateAccountPreferences('a','draft-preview-authority');
 vi.mocked(loadAttachmentPolicy).mockReset();
 vi.mocked(fetchObjectUrl).mockReset().mockResolvedValue('blob:draft-attachment');
});
afterEach(()=>suspendAccountPreferences());

function open(blobId='Udraft-part'){
 render(()=><DraftAttachmentOpen owner={preferenceAccount()} file={{blobId,name:'notes.txt',contentType:'text/plain',size:10}} downloadUrl="/jmap/download/{accountId}/{blobId}/{name}"/>);
 fireEvent.click(screen.getByRole('button',{name:/Open.*notes\.txt/}));
 return screen.getByRole('dialog',{name:/Attachment.*notes\.txt/});
}

it('waits for policy acknowledgement and opens the sandboxed viewer using a preview request',async()=>{
 vi.mocked(loadAttachmentPolicy).mockResolvedValue({...policy,warnExtensions:['txt']});
 const dialog=open();
 const warning=await within(dialog).findByRole('alert');
 expect(warning.textContent).toContain('recommends caution');
 expect(fetchObjectUrl).not.toHaveBeenCalled();
 const proceed=within(dialog).getByRole('button',{name:/continue/i});
 fireEvent.click(proceed);
 expect(await within(dialog).findByTestId('draft-file-viewer')).toHaveTextContent('blob:draft-attachment');
 const url=new URL(vi.mocked(fetchObjectUrl).mock.calls[0]![0]);
 expect(url.pathname).toBe('/jmap/download/a/Udraft-part/notes.txt');
 expect(url.searchParams.get('preview')).toBe('true');
 expect(url.searchParams.get('acknowledgeWarning')).toBe('true');
 suspendAccountPreferences();
 expect(screen.queryByRole('dialog')).toBeNull();
});

it('reads an offline attachment through its local blob handle',async()=>{
 vi.mocked(loadAttachmentPolicy).mockResolvedValue(policy);
 open('mw-local:1234');
 await waitFor(()=>expect(fetchObjectUrl).toHaveBeenCalledWith('mw-local:1234',expect.any(AbortSignal)));
});
