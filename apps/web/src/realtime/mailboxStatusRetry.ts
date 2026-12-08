// The retry action of a mailbox status probe failure (ConnectionToast), kept out of the
// probe module. mailboxStatus.ts lives with the mailbox screen; an import() of it from the
// toast (in core) made core's file name depend on the mailbox chunk's, so every edit in the
// mailbox renamed core and every chunk that imports it (t138). A probe failure exists only
// while mailboxStatus.ts runs its sweep, so it registers the retry when it loads.

export interface MailboxStatusRow {root:string;linkId:string|null;accountId:string;authority:string}
let retry:((row:MailboxStatusRow)=>void)|undefined;

/** Called once by mailboxStatus.ts. */
export function registerMailboxStatusRetry(fn:(row:MailboxStatusRow)=>void):void {retry=fn;}

/** Probe the row's mailbox again now. Does nothing when no sweep has run in this tab. */
export function retryMailboxStatus(row:MailboxStatusRow):void {retry?.(row);}
