import { adminRequest } from '../../screens/Admin/shell/adminApi.ts';
import { deleteUserValue, putUserValue, type ScopedValue } from './settings.ts';

export const SENDER_RESTRICTIONS_KEY = 'mail.senderRestrictions';
export const SENDER_RULE_FIELDS = ['addresses', 'domains', 'patterns'] as const;
export type SenderRuleField = typeof SENDER_RULE_FIELDS[number];
export type SenderRules = Partial<Record<SenderRuleField, string[]>>;

interface SenderPolicyDocument {
  value: ScopedValue | null;
  effective: { value: SenderRules; source: string; locked: boolean };
}

export async function readSenderPolicy(accountId: string): Promise<SenderPolicyDocument & { etag: string | null }> {
  const result = await adminRequest<SenderPolicyDocument>(
    `/settings/${SENDER_RESTRICTIONS_KEY}/users/${encodeURIComponent(accountId)}`,
  );
  return { ...result.data, etag: result.etag ?? result.data.value?.etag ?? null };
}

export async function saveSenderPolicy(accountId: string, value: SenderRules | null, etag: string | null): Promise<void> {
  if (value === null) await deleteUserValue(SENDER_RESTRICTIONS_KEY, accountId, etag);
  else await putUserValue(SENDER_RESTRICTIONS_KEY, accountId, value, etag);
}

export async function previewSenderPolicy(accountId: string, sender: string, rules: SenderRules, signal: AbortSignal): Promise<boolean> {
  const result = await adminRequest<{ matches: boolean }>(
    `/settings/${SENDER_RESTRICTIONS_KEY}/users/${encodeURIComponent(accountId)}/preview`,
    { method: 'POST', body: { sender, rules }, signal },
  );
  return result.data.matches === true;
}

export function senderRules(value: unknown): SenderRules {
  if (!value || typeof value !== 'object') return {};
  const raw = value as Record<string, unknown>, rules: SenderRules = {};
  for (const field of SENDER_RULE_FIELDS) {
    const list = raw[field];
    if (Array.isArray(list)) {
      const entries = list.filter((entry): entry is string => typeof entry === 'string');
      if (entries.length > 0) rules[field] = entries;
    }
  }
  return rules;
}
