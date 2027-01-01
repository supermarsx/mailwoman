/** Format the RFC 5322-ish display label a composer would insert. */
export function suggestionDisplay(name: string, email: string): string {
  const trimmed = name.trim();
  const phrase = /[",;<>\\]/.test(trimmed) ? `"${trimmed.replace(/["\\]/g, '\\$&')}"` : trimmed;
  return trimmed.length > 0 ? `${phrase} <${email}>` : email;
}
