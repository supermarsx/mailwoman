import {createSignal,onCleanup,Show, type JSX} from 'solid-js';
import {mailboxForAddress} from '../api/mailboxLayout.ts';
import {observePreferenceAccount,preferenceAccount} from '../api/accountPreferenceLifecycle.ts';
import {MailboxAvatar} from '../components/accounts/MailboxAvatar.tsx';
import {PersonAvatar, SenderAssetImage} from '../components/PersonAvatar.tsx';
import {senderDomainIcon,senderIconsSettled} from '../components/senderIcons/match.ts';
import {senderIconDecision, senderMarkSurface} from './senderBrand.ts';
import * as css from './senderMark.css.ts';
import {settings} from '../api/settings.ts';
import {BrandLogo} from './BrandLogo.tsx';
import {brandAvatarFor, DEFAULT_REQUIRE_AUTH, isRequireAuth, type AuthEvidence} from './senderBrand.ts';

/** Verified-brand logo beside a sender (`mail.brandAvatars`, default on). Shown for the brand's domain and its subdomains unless the verdict says the message failed authentication (`mail.brandAvatars.requireAuth`). */
export function SenderBrandMark(props: {address: string | null | undefined; auth: AuthEvidence | null | undefined}): JSX.Element {
  const [owner,setOwner]=createSignal(preferenceAccount());onCleanup(observePreferenceAccount(setOwner));
  const own=()=>owner()&&settings()['contacts.avatarMode']?.value!=='off'?mailboxForAddress(props.address??''):undefined;
  const mode = () => { const value = settings()['mail.brandAvatars.requireAuth']?.value; return isRequireAuth(value) ? value : DEFAULT_REQUIRE_AUTH; };
  const bundled = () => settings()['contacts.senderIcons']?.value === false ? undefined : senderDomainIcon(props.address??'');
  // The catalogue list loads on first use (senderIcons/match.ts): no brand mark before it is in, so
  // a sender that has a catalogue image never shows the brand mark first.
  const brand = () => (settings()['mail.brandAvatars']?.value === false || (settings()['contacts.senderIcons']?.value !== false && !senderIconsSettled()) || bundled()?.asset ? undefined : brandAvatarFor(props.address, props.auth, mode()));
  const catalog=()=>{
    if(settings()['mail.brandAvatars']?.value===false||settings()['contacts.senderIcons']?.value===false)return;
    const icon=bundled();
    return icon&&senderIconDecision(props.address,icon,props.auth,senderDomainIcon,mode())==='show'?icon:undefined;
  };
  return <Show when={own()} fallback={
    <Show when={brand()} fallback={
      <Show when={catalog()}>{icon=><span class={css.mark}>
        <Show when={icon().asset} fallback={<PersonAvatar address={props.address??undefined} messageSender auth={props.auth}/>}>
          {asset=><span class="person-avatar" data-sender-icon={icon().id} aria-hidden="true"><SenderAssetImage src={asset()}/></span>}
        </Show>
      </span>}</Show>
    }>{entry=><Show when={senderMarkSurface(entry().color)} fallback={<BrandLogo brand={entry().id} size={16} decorative/>}>
      {surface=><span class={css.mark}><span class="person-avatar" data-sender-icon={entry().id} data-sender-mark-surface={surface()}><BrandLogo brand={entry().id} size={16} decorative/></span></span>}
    </Show>}</Show>
  }>{mailbox=><MailboxAvatar size="sm" label={mailbox().label} address={mailbox().address} avatar={mailbox().avatar}/>}</Show>;
}
