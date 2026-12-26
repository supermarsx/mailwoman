import { allowSendChecks } from './compose/sendChecksTestSettings.ts';
import {chooseComposeFormat,structuredComposeEditor} from './compose/nativeHtmlTestHarness.ts';
import {htmlMessageDocument} from './compose/htmlMessage.ts';
import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor, within } from '@solidjs/testing-library';
import { createEffect, type JSX } from 'solid-js';
import { recipientList } from './compose/recipientTestUtils.ts';
import { Compose } from './Compose.tsx';
import { makeClient } from './appHarness.tsx';
import { createAppState } from '../state/store.ts';
import { AppContext } from '../state/context.ts';
import { clearDrafts,listDrafts,saveDraft } from './compose/drafts-store.ts';
import {createReplyDraftGroups} from './compose/replyDrafts.ts';
import {ReaderReplyState} from './ReplyState.tsx';
import {liveReplyDrafts} from './compose/liveReplyDrafts.ts';
import {preferenceAccount} from '../api/accountPreferenceLifecycle.ts';
import type { ComposeInitial } from './compose/reply.ts';
import type { ComposeCryptoState } from './compose-crypto.tsx';
import type { JmapRequest } from '../api/jmap-types.ts';

beforeEach(()=>clearDrafts());

// The crypto panel is replaced by a stand-in that reports whatever state the
// test put in `cryptoState`, once, when it mounts. The real panel needs key
// lookups and a worker to reach "encryption on, ciphertext ready"; what these
// tests are about is what the composer does with that state.
let cryptoState: ComposeCryptoState | null = null;
vi.mock('./compose-crypto.tsx', async importOriginal => {
  const actual=await importOriginal<typeof import('./compose-crypto.tsx')>();
  return {...actual,
    ComposeCrypto:(props:import('./compose-crypto.tsx').ComposeCryptoProps):JSX.Element=>{
      createEffect(()=>{
        if(cryptoState!==null)props.onChange?.({...cryptoState,draftSource:cryptoState.encryptedDraft?actual.cryptoDraftSource(props.bodyText?.()??'',props.recipients(),props.subject?.()??'',cryptoState.protectSubject,null):null});
      });
      return null as unknown as JSX.Element;
    },
  };
});

const ENCRYPTING = {
  encrypt: true,
  sign: false,
  protectSubject: false,
  capability: 'e2ee',
  canSend: true,
  encryptedDraft: { armoredCiphertext: '-----BEGIN PGP MESSAGE-----\nCIPHER\n-----END PGP MESSAGE-----', encryptedSubjectApplied: false },
  verdicts: [],
  recipients: [],
} as unknown as ComposeCryptoState;

function reply(over: Partial<ComposeInitial> = {}): ComposeInitial {
  return {
    mode: 'reply-all',
    to: 'Alice <alice@example.org>',
    cc: 'bob@example.org',
    subject: 'Re: Plans',
    bodyHtml: '<p></p><p>On 1 Jan 2026, Alice wrote:</p><blockquote><p>original text</p></blockquote>',
    bodyText: '\n\nOn 1 Jan 2026, Alice wrote:\n> original text',
    inReplyTo: ['orig@example.org'],
    references: ['root@example.org', 'orig@example.org'],
    attachments: [],
    quotesDecrypted: false,
    ...over,
  };
}

async function open(initial?: ComposeInitial,resumeDraftId?:string) {
  const client = makeClient();
  const app = createAppState(client);
  const onClose = vi.fn();
  await app.login({ username: 'me@example.org', password: 'p' });
  render(() => (
    <AppContext.Provider value={app}>
      <Compose onClose={onClose} {...(initial !== undefined ? { initial } : {})} {...(resumeDraftId?{resumeDraftId}:{})} />
    </AppContext.Provider>
  ));
  await structuredComposeEditor();
  return { client, app, onClose };
}

