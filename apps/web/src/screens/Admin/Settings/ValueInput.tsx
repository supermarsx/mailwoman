import {AssistantConfigurationsEditor} from '../../../modules/assist/AssistantConfigurationsEditor.tsx';
import {validAssistantConfigurations} from '../../../modules/assist/assistantConfigurations.ts';
import {SmartArchiveRulesEditor} from '../../../components/SmartArchiveRulesEditor.tsx';
import {readSmartArchiveRules} from '../../../state/smartArchiveRules.ts';
import {ContextMenuLayoutEditor} from '../../Settings/ContextMenuPreferences.tsx';
import {BulkActionLayoutEditor} from '../../../components/BulkActionLayoutEditor.tsx';
import {validContextMenuLayout} from '../../../state/contextMenuLayout.ts';
import {isBulkActionLayout} from '../../../state/bulkActionLayout.ts';
import {UsageLimitsEditor,DEFAULT_USAGE_LIMITS,validUsageLimits} from '../../../modules/assist/UsageLimits.tsx';
import {ArchiveRulesEditor,TriggerEditor} from '../../../modules/assist/RuleEditors.tsx';
import type {ArchiveRule,AssistTrigger} from '../../../modules/assist/policy.ts';
import {DatabasePoolEditor} from './DatabasePoolEditor.tsx';
import {PreparedMailEditor} from './PreparedMailEditor.tsx';
import {NoticeTemplateEditor} from '../../../components/NoticeTemplateEditor.tsx';
import type {MessageNotice} from '../../../components/compose/messageNotices.ts';
import {FilePreviewEditor} from '../../../components/FilePreviewEditor.tsx';
import {DEFAULT_FILE_PREVIEWS,validFilePreviews} from '../../../viewers/filePreviewPreferences.ts';
import {SnoozePresetEditor} from '../../../components/SnoozePresetEditor.tsx';
import type {SnoozePreset} from '../../../state/snooze.ts';
// One editor for a setting value, chosen by the registry's declared kind
// (worker f01): a checkbox for on/off, a number field with its bounds, a list
// for a fixed set of words or a language, a text field with its length, and a
// JSON text area for structured values. The caller wires label, help and error
// (`FormField`) and checks the draft with `parseDraft` before any request.

import { For, Match, Show, Switch, type JSX } from 'solid-js';
import { loadCatalog, formatLanguageName, t } from '../../../i18n';
import type { SettingKind } from '../../../api/admin/settings.ts';
import type { FieldWiring } from '../shell/FormField.tsx';
import type { Draft } from './value.ts';
import { isJsonKind } from './value.ts';
import {TemplateLibraryEditor} from '../../../components/compose/TemplateLibraryEditor.tsx';
import {FontPreferenceFields} from '../../../components/compose/FontPreferenceFields.tsx';
import {COMPOSE_FONT_PROFILES,decodeFont,encodeFont} from '../../../components/compose/fontPreferences.ts';
import {templateRows} from '../../../components/compose/responseTemplateModel.ts';
import * as ux from '../shell/ux.css.ts';

export interface ValueInputProps {
  settingKey?:string;
  kind: SettingKind;
  draft: Draft;
  onDraft: (d: Draft) => void;
  wiring: FieldWiring;
  disabled?: boolean;
  /** The checkbox's text (the value's meaning), for `bool`. */
  checkboxLabel?: string;
  /** Allows an empty value ("Not set"). */
  nullable?: boolean;
}

