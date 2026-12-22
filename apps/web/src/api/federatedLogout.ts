/** A normal local sign-out remains a 204. Optional navigation is best effort. */
export async function logoutDestination(response: Response): Promise<string | void> {
  if (response.status !== 200 || response.redirected) return;
  try {
    const body: unknown = await response.json();
    if (!body || typeof body !== 'object' || !('logoutUrl' in body) || typeof body.logoutUrl !== 'string') return;
    const url = new URL(body.logoutUrl);
    if (url.protocol !== 'https:' || url.username || url.password || url.hash) return;
    if (!url.searchParams.get('client_id') || url.searchParams.size !== 1) return;
    return url.href;
  } catch {
    // Missing or malformed optional metadata cannot undo local sign-out.
  }
}

/** Navigation runs after session, worker and account caches have been cleared. */
export function finishFederatedLogout(destination: string | void): void {
  if (destination) window.location.replace(destination);
}