function sends(client: ReturnType<typeof makeClient>): JmapRequest[] {
  return vi
    .mocked(client.jmap)
    .mock.calls.map((c) => c[0])
    .filter((r) => r.methodCalls.some((m) => m[0] === 'EmailSubmission/set' && 'create' in m[1]));
}

/** The whole compose+submit request for the harness account (no Drafts or
 *  Sent folder: the draft is held in the inbox and nothing is moved). */
function expectedRequest(draft: Record<string, unknown>, rcptTo: string[], plain = false): JmapRequest['methodCalls'] {
  return [
    [
      'Email/set',
      {
        accountId: 'acct1',
        create: {
          draft: {
            mailboxIds: { inbox: true },
            keywords: { $draft: true, $seen: true },
            from: [{ name: null, email: 'me@example.org' }],
            ...draft,
            ...(plain ? { textBody: [{ partId: 'body', type: 'text/plain' }] } : { htmlBody: [{ partId: 'body', type: 'text/html' }] }),
          },
        },
      },
      'set',
    ],
    [
      'EmailSubmission/set',
      {
        accountId: 'acct1',
        create: {
          send: {
            emailId: '#draft',
            envelope: { mailFrom: { email: 'me@example.org' }, rcptTo: rcptTo.map((email) => ({ email })) },
            mailwomanHoldSeconds: 10,
          },
        },
      },
      'submit',
    ],
  ];
}

