/** Read the CSRF proof for the current route's session. */
export function csrfToken(admin = false): string | null {
  if (typeof document === 'undefined') return null;
  const cookies = document.cookie.split(';').map((part) => part.trim());
  const read = (name: string) => {
    const prefix = `${name}=`;
    return cookies.find((part) => part.startsWith(prefix))?.slice(prefix.length) || null;
  };
  // An existing admin session upgrades the first time its session is read.
  return (admin ? read('mw_admin_csrf') : null) ?? read('mw_csrf');
}
