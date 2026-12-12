import { createMemo, createSignal, For, Show, type JSX } from 'solid-js';
import { SearchInput } from '../../components/SearchInput.tsx';
import { t } from '../../i18n';
import * as layout from '../../screens/Settings/editor.css.ts';
import { MCP_TOOLS, MCP_TOOL_GROUPS } from './types.ts';
import * as css from './styles.css.ts';

export function toolMessageId(id: string, field: 'label' | 'desc'): string {
  return `apikeys-tool-${id.replace(/[._]/g, '-')}-${field}`;
}

export function ToolPermissions(props: {
  selected: readonly string[];
  onChange: (id: string, on: boolean) => void;
  mode: 'api' | 'mcp';
}): JSX.Element {
  const [query, setQuery] = createSignal('');
  const groups = createMemo(() => {
    const needle = query().trim().toLocaleLowerCase();
    return MCP_TOOL_GROUPS.map(group => {
      const label = t(`apikeys-tool-group-${group}`);
      const tools = MCP_TOOLS.filter(tool => tool.group === group && (props.mode==='mcp' || !tool.mcpOnly) && [label, tool.id,
        t(toolMessageId(tool.id, 'label')), t(toolMessageId(tool.id, 'desc'))]
        .join(' ').toLocaleLowerCase().includes(needle));
      return { label, tools };
    }).filter(group => group.tools.length > 0);
  });
  return <div class={css.field}>
    <SearchInput class={`${css.input} ${layout.control}`} value={query()}
      aria-label={t('apikeys-tools-search')} placeholder={t('apikeys-tools-search')}
      onInput={event=>setQuery(event.currentTarget.value)} />
    <div class={css.toolGroups} role="group" aria-label={t(props.mode==='mcp'?'apikeys-tools-group':'apikeys-api-tools')}>
      <For each={groups()} fallback={<p class={css.meta}>{t('apikeys-tools-no-matches')}</p>}>{group =>
        <fieldset class={css.toolGroup}>
          <legend>{group.label}</legend>
          <For each={group.tools}>{tool => {
            const selected = () => props.selected.includes(tool.id);
            const description = t(toolMessageId(tool.id, 'desc'));
            const warning = tool.warning ? t(`apikeys-tool-warning-${tool.warning}`) : '';
            return <div>
              <label class={css.check} title={description}>
                <input class={css.checkbox} type="checkbox" checked={selected()}
                  aria-description={warning ? `${description} ${warning}` : description}
                  onChange={event=>props.onChange(tool.id,event.currentTarget.checked)} />
                <span>{t(toolMessageId(tool.id, 'label'))}
                  {tool.id==='mail.send' ? ` ${t('apikeys-outbox-suffix')}` : ''}
                </span>
                <Show when={warning}><span class={css.sensitive} aria-hidden="true">{t('apikeys-tool-sensitive')}</span></Show>
              </label>
              <Show when={warning && selected()}><p class={css.toolWarning}>{warning}</p></Show>
            </div>;
          }}</For>
        </fieldset>
      }</For>
    </div>
  </div>;
}
