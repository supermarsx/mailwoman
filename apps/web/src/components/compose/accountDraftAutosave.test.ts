import {afterEach,expect,it,vi} from 'vitest';
import {createDraftAutosave} from './accountDraftAutosave.ts';
import {DraftSaveError,type DraftEditorState,type AccountDraftDocument} from '../../api/accountDrafts.ts';
it('treats server defaults and reordered JSON as the same saved state',async()=>{
 vi.useFakeTimers();const status=vi.fn();
 const value={...state(),attachments:[{blobId:'owned.1',name:'file',size:2}]} as unknown as DraftEditorState;
 const returned=Object.fromEntries(Object.entries({...value,noticeIds:[],attachPublicKey:false,includeFileHashes:false,attachments:[{blobId:'owned.1',name:'file',size:2,contentType:null}]}).reverse()) as unknown as DraftEditorState;
 const save=vi.fn().mockResolvedValue(saved(returned));
 const controller=createDraftAutosave({id:'draft',transport:{save},current:()=>true,status,failure:vi.fn(),saved:vi.fn()});
 controller.update(value);await vi.advanceTimersByTimeAsync(1000);expect(status).toHaveBeenLastCalledWith('saved');
 controller.update(value);await vi.advanceTimersByTimeAsync(60000);expect(save).toHaveBeenCalledTimes(1);controller.dispose();
});
const state=(subject='draft'):DraftEditorState=>({version:1,identityId:'',to:'unfinished',cc:'',bcc:'',subject,bodyFormat:'plain',bodyHtml:'',bodyText:'unsent',insertedSignatures:[],inReplyTo:[],references:[],attachments:[],inline:[],requestReceipt:false,requestDeliveryReceipt:false,openTracking:false,protectedContent:false});
const saved=(value:DraftEditorState,revision='r1'):AccountDraftDocument=>({id:'draft',accountId:'a',storageAuthority:'authority',revision,emailId:'email',savedAt:1,status:'saved',cleanupPending:false,summary:{subject:value.subject},state:value});
afterEach(()=>vi.useRealTimers());
it('keeps unsaved local edits on explicit conflict without rebasing or retrying',async()=>{
 vi.useFakeTimers();
 const original=state('Original'),local={...state('My offline edits'),bodyText:'Local body'};
 const save=vi.fn().mockRejectedValue(new DraftSaveError('draftConflict'));
 const load=vi.fn(async()=>saved(state('Other device text'),'r2'));
 const status=vi.fn(),failure=vi.fn(),confirmed=vi.fn(),updated=vi.fn();
 const controller=createDraftAutosave({id:'draft',transport:{save,load},current:()=>true,status,failure,saved:confirmed,updated});
 controller.seedRevision('r1',original);
 controller.update(local);
 expect(await controller.flush()).toBe(false);
 expect(save).toHaveBeenCalledWith('draft',expect.any(String),'r1',local);
 expect(controller.revision()).toBe('r1');
 expect(controller.hasConfirmedState()).toBe(true);
 expect(controller.hasPending()).toBe(true);
 expect(status).toHaveBeenLastCalledWith('conflict');
 expect(failure).toHaveBeenCalledExactlyOnceWith('draftConflict');
 await vi.advanceTimersByTimeAsync(300000);
 await controller.refresh();
 expect(await controller.flush()).toBe(false);
 expect(save).toHaveBeenCalledTimes(1);
 expect(load).not.toHaveBeenCalled();
 expect(confirmed).not.toHaveBeenCalled();
 expect(updated).not.toHaveBeenCalled();
 controller.dispose();
});
it('debounces edits and serializes a newer edit behind confirmed revision',async()=>{
 vi.useFakeTimers();let resolve!:(value:AccountDraftDocument)=>void;
 const save=vi.fn().mockImplementationOnce(()=>new Promise<AccountDraftDocument>(done=>resolve=done)).mockImplementation(async(_id,_op,_rev,value)=>saved(value,'r2'));
 const status=vi.fn();const controller=createDraftAutosave({id:'draft',transport:{save},current:()=>true,status,failure:vi.fn(),saved:vi.fn(),operation:()=> 'operation'});
 controller.update(state('one'));await vi.advanceTimersByTimeAsync(700);controller.update(state('two'));await vi.advanceTimersByTimeAsync(1000);expect(save).toHaveBeenCalledTimes(1);
 controller.update(state('three'));resolve(saved(state('two')));await vi.advanceTimersByTimeAsync(0);await vi.advanceTimersByTimeAsync(1000);
 expect(save).toHaveBeenCalledTimes(2);expect(save.mock.calls[1]?.[2]).toBe('r1');expect(save.mock.calls[1]?.[3].subject).toBe('three');expect(status).toHaveBeenLastCalledWith('saved');controller.dispose();
});
it('never retries a network-uncertain APPEND even after later edits or manual save',async()=>{
 vi.useFakeTimers();const save=vi.fn().mockRejectedValue(new TypeError('connection lost'));const failure=vi.fn();
 const controller=createDraftAutosave({id:'draft',transport:{save},current:()=>true,status:vi.fn(),failure,saved:vi.fn()});controller.update(state());await vi.advanceTimersByTimeAsync(1000);controller.update(state('new'));await vi.advanceTimersByTimeAsync(60000);await controller.flush();
 expect(save).toHaveBeenCalledTimes(1);expect(failure).toHaveBeenCalledWith('draftSaveUncertain');controller.dispose();
});
it('periodic saving does not slide with every letter; manual mode never schedules',async()=>{
 vi.useFakeTimers();const save=vi.fn().mockImplementation(async(_id,_op,_rev,value)=>saved(value));const controller=createDraftAutosave({id:'draft',transport:{save},current:()=>true,status:vi.fn(),failure:vi.fn(),saved:vi.fn()});
 controller.configure({mode:'periodic',intervalSecs:5,debounceMs:500});controller.update(state('a'));await vi.advanceTimersByTimeAsync(4000);controller.update(state('ab'));await vi.advanceTimersByTimeAsync(1000);expect(save).toHaveBeenCalledTimes(1);
 controller.configure({mode:'manual',intervalSecs:5,debounceMs:500});controller.update(state('abc'));await vi.advanceTimersByTimeAsync(60000);expect(save).toHaveBeenCalledTimes(1);await controller.flush();expect(save).toHaveBeenCalledTimes(2);controller.dispose();
});
it('drops late acknowledgement and scheduled writes after account authority changes',async()=>{
 vi.useFakeTimers();let current=true;let resolve!:(value:AccountDraftDocument)=>void;const callback=vi.fn();const save=vi.fn(()=>new Promise<AccountDraftDocument>(done=>resolve=done));
 const controller=createDraftAutosave({id:'draft',transport:{save},current:()=>current,status:vi.fn(),failure:vi.fn(),saved:callback});controller.update(state());await vi.advanceTimersByTimeAsync(1000);current=false;resolve(saved(state()));await vi.advanceTimersByTimeAsync(0);expect(callback).not.toHaveBeenCalled();controller.update(state('other'));await vi.advanceTimersByTimeAsync(60000);expect(save).toHaveBeenCalledTimes(1);controller.dispose();
});
it('preparation refusal reports failure without automatically looping',async()=>{
 vi.useFakeTimers();const save=vi.fn().mockRejectedValue(new DraftSaveError('draftPreparationRefused'));const controller=createDraftAutosave({id:'draft',transport:{save},current:()=>true,status:vi.fn(),failure:vi.fn(),saved:vi.fn()});controller.update(state());await vi.advanceTimersByTimeAsync(60000);expect(save).toHaveBeenCalledTimes(1);controller.dispose();
});

