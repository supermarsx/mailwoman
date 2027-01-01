import { createRoot, createSignal } from 'solid-js';
import { expect, it } from 'vitest';
import type { Email } from '../api/jmap-types.ts';
import { createReaderArmor } from './readerArmor.ts';

const begin = '-----BEGIN PGP MESSAGE-----';
const end = '-----END PGP MESSAGE-----';

it('takes the first complete armor block in one part, preserving its exact text', () => {
  createRoot(dispose => {
    const first = `${begin}\r\nabc\r\n${end}`;
    const armor = createReaderArmor(() => ({
      incomplete: { value: begin.repeat(2048) },
      orphan: { value: end },
      complete: { value: `<pre>${first}</pre> ${begin}next${end}` },
    }));
    expect(armor()).toBe(first);
    dispose();
  });
});

it('reads each part once across metadata patches and reacts to a replaced body', () => {
  createRoot(dispose => {
    let reads = 0;
    const text = 'message'.repeat(150_000);
    const [email, setEmail] = createSignal<Pick<Email, 'bodyValues' | 'id'> | null>(null);
    const armor = createReaderArmor(() => email()?.bodyValues);
    expect(armor()).toBeNull();
    const message = { id: 'm1', bodyValues: { a: { get value() { reads++; return text; } } } };
    setEmail(message);
    for (let i = 0; i < 10; i++) setEmail({ ...message });
    expect(armor()).toBeNull();
    expect(reads).toBe(1);
    for (const payload of ['one', 'two', 'one']) {
      const value = begin + payload + end;
      setEmail({ id: message.id, bodyValues: { a: { value } } });
      expect(armor()).toBe(value);
    }
    setEmail(null);
    expect(armor()).toBeNull();
    dispose();
  });
});
