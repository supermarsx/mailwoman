/** The registry uses lower-case keyword ids. Never forward system flags as labels. */
export function isComposeLabelId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,127}$/.test(value) && value !== 'mw-followup-completed';
}

export function composeLabelIds(values?: readonly string[]): string[] {
  return [...new Set(values?.filter(isComposeLabelId))].slice(0, 100);
}
