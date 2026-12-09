import { createSignal } from 'solid-js';
import { preferenceAccount } from '../../api/accountPreferenceLifecycle.ts';
import { validResponseTemplates, type ResponseTemplate } from '../../components/compose/responseTemplateModel.ts';
import { useSetting } from './useSetting.ts';

const [writingOwner, setWritingOwner] = createSignal<ReturnType<typeof preferenceAccount>>();

export function usePersonalTemplates() {
  const enabled = useSetting('mail.templates.enabled', true);
  const allowed = useSetting('mail.templates.allowPersonal', true);
  const personal = useSetting<ResponseTemplate[]>('mail.templates.personal', [], validResponseTemplates);
  const saving = () => personal.saving() || writingOwner() === preferenceAccount();
  const disabled = () => !personal.entry() || !enabled.value() || !allowed.value() || personal.locked() || saving();

  async function save(rows: ResponseTemplate[]): Promise<boolean> {
    if (disabled() || !validResponseTemplates(rows)) return false;
    const owner = preferenceAccount();
    setWritingOwner(owner);
    try { return await personal.set(rows); }
    finally { if (writingOwner() === owner) setWritingOwner(undefined); }
  }

  return { enabled, allowed, personal, disabled, save, saving };
}
