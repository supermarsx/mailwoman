/**
 * Local to one reader and one comparison site. Compare the full strings exactly
 * without serializing them or relying on a digest for a consent decision.
 * Only the latest tuple is kept. A -> B -> A cannot revive a previous grant.
 * Call with no arguments when the reader clears its content.
 */
export function createReaderTextRevision() {
  let previous: readonly (string | null | undefined)[] = [];
  let revision = 0;
  return (...values: (string | null | undefined)[]): number => {
    if (previous.length !== values.length || values.some((value, i) => value !== previous[i])) {
      previous = values;
      revision++;
    }
    return revision;
  };
}
