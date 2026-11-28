import {expect,it} from 'vitest';
import {responseFor} from './jmapWire.ts';
it('preserves typed retry details without changing the existing error message',()=>{
 try{responseFor({sessionState:'s',methodResponses:[['error',{type:'serverFail',code:'searchIndexWarming',description:'Try shortly',retryAfterSeconds:2},'q']]},'q');throw new Error('Expected refusal');}catch(error){expect(error).toMatchObject({message:'JMAP method error: serverFail Try shortly',code:'searchIndexWarming',retryAfterSeconds:2});}
});
