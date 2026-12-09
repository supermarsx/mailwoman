import { createResource, For, Show, type JSX } from 'solid-js';
import { createConfiguredClient } from '../api/transport.ts';
import { eventRange, formatRange, type CardEvent } from '../components/event-card/eventInfo.ts';
import { messageTimeZone } from '../components/TimeHelpers.tsx';
import { MessageLoading } from '../components/MessageLoading.tsx';
import { loadCatalog, t } from '../i18n';
import { eventsParse } from '../modules/calendar/api.ts';
import { readCalendarFile } from '../modules/calendar/decode.ts';
import { parseVCards } from '../modules/contacts/vcard.ts';
import { useApp } from '../state/context.ts';

export default function LocalPimDocumentViewer(props: {file: File; fallback: JSX.Element}): JSX.Element {
  const app = useApp();
  const [document] = createResource(() => ({file:props.file,account:app.accountId()}), async ({file,account}) => {
    try {
      const text = await readCalendarFile(file);
      if (file.type === 'text/vcard') {
        await loadCatalog('contacts');
        return {contacts:parseVCards(text)};
      }
      if (!account) return {};
      await loadCatalog('calendar');
      const parsed = await createConfiguredClient().jmap(eventsParse(account,text));
      const reply = parsed.methodResponses.find(([name]) => name === 'CalendarEvent/parse');
      return {events: Array.isArray(reply?.[1]['parsed']) ? reply[1]['parsed'] as CardEvent[] : []};
    } catch { return {}; }
  });
  return <Show when={!document.loading} fallback={<MessageLoading/>}><Show when={document()?.contacts?.length || document()?.events?.length} fallback={props.fallback}>
    <div class="mw-viewer__message">
      <For each={document()?.contacts}>{contact => <article>
        <h3>{contact.name.full || [contact.name.given,contact.name.surname].filter(Boolean).join(' ') || props.file.name}</h3>
        <Show when={contact.organizations.length}><p>{contact.organizations.join(', ')}</p></Show>
        <Show when={contact.emails.length}><p>{t('contacts-email')} <bdi>{contact.emails.map(email => email.value).join(', ')}</bdi></p></Show>
        <Show when={contact.phones.length}><p>{t('contacts-phone')} <bdi>{contact.phones.map(phone => phone.value).join(', ')}</bdi></p></Show>
        <Show when={contact.notes}><p>{contact.notes}</p></Show>
      </article>}</For>
      <For each={document()?.events}>{event => <article>
        <h3>{event.title || props.file.name}</h3>
        <Show when={eventRange(event,messageTimeZone())} keyed>{range => <p><bdi>{formatRange(range,messageTimeZone())}</bdi></p>}</Show>
        <For each={event.locations}>{location => <p>{location.name}</p>}</For>
        <Show when={event.description}><p>{event.description}</p></Show>
      </article>}</For>
    </div>
  </Show></Show>;
}
