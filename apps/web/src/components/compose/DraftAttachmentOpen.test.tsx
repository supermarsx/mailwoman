import {afterEach,expect,it,vi} from 'vitest';
import {fireEvent,render,screen} from '@solidjs/testing-library';
import {DraftAttachmentOpen} from './DraftAttachmentOpen.tsx';
import {activateAccountPreferences,preferenceAccount,suspendAccountPreferences} from '../../api/accountPreferenceLifecycle.ts';

afterEach(()=>suspendAccountPreferences());

it('offers icon-only preview and download actions with distinct tooltips for local drafts',()=>{
 activateAccountPreferences('a','draft-preview-authority');
 const onOpenAttachment=vi.fn(),onDownloadAttachment=vi.fn();
 const file={blobId:'mw-local:1234',name:'notes.txt',contentType:'text/plain',size:10};
 render(()=><DraftAttachmentOpen owner={preferenceAccount()} file={file} downloadUrl={null}
  onOpenAttachment={onOpenAttachment} onDownloadAttachment={onDownloadAttachment}/>);
 const preview=screen.getByRole('button',{name:/Preview.*notes\.txt.*in a new tab/});
 const download=screen.getByRole('button',{name:/Download.*notes\.txt/});
 for(const action of [preview,download]){
  expect(action.textContent).toBe('');
  expect(action.getAttribute('data-tooltip')).toBe(action.getAttribute('aria-label'));
 }
 fireEvent.click(preview);
 fireEvent.click(download);
 const selection={blobId:file.blobId,name:file.name,mime:file.contentType,size:file.size};
 expect(onOpenAttachment).toHaveBeenCalledExactlyOnceWith(selection);
 expect(onDownloadAttachment).toHaveBeenCalledExactlyOnceWith(selection);
 suspendAccountPreferences();
 fireEvent.click(preview);
 fireEvent.click(download);
 expect(onOpenAttachment).toHaveBeenCalledTimes(1);
 expect(onDownloadAttachment).toHaveBeenCalledTimes(1);
});