describe('Compose opened as a reply or a forward', () => {
  beforeAll(async () => {
    // See Compose.test.tsx: pay for the editor chunk outside a `findBy` budget.
    await import('./compose/RichTextEditor.tsx');
  }, 60_000);

  beforeEach(async () => { await allowSendChecks();
    localStorage.clear();
    cryptoState = null;
  });

  it('a new message has no Cc or Bcc field until asked, and sends neither', { timeout: 20_000 }, async () => {
    const { client, onClose } = await open();
    expect(screen.queryByLabelText('Cc')).toBeNull();
    expect(screen.queryByLabelText('Bcc')).toBeNull();
    expect(screen.getByRole('heading', { name: 'New message' })).toBeInTheDocument();
    await chooseComposeFormat('plain');
    fireEvent.input(screen.getByLabelText('To'), { target: { value: 'you@example.org' } });
    fireEvent.input(screen.getByLabelText('Subject'), { target: { value: 'Hi' } });
    fireEvent.input(screen.getByLabelText('Body'), { target: { value: 'b' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(sends(client)).toHaveLength(1);
    expect(sends(client)[0]!.methodCalls).toEqual(
      expectedRequest(
        { to: [{ name: null, email: 'you@example.org' }], subject: 'Hi', bodyValues: { body: { value: 'b' } } },
        ['you@example.org'], true,
      ),
    );
  });

  it('typed Cc and Bcc go on the draft and into the envelope', async () => {
    const { client, onClose } = await open();
    fireEvent.click(screen.getByTestId('compose-show-cc-bcc'));
    await chooseComposeFormat('plain');
    fireEvent.input(screen.getByLabelText('To'), { target: { value: 'you@example.org' } });
    fireEvent.input(screen.getByLabelText('Cc'), { target: { value: 'Carol <carol@example.org>' } });
    fireEvent.input(screen.getByLabelText('Bcc'), { target: { value: 'dave@example.org; you@example.org' } });
    fireEvent.input(screen.getByLabelText('Subject'), { target: { value: 'Hi' } });
    fireEvent.input(screen.getByLabelText('Body'), { target: { value: 'b' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(sends(client)[0]!.methodCalls).toEqual(
      expectedRequest(
        {
          to: [{ name: null, email: 'you@example.org' }],
          cc: [{ name: 'Carol', email: 'carol@example.org' }],
          bcc: [
            { name: null, email: 'dave@example.org' },
            { name: null, email: 'you@example.org' },
          ],
          subject: 'Hi',
          bodyValues: { body: { value: 'b' } },
        },
        ['you@example.org', 'carol@example.org', 'dave@example.org'], true,
      ),
    );
  });

  it('a Bcc-only message is sent: To is not required', async () => {
    const { client, onClose } = await open();
    fireEvent.click(screen.getByTestId('compose-show-cc-bcc'));
    await chooseComposeFormat('plain');
    fireEvent.input(screen.getByLabelText('Bcc'), { target: { value: 'dave@example.org' } });
    fireEvent.input(screen.getByLabelText('Body'), { target: { value: 'b' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(sends(client)[0]!.methodCalls).toEqual(
      expectedRequest(
        { to: [], bcc: [{ name: null, email: 'dave@example.org' }], subject: '', bodyValues: { body: { value: 'b' } } },
        ['dave@example.org'], true,
      ),
    );
  });

  it('with no recipient in any field nothing is sent and the composer says why', async () => {
    const { client, onClose } = await open();
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Add at least one recipient.');
    expect(sends(client)).toHaveLength(0);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('a reply-all opens with its recipients, subject and quote, and sends them with the thread ids', async () => {
    const { client, onClose } = await open(reply());
    expect(screen.getByRole('heading', { name: 'Reply all' })).toBeInTheDocument();
    expect(recipientList(screen.getByLabelText('To'))).toBe('Alice <alice@example.org>');
    expect(recipientList(screen.getByLabelText('Cc'))).toBe('bob@example.org');
    expect(recipientList(screen.getByLabelText('Bcc'))).toBe('');
    expect((screen.getByLabelText('Subject') as HTMLInputElement).value).toBe('Re: Plans');
    const editor = await structuredComposeEditor();
    expect(editor.querySelector('blockquote')?.textContent).toBe('original text');

    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(sends(client)).toHaveLength(1);
    expect(sends(client)[0]!.methodCalls).toEqual(
      expectedRequest(
        {
          to: [{ name: 'Alice', email: 'alice@example.org' }],
          cc: [{ name: null, email: 'bob@example.org' }],
          inReplyTo: ['orig@example.org'],
          references: ['root@example.org', 'orig@example.org'],
          subject: 'Re: Plans',
          bodyValues: {
            body: {
              value: htmlMessageDocument('<p><br></p><p>On 1 Jan 2026, Alice wrote:</p><blockquote><p>original text</p></blockquote>'),
            },
          },
        },
        ['alice@example.org', 'bob@example.org'],
      ),
    );
  });

  it('a sent reply marks the message it answers; a new message marks nothing', async () => {
    const marks = (client: ReturnType<typeof makeClient>): unknown[] =>
      vi
        .mocked(client.jmap)
        .mock.calls.map((c) => c[0].methodCalls)
        .filter((calls) => calls.length === 1 && calls[0]![0] === 'Email/set' && 'update' in calls[0]![1]);

    const replied = await open(reply({ cc: '', source: { emailId: 'm1', keyword: '$answered' } }));
    await structuredComposeEditor();
    // Precondition: nothing is marked before the send.
    expect(marks(replied.client)).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(replied.onClose).toHaveBeenCalledTimes(1));
    expect(marks(replied.client)).toEqual([
      [['Email/set', { accountId: 'acct1', update: { m1: { 'keywords/$answered': true } } }, 'set']],
    ]);
    cleanup();

    const fresh = await open();
    await chooseComposeFormat('plain');
    fireEvent.input(screen.getByLabelText('To'), { target: { value: 'you@example.org' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(fresh.onClose).toHaveBeenCalledTimes(1));
    expect(marks(fresh.client)).toEqual([]);
  });

  it('seeded HTML goes through the schema again in the editor: an image in it is not sent', async () => {
    const { client, onClose } = await open(
      reply({
        cc: '',
        bodyHtml: '<p>x<img src="http://tracker.example/p.gif" onerror="steal()"></p><script>alert(1)</script>',
      }),
    );
    await structuredComposeEditor();
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    const create = sends(client)[0]!.methodCalls[0]![1]['create'] as Record<string, Record<string, unknown>>;
    const body=(create['draft']!['bodyValues'] as {body:{value:string}}).body.value;
    expect(body).toContain('<p>x</p>');
    expect(body).not.toMatch(/<img|<script|tracker\.example|steal\(/);
    const parsed=new DOMParser().parseFromString(body,'text/html'),baseline=new DOMParser().parseFromString(htmlMessageDocument('<p>x</p>'),'text/html');
    expect(parsed.body.textContent).toBe('x');
    expect(parsed.body.getAttribute('style')).toBe(baseline.body.getAttribute('style'));
    expect(parsed.body.querySelector('[style]')).toBeNull();
  });

  it('a forward opens with the original attachments and sends them by blob id, with no thread ids', async () => {
    const { client, onClose } = await open(
      reply({
        mode: 'forward',
        to: '',
        cc: '',
        subject: 'Fwd: Plans',
        inReplyTo: [],
        references: [],
        bodyHtml: '<p></p><p>---------- Forwarded message ----------</p><p>original text</p>',
        attachments: [
          { name: 'plan.pdf', blobId: 'm1.2', size: 1234, contentType: 'application/pdf' },
          { name: 'notes', blobId: 'm1.3', size: 0, contentType: null },
        ],
      }),
    );
    expect(screen.getByRole('heading', { name: 'Forward' })).toBeInTheDocument();
    expect(screen.getByTestId('compose-attachments')).toHaveTextContent('plan.pdf');
    await structuredComposeEditor();
    fireEvent.input(screen.getByLabelText('To'), { target: { value: 'carol@example.org' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(sends(client)[0]!.methodCalls).toEqual(
      expectedRequest(
        {
          to: [{ name: null, email: 'carol@example.org' }],
          subject: 'Fwd: Plans',
          bodyValues: {
            body: { value: htmlMessageDocument('<p><br></p><p>---------- Forwarded message ----------</p><p>original text</p>') },
          },
          attachments: [
            { blobId: 'm1.2', name: 'plan.pdf', type: 'application/pdf', size: 1234, disposition: 'attachment' },
            { blobId: 'm1.3', name: 'notes', type: 'application/octet-stream', disposition: 'attachment' },
          ],
        },
        ['carol@example.org'],
      ),
    );
  });

  it('auto-saves a reply with its Cc and thread ids, and resuming it brings them back', async () => {
    vi.useFakeTimers();
    try {
      await open(reply());
      await vi.advanceTimersByTimeAsync(900);
    } finally {
      vi.useRealTimers();
    }
    const saved = listDrafts('acct1','test-storage-authority-acct1');
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      to: 'Alice <alice@example.org>',
      cc: 'bob@example.org',
      inReplyTo: ['orig@example.org'],
      references: ['root@example.org', 'orig@example.org'],
      subject: 'Re: Plans',
    });
  });
  it('restores a pending reply source and marks that original only after sending',async()=>{
    const marks=(client:ReturnType<typeof makeClient>)=>vi.mocked(client.jmap).mock.calls.map(call=>call[0].methodCalls).filter(calls=>calls.length===1&&calls[0]![0]==='Email/set'&&'update' in calls[0]![1]);
    saveDraft({id:'saved-reply',accountId:'acct1',storageAuthority:'test-storage-authority-acct1',to:'alice@example.org',subject:'Saved reply',bodyHtml:'<p>Saved text</p>',bodyText:'Saved text',savedAt:1,source:{emailId:'original-message',keyword:'$answered'}});
    const {client,onClose}=await open(undefined,'saved-reply');expect(screen.getByLabelText('Subject')).toHaveValue('Saved reply');expect(marks(client)).toEqual([]);
    fireEvent.click(screen.getByRole('button',{name:'Send'}));await waitFor(()=>expect(onClose).toHaveBeenCalledOnce());
    expect(marks(client)).toEqual([[['Email/set',{accountId:'acct1',update:{'original-message':{'keywords/$answered':true}}},'set']]]);
    expect(listDrafts('acct1','test-storage-authority-acct1')).toEqual([]);
  });
  it.each(['html','rich'] as const)('keeps reply-owned inline images in the draft and %s send payload',async mode=>{
    const inline={cid:'reply-logo@mailwoman',blobId:'uploaded-logo',type:'image/png',name:'reply-image.png',size:24};
    const {client,onClose}=await open(reply({cc:'',bodyHtml:'<p>Reply note</p><blockquote><p>Original with image <img src="cid:reply-logo@mailwoman" alt="Logo"></p></blockquote>',bodyText:'Reply note\nOriginal with image',inline:[inline]}));
    await chooseComposeFormat(mode);await waitFor(()=>expect(document.querySelector('.compose-source iframe, [data-testid="compose-richtext"]')).not.toBeNull());
    await waitFor(()=>expect(listDrafts('acct1','test-storage-authority-acct1')[0]?.inline).toEqual([inline]),{timeout:2500});
    const saved=listDrafts('acct1','test-storage-authority-acct1')[0]!;expect(saved.bodyHtml).toContain('cid:reply-logo@mailwoman');expect(saved.bodyHtml).not.toContain('/api/rc/');
    fireEvent.click(screen.getByRole('button',{name:'Send'}));await waitFor(()=>expect(onClose).toHaveBeenCalledOnce());
    const create=sends(client)[0]!.methodCalls.find(call=>call[0]==='Email/set')![1]['create'] as Record<string,Record<string,unknown>>;
    expect(create['draft']!['attachments']).toEqual([{blobId:'uploaded-logo',cid:'reply-logo@mailwoman',disposition:'inline',type:'image/png',name:'reply-image.png'}]);expect(JSON.stringify(create['draft']!['bodyValues'])).toContain('cid:reply-logo@mailwoman');expect(JSON.stringify(create)).not.toContain('/api/rc/');
  });
});

describe('Compose quoting the decrypted text of an encrypted message', () => {
  beforeAll(async () => {
    await import('./compose/RichTextEditor.tsx');
  }, 60_000);

  beforeEach(async () => { await allowSendChecks();
    localStorage.clear();
    cryptoState = null;
  });

  it('is never written to the local drafts store', async () => {
    vi.useFakeTimers();
    try {
      await open(reply({ quotesDecrypted: true }));
      await vi.advanceTimersByTimeAsync(5_000);
    } finally {
      vi.useRealTimers();
    }
    expect(listDrafts('acct1','test-storage-authority-acct1')).toEqual([]);
    expect(localStorage.getItem('mw.compose.drafts.v2')).toBeNull();
  });
  it('offers a direct live reply control for a protected unsaved reply without storing its contents',async()=>{
    const {app}=await open(reply({quotesDecrypted:true,source:{emailId:'protected-original',keyword:'$answered'}})),openDraft=vi.fn();
    function Pending(){const index=createReplyDraftGroups(app.accountId);return <ReaderReplyState drafts={index().get('protected-original')} onOpen={openDraft}/>;}
    render(()=><Pending/>);
    const button=await screen.findByRole('button',{name:'Open draft'});expect(screen.getByTestId('reader-reply-state')).toHaveTextContent('Reply in progress');
    expect(listDrafts('acct1','test-storage-authority-acct1')).toEqual([]);expect(localStorage.getItem('mw.compose.drafts.v2')).toBeNull();
    fireEvent.click(button);const id=button.getAttribute('data-reply-draft-id');expect(id).toMatch(/^d-/);expect(openDraft).toHaveBeenCalledWith(id);
    expect(liveReplyDrafts(preferenceAccount()!)).toEqual([expect.objectContaining({id,emailId:'protected-original'})]);
    cleanup();expect(liveReplyDrafts(preferenceAccount()!)).toEqual([]);expect(listDrafts('acct1','test-storage-authority-acct1')).toEqual([]);
  });

  it('discards an active private reply from the reader only after confirmation',async()=>{
    const {app,onClose}=await open(reply({quotesDecrypted:true,source:{emailId:'discard-original',keyword:'$answered'}}));
    function Pending(){const index=createReplyDraftGroups(app.accountId);return <ReaderReplyState drafts={index().get('discard-original')}/>;}
    render(()=><Pending/>);
    fireEvent.click(await screen.findByTestId('reader-discard-reply'));
    const dialog=await screen.findByRole('alertdialog',{name:'Discard this reply?'});expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button',{name:'Discard'}));await waitFor(()=>expect(onClose).toHaveBeenCalledOnce());
    expect(listDrafts('acct1','test-storage-authority-acct1')).toEqual([]);expect(JSON.parse(localStorage.getItem('mw.compose.drafts.v2')??'[]')).toEqual([]);
    cleanup();expect(liveReplyDrafts(preferenceAccount()!)).toEqual([]);
  });

  it('asks before sending unencrypted; nothing is sent until the user confirms', async () => {
    const { client, onClose } = await open(reply({ quotesDecrypted: true, cc: '' }));
    await structuredComposeEditor();
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));

    const dialog = await screen.findByRole('alertdialog', { name: 'Send decrypted text without encryption?' });
    expect(dialog).toHaveTextContent('the quoted text would be sent unprotected');
    expect(sends(client)).toHaveLength(0);
    expect(onClose).not.toHaveBeenCalled();

    // Going back closes the question and still sends nothing; asking again asks again.
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(sends(client)).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await screen.findByRole('alertdialog');
    expect(sends(client)).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: 'Send unencrypted' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(sends(client)).toHaveLength(1);
  });

  it('a reply that does not quote decrypted text is sent without the question', async () => {
    const { client, onClose } = await open(reply({ quotesDecrypted: false, cc: '' }));
    await structuredComposeEditor();
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(sends(client)).toHaveLength(1);
  });

  it('an encrypted reply is sent as ciphertext without the question', async () => {
    cryptoState = ENCRYPTING;
    const { client, onClose } = await open(reply({ quotesDecrypted: true, cc: '' }));
    await structuredComposeEditor();
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    const create = sends(client)[0]!.methodCalls[0]![1]['create'] as Record<string, Record<string, unknown>>;
    expect(create['draft']!['bodyValues']).toEqual({
      body: { value: '-----BEGIN PGP MESSAGE-----\nCIPHER\n-----END PGP MESSAGE-----' },
    });
  });

  it('encryption switched on without ciphertext refuses sending rather than falling back to plaintext', async () => {
    cryptoState = { ...ENCRYPTING, encryptedDraft: null };
    const { client } = await open(reply({ quotesDecrypted: true, cc: '' }));
    await structuredComposeEditor();
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Encryption is updating');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(sends(client)).toHaveLength(0);
  });
});

describe('Compose: Bcc on an encrypted message', () => {
  beforeEach(async () => { await allowSendChecks();
    localStorage.clear();
    cryptoState = ENCRYPTING;
  });

  it('is refused with the reason, and nothing is sent', { timeout: 20_000 }, async () => {
    const { client, onClose } = await open();
    fireEvent.click(screen.getByTestId('compose-show-cc-bcc'));
    fireEvent.input(screen.getByLabelText('To'), { target: { value: 'you@example.org' } });
    fireEvent.input(screen.getByLabelText('Bcc'), { target: { value: 'dave@example.org' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'An encrypted message lists the key of every recipient, so a Bcc recipient would be visible to the others.',
    );
    expect(sends(client)).toHaveLength(0);
    expect(onClose).not.toHaveBeenCalled();

    // Precondition of the refusal: the same message without the Bcc is sent.
    fireEvent.input(screen.getByLabelText('Bcc'), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(sends(client)).toHaveLength(1);
  });
});