it('suspends pending plaintext saves and waits for an already-started save before sending',async()=>{
 vi.useFakeTimers();let resolve!:(value:AccountDraftDocument)=>void;const save=vi.fn(()=>new Promise<AccountDraftDocument>(done=>resolve=done));
 const controller=createDraftAutosave({id:'draft',transport:{save},current:()=>true,status:vi.fn(),failure:vi.fn(),saved:vi.fn()});
 controller.update(state());controller.suspend(true);await vi.advanceTimersByTimeAsync(2000);expect(save).not.toHaveBeenCalled();
 controller.suspend(false);await vi.advanceTimersByTimeAsync(1000);expect(save).toHaveBeenCalledTimes(1);
 controller.update(state('edited while saving'));controller.suspend(true);let settled=false;void controller.settled().then(()=>settled=true);await vi.advanceTimersByTimeAsync(0);expect(settled).toBe(false);
 resolve(saved(state()));await vi.advanceTimersByTimeAsync(0);expect(settled).toBe(true);await vi.advanceTimersByTimeAsync(60000);expect(save).toHaveBeenCalledTimes(1);controller.dispose();
});
it('checks the uncertain save before uploading the latest exact editor state',async()=>{
 vi.useFakeTimers();const original=state('one'),latest={...state('two'),bodyText:'Every letter 🙂  \nNext line\n',to:'still typing@',cc:'x@',bodyHtml:'<p>Every letter 🙂  </p>'};
 const save=vi.fn().mockRejectedValueOnce(new TypeError('timeout')).mockImplementation(async(_id,_op,_revision,value)=>saved(value,'r2'));
 const load=vi.fn().mockResolvedValue(saved(original)),status=vi.fn();
 const controller=createDraftAutosave({id:'draft',transport:{save,load},current:()=>true,status,failure:vi.fn(),saved:vi.fn()});
 controller.update(original);await vi.advanceTimersByTimeAsync(1000);controller.update(latest);await vi.advanceTimersByTimeAsync(30000);
 expect(load).toHaveBeenCalledTimes(1);expect(save).toHaveBeenCalledTimes(2);expect(save.mock.calls[1]?.[2]).toBe('r1');expect(save.mock.calls[1]?.[3]).toEqual(latest);expect(status).toHaveBeenLastCalledWith('saved');controller.dispose();
});
it.each([
 {case:'matching',operationId:'our-operation',canConfirm:true},
 {case:'different',operationId:'another-operation',canConfirm:false},
 {case:'missing',operationId:undefined,canConfirm:false},
])('uses a $case operation ID to decide whether changed attachment blob references belong to the attempted save',async({operationId,canConfirm})=>{
 vi.useFakeTimers();
 const attachment={blobId:'local-upload',name:'notes.txt',size:16,contentType:'text/plain'};
 const original={...state('Sending notes'),attachments:[attachment]};
 const committedState={...original,attachments:[{...attachment,blobId:'server-blob'}]};
 const committed={...saved(committedState,'r2'),...(operationId?{operationId}:{})};
 const newer={...original,bodyText:'Local text added after the request'};
 const load=vi.fn().mockResolvedValue(committed);
 const save=vi.fn().mockRejectedValueOnce(new TypeError('response lost'))
  .mockImplementation(async(_id,_op,_rev,value)=>saved(value,'r3'));
 const status=vi.fn(),failure=vi.fn(),confirmed=vi.fn(),updated=vi.fn();
 const operation=vi.fn().mockReturnValueOnce('our-operation').mockReturnValueOnce('next-operation');
 const controller=createDraftAutosave({id:'draft',transport:{save,load},current:()=>true,status,failure,saved:confirmed,updated,operation});
 controller.seedRevision('r1',state('Earlier version'));
 controller.update(original);
 expect(await controller.flush()).toBe(false);
 controller.update(newer);
 await vi.advanceTimersByTimeAsync(30000);
 expect(load).toHaveBeenCalledExactlyOnceWith('draft');
 expect(save).toHaveBeenNthCalledWith(1,'draft','our-operation','r1',original);
 expect(updated).not.toHaveBeenCalled();
 if(canConfirm){
  expect(confirmed).toHaveBeenNthCalledWith(1,original,committed);
  expect(save).toHaveBeenNthCalledWith(2,'draft','next-operation','r2',{...newer,attachments:committedState.attachments});
  expect(controller.revision()).toBe('r3');
  expect(controller.hasPending()).toBe(false);
  expect(status).toHaveBeenLastCalledWith('saved');
 }else{
  expect(confirmed).not.toHaveBeenCalled();
  expect(save).toHaveBeenCalledTimes(1);
  expect(controller.revision()).toBe('r1');
  expect(controller.hasPending()).toBe(true);
  expect(status).toHaveBeenLastCalledWith('conflict');
  expect(failure).toHaveBeenLastCalledWith('draftConflict');
 }
 controller.dispose();
});
it('keeps checking with backoff without duplicate APPENDs or repeated warning toasts',async()=>{
 vi.useFakeTimers();const save=vi.fn().mockRejectedValue(new TypeError('timeout')),load=vi.fn().mockResolvedValue({...saved(state()),status:'uncertain',revision:null}),failure=vi.fn();
 const controller=createDraftAutosave({id:'draft',transport:{save,load},current:()=>true,status:vi.fn(),failure,saved:vi.fn()});controller.update(state());await vi.advanceTimersByTimeAsync(1000);
 await vi.advanceTimersByTimeAsync(30000);expect(load).toHaveBeenCalledTimes(1);controller.update(state('newest'));await vi.advanceTimersByTimeAsync(59000);expect(load).toHaveBeenCalledTimes(1);await vi.advanceTimersByTimeAsync(1000);expect(load).toHaveBeenCalledTimes(2);expect(save).toHaveBeenCalledTimes(1);expect(failure).toHaveBeenCalledTimes(1);controller.dispose();
});
it('preserves local edits when the acknowledged copy was removed before reconciliation',async()=>{
 vi.useFakeTimers();
 const save=vi.fn().mockRejectedValue(new DraftSaveError('draftSaveUncertain'));
 const load=vi.fn().mockResolvedValue({...saved(state()),backingDraftPresent:false});
 const status=vi.fn(),confirmed=vi.fn(),updated=vi.fn();
 const controller=createDraftAutosave({id:'draft',transport:{save,load},current:()=>true,status,failure:vi.fn(),saved:confirmed,updated});
 controller.update(state());await controller.flush();
 controller.update(state('Preserve this edit'));await controller.flush();
 await vi.advanceTimersByTimeAsync(300_000);
 expect(status).toHaveBeenLastCalledWith('removed');
 expect(controller.hasPending()).toBe(true);
 expect(save).toHaveBeenCalledOnce();
 expect(load).toHaveBeenCalledOnce();
 expect(confirmed).not.toHaveBeenCalled();
 expect(updated).not.toHaveBeenCalled();
 controller.dispose();
});
it('can write an uncertain browser recovery copy when the server revision still matches',async()=>{
 vi.useFakeTimers();
 const latest=state('Latest browser copy');
 const save=vi.fn().mockImplementation(async(_id,_op,_rev,value)=>saved(value,'r2'));
 const load=vi.fn().mockResolvedValue(saved(state('Old'),'r1'));
 const controller=createDraftAutosave({id:'draft',transport:{save,load},current:()=>true,status:vi.fn(),failure:vi.fn(),saved:vi.fn()});
 controller.seedRevision('r1');controller.seedUncertain();controller.update(latest);
 await vi.advanceTimersByTimeAsync(30000);
 expect(load).toHaveBeenCalledOnce();
 expect(save).toHaveBeenCalledExactlyOnceWith('draft',expect.any(String),'r1',latest);
 expect(controller.revision()).toBe('r2');
 controller.dispose();
});

