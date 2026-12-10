import {expect,it,vi} from 'vitest';
import {ApiError} from '../../api/client.ts';
import {linkedAccountError} from './linkedAccountError.ts';
vi.mock('../../i18n/index.ts',()=>({t:(key:string)=>key}));
it('distinguishes confirmed credential rejection from an unclassified denial',()=>{
 expect(linkedAccountError(new ApiError(401,'Linked mailbox request failed'))).toBe('linked-accounts-error');
 expect(linkedAccountError(new ApiError(401,'Rejected',{code:'linkedPasswordRejected'}))).toBe('linked-accounts-renew-password-rejected');
 expect(linkedAccountError(new ApiError(502,'Unavailable',{code:'linkedBackendUnavailable'}))).toBe('linked-accounts-backend-unavailable');
});
it('keeps specific challenge failures instead of misreporting a password error',()=>{
 expect(linkedAccountError(new ApiError(401,'challenge',{code:'signinChallengeRejected'}))).toBe('linked-accounts-verification-required');
});
