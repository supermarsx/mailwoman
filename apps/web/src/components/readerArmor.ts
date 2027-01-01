import { createMemo, type Accessor } from 'solid-js';
import type { Email } from '../api/jmap-types.ts';

const BEGIN = '-----BEGIN PGP MESSAGE-----';
const END = '-----END PGP MESSAGE-----';

/** Flag/read patches replace the email but retain its immutable body values. */
export function createReaderArmor(source: Accessor<Email['bodyValues']>): Accessor<string | null> {
  const parts = createMemo(source);
  return createMemo(() => {
    for (const { value } of Object.values(parts() ?? {})) {
      if (typeof value !== 'string') continue;
      const start = value.indexOf(BEGIN);
      if (start < 0) continue;
      // Only scan for the end once, even in a long, incomplete quoted thread.
      const end = value.indexOf(END, start + BEGIN.length);
      if (end >= 0) return value.slice(start, end + END.length);
    }
    return null;
  });
}
