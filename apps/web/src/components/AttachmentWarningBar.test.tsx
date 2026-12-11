import {beforeEach,expect,it,vi} from 'vitest';
import {fireEvent,render,screen} from '@solidjs/testing-library';
import {createSignal,Show} from 'solid-js';
import {AttachmentWarningBar} from './AttachmentWarningBar.tsx';
const fixture=vi.hoisted(()=>({settings:{} as Record<string,{value:unknown}>}));
vi.mock('../api/settings.ts', async (importOriginal) => ({ ...(await importOriginal<typeof import('../api/settings.ts')>()),settings:()=>fixture.settings}));
vi.mock('../api/attachmentPolicy.ts',()=>({loadAttachmentPolicy:async()=>({}),attachmentDecision:()=>({allowed:true,warning:false})}));
beforeEach(()=>{fixture.settings={};});
const parts=[{name:'invoice.pdf.exe',type:'application/octet-stream',size:100,partId:'1',blobId:'file'}];
it('shows risky filenames and double-extension explanations without fetching attachment bytes',()=>{render(()=><AttachmentWarningBar parts={parts}/>);expect(screen.getByRole('note')).toHaveTextContent('invoice.pdf.exe');expect(screen.getByRole('note')).toHaveTextContent('Attachment security warnings');});
it('honors a user hiding the warning bar',()=>{fixture.settings={'mail.attachmentWarnings':{value:false}};render(()=><AttachmentWarningBar parts={parts}/>);expect(screen.queryByRole('note')).not.toBeInTheDocument();});
it('administrator enforcement restores warning categories hidden by user choices',()=>{fixture.settings={'mail.attachmentWarnings':{value:false},'mail.attachmentWarningTypes':{value:[]},'mail.attachmentWarningsRequired':{value:true}};render(()=><AttachmentWarningBar parts={parts}/>);expect(screen.getByRole('note')).toHaveTextContent('invoice.pdf.exe');expect(screen.queryByRole('button',{name:'Close'})).not.toBeInTheDocument();});

it('dismisses the warning for the current message and shows it again for a different message',()=>{
 const [message,setMessage]=createSignal('first');
 render(()=><Show when={message()} keyed><AttachmentWarningBar parts={parts}/></Show>);
 fireEvent.click(screen.getByRole('button',{name:'Close'}));
 expect(screen.queryByRole('note')).not.toBeInTheDocument();
 setMessage('second');
 expect(screen.getByRole('note')).toHaveTextContent('invoice.pdf.exe');
});

it('shows newly detected warnings after a dismissal',()=>{
 const [attachments,setAttachments]=createSignal(parts);
 render(()=><AttachmentWarningBar parts={attachments()}/>);
 fireEvent.click(screen.getByRole('button',{name:'Close'}));
 setAttachments([...parts,{...parts[0]!,name:'report.pdf.exe',partId:'2',blobId:'another-file'}]);
 expect(screen.getByRole('note')).toHaveTextContent('report.pdf.exe');
});
