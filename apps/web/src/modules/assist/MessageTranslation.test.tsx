import { fireEvent, render, screen } from '@solidjs/testing-library';
import { expect, it, vi } from 'vitest';
import MessageTranslation, { AutomaticMessageTranslation } from './MessageTranslation.tsx';
import type { InvokeResult } from './types.ts';

const source = () => ({account: 'account', folder: 'inbox', subject: 'Hello', content: {text: 'One paragraph.'}});
const result: InvokeResult = {
  text: 'Bonjour\n\n<p>Un paragraphe.</p>',
  disclosure: { endpointHost: 'provider.example', sent: ['your prompt', '1 message excerpt(s)'], withheld: [] },
  actions: [{id: 'unexpected', tool: 'mail.delete', summary: 'Delete the message', wouldSend: false}],
};

it('waits for confirmation, sends a scoped request, and renders only plain translated text', async () => {
  const invoke = vi.fn().mockResolvedValue(result);
  const onDisclosure = vi.fn();
  render(() => <MessageTranslation source={source} current={() => true} service={{invoke}} onDisclosure={onDisclosure} onClose={vi.fn()}/>);
  expect(await screen.findByRole('dialog',{name: 'Translate message with AI'})).toBeVisible();
  expect(invoke).not.toHaveBeenCalled();
  fireEvent.change(screen.getByRole('combobox',{name: 'Language'}),{target:{value:'fr'}});
  fireEvent.click(screen.getByRole('button',{name: 'Translate'}));
  const output = await screen.findByText(/<p>Un paragraphe\.<\/p>/);
  expect(output).toHaveAttribute('lang','fr');
  expect(output.querySelector('p')).toBeNull();
  expect(screen.queryByText('Delete the message')).toBeNull();
  expect(invoke).toHaveBeenCalledWith({capability: 'assistant', prompt: expect.stringContaining('French (fr)'),
    context: [{account: 'account', folder: 'inbox', kind: 'plain', text: 'Hello\n\nOne paragraph.'}]}, undefined, expect.any(AbortSignal));
  expect(onDisclosure).toHaveBeenCalledWith(result.disclosure);
});

it('discards a response when the gateway withholds the message', async () => {
  const invoke = vi.fn().mockResolvedValue({...result, disclosure: {...result.disclosure, withheld: ['outside scope']}});
  render(() => <MessageTranslation source={source} current={() => true} service={{invoke}} onDisclosure={vi.fn()} onClose={vi.fn()}/>);
  fireEvent.click(await screen.findByRole('button',{name: 'Translate'}));
  expect(await screen.findByRole('alert')).toHaveTextContent('current sharing policy');
  expect(screen.queryByText(/Un paragraphe/)).toBeNull();
});

it('aborts in-flight translation when its reader closes or changes', async () => {
  const invoke = vi.fn().mockImplementation(() => new Promise<InvokeResult>(() => {}));
  const {unmount} = render(() => <MessageTranslation source={source} current={() => true} service={{invoke}} onDisclosure={vi.fn()} onClose={vi.fn()}/>);
  fireEvent.click(await screen.findByRole('button',{name: 'Translate'}));
  const signal: AbortSignal = invoke.mock.calls[0]?.[2];
  expect(signal.aborted).toBe(false);
  unmount();
  expect(signal.aborted).toBe(true);
});

it('skips the automatic result if the message is already in the app language', async () => {
  const invoke = vi.fn().mockResolvedValue({...result, text: 'MW_ALREADY_IN_TARGET_LANGUAGE'});
  const recorded = vi.fn();
  render(() => <AutomaticMessageTranslation source={source} current={() => true} service={{invoke}} onDisclosure={recorded}/>);
  await vi.waitFor(() => expect(recorded).toHaveBeenCalledWith(result.disclosure));
  expect(invoke.mock.calls[0]?.[0].prompt).toContain('English (en)');
  expect(screen.queryByText('AI translation')).toBeNull();
});