it.each(['saved','refused'] as const)('preserves an uncertain browser recovery copy when the newer revision is %s',async remoteStatus=>{
 vi.useFakeTimers();
 const original=state('Old');
 const save=vi.fn(),status=vi.fn(),failure=vi.fn(),updated=vi.fn();
 const load=vi.fn().mockResolvedValue({...saved(state('Other device'),'r2'),status:remoteStatus});
 const controller=createDraftAutosave({id:'draft',transport:{save,load},current:()=>true,status,failure,saved:vi.fn(),updated});
 controller.seedRevision('r1',original);controller.seedUncertain();controller.update(state('Latest browser copy'));
 await vi.advanceTimersByTimeAsync(300000);
 expect(load).toHaveBeenCalledExactlyOnceWith('draft');
 expect(save).not.toHaveBeenCalled();
 expect(updated).not.toHaveBeenCalled();
 expect(controller.revision()).toBe('r1');
 expect(controller.hasConfirmedState()).toBe(true);
 expect(controller.hasPending()).toBe(true);
 expect(status).toHaveBeenLastCalledWith('conflict');
 expect(failure).toHaveBeenCalledExactlyOnceWith('draftConflict');
 controller.dispose();
});
it('retries an initial request that never claimed a server draft',async()=>{
 vi.useFakeTimers();const save=vi.fn().mockRejectedValueOnce(new TypeError('offline')).mockImplementation(async(_id,_op,_rev,value)=>saved(value));const load=vi.fn().mockRejectedValue(new DraftSaveError('draftNotFound'));
 const controller=createDraftAutosave({id:'draft',transport:{save,load},current:()=>true,status:vi.fn(),failure:vi.fn(),saved:vi.fn()});controller.update(state());await vi.advanceTimersByTimeAsync(31000);expect(save).toHaveBeenCalledTimes(2);expect(save.mock.calls[1]?.[2]).toBeNull();controller.dispose();
});
it('cancels recovery polling while offline, disposed or outside its account authority',async()=>{
 vi.useFakeTimers();let current=true;const load=vi.fn().mockResolvedValue(saved(state())),save=vi.fn().mockRejectedValue(new TypeError('offline'));
 const controller=createDraftAutosave({id:'draft',transport:{save,load},current:()=>current,status:vi.fn(),failure:vi.fn(),saved:vi.fn()});controller.update(state());await vi.advanceTimersByTimeAsync(1000);controller.suspend(true);await vi.advanceTimersByTimeAsync(300000);expect(load).not.toHaveBeenCalled();controller.suspend(false);current=false;await vi.advanceTimersByTimeAsync(300000);expect(load).not.toHaveBeenCalled();controller.dispose();
});