export function ValueInput(props: ValueInputProps): JSX.Element {
  void loadCatalog('admin-settings');void loadCatalog('notices'); // t112: its ids show wherever it is mounted
  const text = (): string => (typeof props.draft === 'string' ? props.draft : '');
  const options = (): readonly string[] => props.kind.values ?? [];
  const label = (v: string): string =>
    props.kind.type === 'locale' && v !== 'browser' ? `${formatLanguageName(v, v)} (${v})` : v;
  return (
    <Switch
      fallback={
        <input
          id={props.wiring.id}
          class={ux.control}
          type={
            props.kind.format === 'email'
              ? 'email'
              : props.kind.format === 'httpsUrl' || props.kind.format === 'httpUrl'
                ? 'url'
                : 'text'
          }
          maxLength={props.kind.maxLength}
          aria-describedby={props.wiring.describedBy}
          aria-invalid={props.wiring.invalid}
          disabled={props.disabled}
          value={text()}
          onInput={(e) => props.onDraft(e.currentTarget.value)}
        />
      }
    >
      <Match when={props.kind.type==='text'&&props.kind.format==='plain'&&(props.kind.maxLength??0)>2048}><textarea id={props.wiring.id} class={ux.control} rows={6} maxLength={props.kind.maxLength} aria-describedby={props.wiring.describedBy} aria-invalid={props.wiring.invalid} disabled={props.disabled} value={text()} onInput={e=>props.onDraft(e.currentTarget.value)}/></Match>
      <Match when={props.kind.format==='composeFont'}>
        <div aria-describedby={props.wiring.describedBy} aria-invalid={props.wiring.invalid}>
          <Show when={props.settingKey===COMPOSE_FONT_PROFILES.reply}>
            <label class={ux.checkboxRow}>
              <input type="checkbox" checked={text()===''} disabled={props.disabled} onChange={event=>props.onDraft(event.currentTarget.checked?'':'||')}/>
              <span>{t('admin-settings-font-inherit-new')}</span>
            </label>
          </Show>
          <FontPreferenceFields id={props.wiring.id} font={decodeFont(text())} disabled={props.disabled===true||(props.settingKey===COMPOSE_FONT_PROFILES.reply&&text()==='')} onChange={font=>props.onDraft(encodeFont(font))}/>
        </div>
      </Match>
      <Match when={props.kind.type==='smartArchiveRules'}><SmartArchiveRulesEditor id={props.wiring.id} describedBy={props.wiring.describedBy} disabled={props.disabled} value={(()=>{try{return readSmartArchiveRules(JSON.parse(text()));}catch{return [];}})()} onChange={rows=>props.onDraft(JSON.stringify(rows))}/></Match>
      <Match when={props.kind.type==='preparedMail'}><PreparedMailEditor id={props.wiring.id} describedBy={props.wiring.describedBy} invalid={props.wiring.invalid} disabled={props.disabled} draft={text()} onDraft={props.onDraft}/></Match>
      <Match when={props.kind.type==='databasePool'}><DatabasePoolEditor id={props.wiring.id} describedBy={props.wiring.describedBy} invalid={props.wiring.invalid} disabled={props.disabled} draft={text()} onDraft={props.onDraft}/></Match>
      <Match when={props.kind.type==='filePreviews'}><FilePreviewEditor id={props.wiring.id} describedBy={props.wiring.describedBy} disabled={props.disabled} value={(()=>{try{const value:unknown=JSON.parse(text());return validFilePreviews(value)?value:DEFAULT_FILE_PREVIEWS;}catch{return DEFAULT_FILE_PREVIEWS;}})()} onChange={value=>props.onDraft(JSON.stringify(value))}/></Match>
      <Match when={props.kind.type === 'bool'}>
        <span class={ux.checkboxRow}>
          <input
            id={props.wiring.id}
            type="checkbox"
            aria-describedby={props.wiring.describedBy}
            disabled={props.disabled}
            checked={props.draft === true}
            onChange={(e) => props.onDraft(e.currentTarget.checked)}
          />
          <span>{props.checkboxLabel ?? (props.draft === true ? t('admin-settings-value-on') : t('admin-settings-value-off'))}</span>
        </span>
      </Match>
      <Match when={props.kind.type === 'int' || props.kind.type === 'float'}>
        <input
          id={props.wiring.id}
          class={ux.control}
          type="number"
          inputmode={props.kind.type === 'int' ? 'numeric' : 'decimal'}
          min={props.kind.min}
          max={props.kind.max}
          step={props.kind.type === 'int' ? 1 : 'any'}
          aria-describedby={props.wiring.describedBy}
          aria-invalid={props.wiring.invalid}
          disabled={props.disabled}
          value={text()}
          onInput={(e) => props.onDraft(e.currentTarget.value)}
        />
      </Match>
      <Match when={props.kind.type === 'enum' || props.kind.type === 'locale'}>
        <select
          id={props.wiring.id}
          class={ux.control}
          aria-describedby={props.wiring.describedBy}
          aria-invalid={props.wiring.invalid}
          disabled={props.disabled}
          value={text()}
          onChange={(e) => props.onDraft(e.currentTarget.value)}
        >
          {props.nullable ? <option value="">{t('admin-settings-value-empty')}</option> : null}
          <For each={options()}>{(v) => <option value={v}>{label(v)}</option>}</For>
        </select>
      </Match>
      <Match when={props.kind.type==='assistantConfigurations'}><div id={props.wiring.id}><AssistantConfigurationsEditor hideActive showProviderReference active="preset:triage" value={(()=>{try{const value:unknown=JSON.parse(text());return validAssistantConfigurations(value)?value:[];}catch{return [];}})()} onChange={rows=>props.onDraft(JSON.stringify(rows))} onActiveChange={()=>undefined} disabled={props.disabled===true}/></div></Match>
      <Match when={props.kind.type==='assistantLimits'}><div id={props.wiring.id}><UsageLimitsEditor value={(()=>{try{const value:unknown=JSON.parse(text());return validUsageLimits(value)?value:DEFAULT_USAGE_LIMITS;}catch{return DEFAULT_USAGE_LIMITS;}})()} onChange={value=>props.onDraft(JSON.stringify(value))} disabled={props.disabled}/></div></Match>
      <Match when={props.kind.type==='assistantRules'||props.kind.type==='assistantTriggers'}>
        <div id={props.wiring.id} aria-describedby={props.wiring.describedBy}>
        <Switch><Match when={props.kind.type==='assistantRules'}><ArchiveRulesEditor value={(()=>{try{const rows:unknown=JSON.parse(text());return Array.isArray(rows)?rows as ArchiveRule[]:[];}catch{return [];}})()} onChange={rows=>props.onDraft(JSON.stringify(rows))} disabled={props.disabled===true}/></Match>
        <Match when={props.kind.type==='assistantTriggers'}><TriggerEditor value={(()=>{try{const rows:unknown=JSON.parse(text());return Array.isArray(rows)?rows as AssistTrigger[]:[];}catch{return [];}})()} onChange={rows=>props.onDraft(JSON.stringify(rows))} disabled={props.disabled===true}/></Match></Switch></div>
      </Match>
      <Match when={props.kind.type==='snoozePresets'||props.kind.type==='sendLaterPresets'}>
        <SnoozePresetEditor sendLater={props.kind.type==='sendLaterPresets'} value={(()=>{try{const rows:unknown=JSON.parse(text());return Array.isArray(rows)?rows as SnoozePreset[]:[];}catch{return [];}})()} onChange={rows=>props.onDraft(JSON.stringify(rows))} disabled={props.disabled} id={props.wiring.id} describedBy={props.wiring.describedBy}/>
      </Match>
      <Match when={props.kind.type==='messageNotices'}><NoticeTemplateEditor value={(()=>{try{const value:unknown=JSON.parse(text());return Array.isArray(value)?value as MessageNotice[]:[];}catch{return [];}})()} onChange={rows=>props.onDraft(JSON.stringify(rows))} disabled={props.disabled} id={props.wiring.id} describedBy={props.wiring.describedBy}/></Match>
      <Match when={props.kind.type==='messageTemplates'}>
        <TemplateLibraryEditor value={(()=>{try{return templateRows(JSON.parse(text()));}catch{return [];}})()} onChange={rows=>props.onDraft(JSON.stringify(rows))} disabled={props.disabled===true} id={props.wiring.id} describedBy={props.wiring.describedBy}/>
      </Match>
      <Match when={props.settingKey==='ui.contextMenus'}><ContextMenuLayoutEditor value={(()=>{try{const value:unknown=JSON.parse(text());return validContextMenuLayout(value)?value:[];}catch{return [];}})()} onChange={rows=>props.onDraft(JSON.stringify(rows))} disabled={props.disabled} id={props.wiring.id} describedBy={props.wiring.describedBy}/></Match>
      <Match when={props.settingKey==='mail.bulkActions'}><BulkActionLayoutEditor value={(()=>{try{const value:unknown=JSON.parse(text());return isBulkActionLayout(value)?value:[];}catch{return [];}})()} onChange={rows=>props.onDraft(JSON.stringify(rows))} disabled={props.disabled===true} idPrefix={props.wiring.id}/></Match>
      <Match when={isJsonKind(props.kind)}>
        <textarea
          id={props.wiring.id}
          class={ux.control}
          rows={6}
          spellcheck={false}
          aria-describedby={props.wiring.describedBy}
          aria-invalid={props.wiring.invalid}
          disabled={props.disabled}
          value={text()}
          onInput={(e) => props.onDraft(e.currentTarget.value)}
        />
      </Match>
    </Switch>
  );
}
