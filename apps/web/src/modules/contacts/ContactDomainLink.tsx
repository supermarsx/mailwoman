import { Show, type JSX } from 'solid-js';
import { Icon } from '../../components/Icon.tsx';
import { t } from '../../i18n';
import { normalizeTrustedLinkDomain } from '../../viewers/linkTrust.ts';
import { normalizeContactAddress } from './contactAddress.ts';

export function ContactDomainLink(props: { address: string }): JSX.Element {
  const domain = (): string | null => {
    const address = normalizeContactAddress(props.address);
    return address ? normalizeTrustedLinkDomain(address.slice(address.lastIndexOf('@') + 1)) : null;
  };
  return <Show when={domain()}>{host => {
    const label = () => t('contacts-visit-domain', { domain: host() });
    return <a class="address-card__action" href={`https://${host()}/`} target="_blank"
      rel="noopener noreferrer" aria-label={label()} title={label()}><Icon name="globe"/></a>;
  }}</Show>;
}