it('keeps letters typed while server confirmation is in flight',async()=>{
 vi.useFakeTimers();let confirm!:(document:AccountDraftDocument)=>void;const load=vi.fn(()=>new Promise<AccountDraftDocument>(resolve=>{confirm=resolve;}));
 const save=vi.fn().mockRejectedValueOnce(new TypeError('lost confirmation')).mockImplementation(async(_id,_op,_rev,value)=>saved(value,'r2'));
 const controller=createDraftAutosave({id:'draft',transport:{save,load},current:()=>true,status:vi.fn(),failure:vi.fn(),saved:vi.fn()});controller.update(state('old'));await vi.advanceTimersByTimeAsync(31000);
 const latest={...state('new'),bodyText:'Typed during the check 🙂  '};controller.update(latest);confirm(saved(state('old')));await vi.advanceTimersByTimeAsync(0);
 expect(save.mock.calls[1]?.[3]).toEqual(latest);controller.dispose();
});

it('refreshes a clean draft from another device and uses its revision on the next save',async()=>{
 const original=state('Original');
 const remoteBody={...state('Other device'),bodyText:'A new body\nfrom another device'};
 const remote=saved(remoteBody,'r2');
 const load=vi.fn().mockResolvedValue(remote);
 const save=vi.fn().mockImplementation(async(_id,_op,_rev,value)=>saved(value,'r3'));
 const status=vi.fn(),failure=vi.fn(),updated=vi.fn(),confirmed=vi.fn();
 const controller=createDraftAutosave({id:'draft',transport:{save,load},current:()=>true,status,failure,saved:confirmed,updated});
 controller.seedRevision('r1',original);
 await controller.refresh();
 await controller.refresh();
 expect(updated).toHaveBeenCalledExactlyOnceWith(remote);
 expect(status).toHaveBeenLastCalledWith('saved');
 expect(failure).not.toHaveBeenCalled();
 expect(save).not.toHaveBeenCalled();
 expect(confirmed).not.toHaveBeenCalled();
 expect(controller.revision()).toBe('r2');
 expect(controller.update(remoteBody)).toBe(true);
 expect(controller.hasPending()).toBe(false);
 const local={...remoteBody,bodyText:`${remoteBody.bodyText}\nMy addition`};
 controller.update(local);
 expect(await controller.flush()).toBe(true);
 expect(save).toHaveBeenCalledExactlyOnceWith('draft',expect.any(String),'r2',local);
 controller.dispose();
});

