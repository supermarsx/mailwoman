// The assistant policy reader for the store's Smart Archive seam (t138). The store is in
// the first download; modules/assist/policy.ts (with the assistant configurations) is
// not: it registers its reader here when it loads, and every screen that can start an
// assistant-based Smart Archive imports it. Until then the seam reports no assistant,
// which Smart Archive treats as the assistant being off.
import type {AssistPolicy} from '../modules/assist/policy.ts';

let read:(()=>AssistPolicy)|undefined;

/** Called once by modules/assist/policy.ts. */
export function provideAssistPolicy(reader:()=>AssistPolicy):void {read=reader;}

/** The current assistant policy, or undefined while policy.ts is not loaded. */
export function currentAssistPolicy():AssistPolicy|undefined {return read?.();}
