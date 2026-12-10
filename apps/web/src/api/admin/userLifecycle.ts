import { adminRequest } from '../../screens/Admin/shell/adminApi.ts';

interface Lifecycle {
  status: string;
  directoryAddress: string;
}

const lifecyclePath = (accountId: string): string => `/users/${encodeURIComponent(accountId)}/lifecycle`;

export async function readLoginLifecycle(accountId: string): Promise<{ data: Lifecycle; etag: string }> {
  const current = await adminRequest<Lifecycle>(lifecyclePath(accountId));
  if (!current.etag) throw new Error('Missing revision');
  return { data: current.data, etag: current.etag };
}

/** Block (`true`) or unblock a Mailwoman login with the revision being confirmed. */
export async function setLoginBlocked(accountId: string, blocked: boolean, ifMatch?: string): Promise<void> {
  const revision = ifMatch ?? (await readLoginLifecycle(accountId)).etag;
  await adminRequest<Lifecycle>(lifecyclePath(accountId), { method: 'PUT', ifMatch: revision, body: { disabled: blocked } });
}

/** Delete one user's local Mailwoman access. */
export async function deleteAccess(accountId: string): Promise<void> {
  const { etag } = await readLoginLifecycle(accountId);
  await adminRequest<Lifecycle>(lifecyclePath(accountId), { method: 'DELETE', ifMatch: etag });
}