it('preserves edits made while a remote refresh is in flight',async()=>{
 vi.useFakeTimers();
 let resolve!:(document:AccountDraftDocument)=>void;
 const original=state('Original');
 const load=vi.fn(()=>new Promise<AccountDraftDocument>(done=>resolve=done));
 const save=vi.fn(),updated=vi.fn(),status=vi.fn(),failure=vi.fn();
 const controller=createDraftAutosave({id:'draft',transport:{save,load},current:()=>true,status,failure,saved:vi.fn(),updated});
 controller.seedRevision('r1',original);
 const refresh=controller.refresh();
 controller.update({...original,bodyText:'Unsaved local text'});
 resolve(saved({...original,bodyText:'Other device text'},'r2'));
 await refresh;
 await vi.advanceTimersByTimeAsync(60000);
 expect(controller.revision()).toBe('r1');
 expect(controller.hasConfirmedState()).toBe(true);
 expect(controller.hasPending()).toBe(true);
 expect(status).toHaveBeenLastCalledWith('conflict');
 expect(failure).toHaveBeenCalledExactlyOnceWith('draftConflict');
 expect(updated).not.toHaveBeenCalled();
 expect(save).not.toHaveBeenCalled();
 controller.dispose();
});

it('ignores a foreign draft result and a late refresh after the account changes',async()=>{
 let resolve!:(document:AccountDraftDocument)=>void;
 let current=true;
 const original=state('Original');
 const load=vi.fn().mockResolvedValueOnce({...saved(state('Wrong draft'),'r2'),id:'other-draft'})
  .mockImplementationOnce(()=>new Promise<AccountDraftDocument>(done=>resolve=done));
 const save=vi.fn(),updated=vi.fn(),status=vi.fn(),failure=vi.fn();
 const controller=createDraftAutosave({id:'draft',transport:{save,load},current:()=>current,status,failure,saved:vi.fn(),updated});
 controller.seedRevision('r1',original);
 status.mockClear();
 await controller.refresh();
 const refresh=controller.refresh();
 current=false;
 resolve(saved(state('From the previous account'),'r3'));
 await refresh;
 await controller.refresh();
 expect(load).toHaveBeenCalledTimes(2);
 expect(controller.revision()).toBe('r1');
 expect(controller.hasConfirmedState()).toBe(true);
 expect(updated).not.toHaveBeenCalled();
 expect(status).not.toHaveBeenCalled();
 expect(failure).not.toHaveBeenCalled();
 expect(save).not.toHaveBeenCalled();
 controller.dispose();
});
it('revision() follows each confirmed save',async()=>{
 const save=vi.fn().mockImplementationOnce(async(_id,_operation,_revision,value)=>saved(value,'r1')).mockRejectedValueOnce(new DraftSaveError('draftSaveRefused'));
 const controller=createDraftAutosave({id:'draft',transport:{save},current:()=>true,status:vi.fn(),failure:vi.fn(),saved:vi.fn()});
 expect(controller.revision()).toBeNull();
 controller.update(state('one'));expect(await controller.flush()).toBe(true);expect(controller.revision()).toBe('r1');
 controller.update(state('two'));expect(await controller.flush()).toBe(false);expect(controller.revision()).toBe('r1');
 controller.dispose();
});
