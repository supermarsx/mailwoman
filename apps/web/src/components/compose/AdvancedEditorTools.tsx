import {createSignal,For,Show,type JSX} from 'solid-js';
import type {EditorState,Command} from 'prosemirror-state';
import {TextSelection} from 'prosemirror-state';
import {DOMSerializer,Slice,type Mark} from 'prosemirror-model';
import type {EditorView} from 'prosemirror-view';
import {addRowBefore,addRowAfter,deleteRow,addColumnBefore,addColumnAfter,deleteColumn,deleteTable,mergeCells,splitCell,toggleHeaderRow,setCellAttr} from 'prosemirror-tables';
import {applyColor,changeCase,insertTable,literalMatches,paragraphStyle,replaceLiteral,selectDocument,selectLiteral,setParagraphAttributes,sortSelectedBlocks} from './richCommands.ts';
import {LINE_HEIGHTS,PARAGRAPH_SPACING,TABLE_LIMITS} from './richFormatting.ts';
import {docFromHtml,docFromElement,inertBody} from './richtext.ts';
import {mergeFormatting,INDENT_MAX,type PasteMode} from './formatModel.ts';
import {Icon,type IconName} from '../Icon.tsx';
import {RibbonPopover} from './ribbonParts.tsx';
import {StyleGallery} from './StyleGallery.tsx';
import {ColorField,type ColorContrast} from '../color/ColorPicker.tsx';
import {loadCatalog,t} from '../../i18n/index.ts';

// The editor's clipboard, colour, paragraph, find, and table commands (t38-e5:
// one factory of controls, which RichTextEditor lays out in 3-row ribbon
// groups). Each control is a function, so a ribbon can mount it once per tab.
// State (find text, table size, the copied format) lives in the factory, so it
// survives a tab switch.
export interface AdvancedEditorToolsProps {state:()=>EditorState|null;view:()=>EditorView|undefined;run:(command:Command)=>void;owned:()=>ReadonlySet<string>|undefined;report:(message:string)=>void;markers:()=>boolean;onMarkers:()=>void}
const tableIcons:Record<string,IconName>={'row-before':'tableRowBefore','row-after':'tableRowAfter','row-delete':'tableRowDelete','column-before':'tableColumnBefore','column-after':'tableColumnAfter','column-delete':'tableColumnDelete',merge:'tableMerge',split:'tableSplit',header:'tableHeader',delete:'delete'};
const tableActions:[string,Command][]=[['row-before',addRowBefore],['row-after',addRowAfter],['row-delete',deleteRow],['column-before',addColumnBefore],['column-after',addColumnAfter],['column-delete',deleteColumn],['merge',mergeCells],['split',splitCell],['header',toggleHeaderRow],['delete',deleteTable]];
export type AdvancedEditorTools=ReturnType<typeof createAdvancedEditorTools>;
export function createAdvancedEditorTools(props:AdvancedEditorToolsProps) {
  void loadCatalog('color-picker'); // t112: its ids show wherever it is mounted
 const [needle,setNeedle]=createSignal(''),[replacement,setReplacement]=createSignal(''),[caseSensitive,setCaseSensitive]=createSignal(false);
 const [rows,setRows]=createSignal(2),[columns,setColumns]=createSignal(2);
 const matches=()=>{const state=props.state();return state?literalMatches(state.doc,needle(),caseSensitive()).length:0;};
 const execute=(command:Command):void=>{const state=props.state();if(!state||!command(state)){props.report(t('mail-editor-selection-required'));return;}props.report('');props.run(command);};
 const attrs=()=>props.state()?.selection.$from.parent.attrs??{};
 async function clipboard(action:'copy'|'cut'|'paste',mode:PasteMode='keep'):Promise<void>{
  const view=props.view();if(!view)return;const state=view.state,clipboard=view.dom.ownerDocument.defaultView?.navigator.clipboard;
  if(!clipboard){props.report(t('mail-editor-clipboard-unavailable'));return;}
  try{
   if(action==='paste'){
    let html:string|undefined,text:string|undefined;
    if(clipboard.read){const items=await clipboard.read();const item=items.find(value=>value.types.includes('text/html')||value.types.includes('text/plain'));if(!item)throw new Error('No text');const type=mode!=='text'&&item.types.includes('text/html')?'text/html':'text/plain',blob=await item.getType(type);if(blob.size>786432)throw new Error('Too large');const value=await blob.text();if(type==='text/html')html=value;else text=value;}
    else {text=await clipboard.readText();if(text.length>786432)throw new Error('Too large');}
    if(props.view()!==view||view.state!==state){props.report(t('mail-editor-selection-changed'));return;}
    let fragment=html===undefined?undefined:docFromHtml(html,props.owned()).content;if(html!==undefined&&mode==='merge'){const body=inertBody(html);mergeFormatting(body);fragment=docFromElement(body,props.owned()).content;}
    const tr=fragment===undefined?state.tr.insertText(text??''):state.tr.replaceSelection(new Slice(fragment,0,0));view.dispatch(tr);view.focus();
   }else{
    if(state.selection.empty){props.report(t('mail-editor-selection-required'));return;}
    const text=state.doc.textBetween(state.selection.from,state.selection.to,'\n'),container=view.dom.ownerDocument.createElement('div');container.appendChild(DOMSerializer.fromSchema(state.schema).serializeFragment(state.selection.content().content,{document:view.dom.ownerDocument}));
    if(clipboard.write&&typeof ClipboardItem!=='undefined')await clipboard.write([new ClipboardItem({'text/plain':new Blob([text],{type:'text/plain'}),'text/html':new Blob([container.innerHTML],{type:'text/html'})})]);else await clipboard.writeText(text);
    if(action==='cut'){if(props.view()!==view||view.state!==state){props.report(t('mail-editor-selection-changed'));return;}view.dispatch(state.tr.deleteSelection());view.focus();}
   }
   props.report('');
  }catch{props.report(t('mail-editor-clipboard-unavailable'));}
 }
 const actionIcon=(key:string):IconName=>key.startsWith('clear-')?'clearFormat':key==='table-insert'?'table':key==='previous'?'back':key==='next'?'forward':key==='select-all'?'check':'edit';
 const button=(key:string,command:Command,icon?:IconName,iconOnly=false):JSX.Element=><button type="button" class="compose-rt__btn" onMouseDown={event=>event.preventDefault()} aria-label={iconOnly?t(`mail-editor-${key}`):undefined} data-tooltip={t(`mail-editor-${key}`)} onClick={()=>execute(command)}><Icon name={icon??actionIcon(key)}/><Show when={!iconOnly}><span class="compose-rib__text">{t(`mail-editor-${key}`)}</span></Show></button>;
 const clip=(action:'copy'|'cut'|'paste',large=false):JSX.Element=><button type="button" class={`compose-rt__btn${large?' compose-rib__large':''}`} aria-label={t(`mail-editor-${action}`)} onMouseDown={event=>event.preventDefault()} data-tooltip={t(`mail-editor-${action}`)} onClick={()=>void clipboard(action)}><Icon name={action==='copy'?'clone':action}/><Show when={large}><span class="compose-rib__text">{t(`mail-editor-${action}`)}</span></Show></button>;
 // The app colour picker (t81). Text is judged against a white message (what a
 // recipient's client shows by default); fills are judged with black text on them.
 const onWhite:ColorContrast={against:'#ffffff',use:'text',againstLabel:()=>t('color-picker-against-white-message')};
 const underText:ColorContrast={against:'#000000',use:'text',againstLabel:()=>t('color-picker-against-black-text')};
 const markColor=(name:'textColor'|'highlight'):string|null=>{const state=props.state();const type=state?.schema.marks[name];if(!state||!type)return null;const {from,to,empty}=state.selection;let marks:readonly Mark[]|null=state.storedMarks??(empty?state.selection.$from.marks():null);if(!marks)state.doc.nodesBetween(from,to,node=>{if(marks)return false;if(node.isText)marks=node.marks;return !marks;});const mark=(marks??[]).find(value=>value.type===type);const value=mark?.attrs['value'];return typeof value==='string'?value:null;};
 // Read translated defaults inside the field's reactive prop, not while
 // constructing its row: a late catalog must not recreate an open picker.
 const color=(key:'text-color'|'highlight'|'shading'|'table-shading',onColor:(value:string|null)=>void,current:()=>string|null,options:{fallback:string;emptyLabel:()=>string;contrast:ColorContrast;variant?:'ribbon'|'field'},message=false):JSX.Element=><ColorField variant={options.variant??'ribbon'} keepSelection showValue={false} label={t(`mail-editor-${key}`)} value={current()} fallback={options.fallback} emptyLabel={options.emptyLabel()} contrast={options.contrast} onChange={onColor} testId={`editor-color-${message?'message-':''}${key}`}/>;
 return {
  clipboard,
  paste:()=>clip('paste',true),
  pasteWith:(mode:PasteMode)=>void clipboard('paste',mode),
  cut:()=>clip('cut'),
  copy:()=>clip('copy'),
  style:()=><StyleGallery state={props.state} apply={name=>execute(paragraphStyle(name))}/>,
  textColor:(message=false)=>color('text-color',value=>execute(applyColor('textColor',value??'')),()=>markColor('textColor'),{fallback:'#000000',emptyLabel:()=>t('color-picker-automatic'),contrast:onWhite},message),
  clearColor:()=>button('clear-color',applyColor('textColor',''),undefined,true),
  highlight:(message=false)=>color('highlight',value=>execute(applyColor('highlight',value??'')),()=>markColor('highlight'),{fallback:'#ffff00',emptyLabel:()=>t('color-picker-no-colour'),contrast:underText},message),
  clearHighlight:()=>button('clear-highlight',applyColor('highlight',''),undefined,true),
  changeCase:()=><select aria-label={t('mail-editor-case')} data-tooltip={t('mail-editor-case')} value="" onChange={event=>{const value=event.currentTarget.value;if(['lower','upper','title','sentence'].includes(value))execute(changeCase(value as 'lower'|'upper'|'title'|'sentence'));event.currentTarget.value='';}}><option value="">{t('mail-editor-case')}</option><For each={['lower','upper','title','sentence']}>{value=><option value={value}>{t(`mail-editor-case-${value}`)}</option>}</For></select>,
  sort:()=><select aria-label={t('mail-editor-sort')} data-tooltip={t('mail-editor-sort')} value="" onChange={event=>{if(event.currentTarget.value)execute(sortSelectedBlocks(event.currentTarget.value==='numeric'));event.currentTarget.value='';}}><option value="">{t('mail-editor-sort')}</option><option value="alpha">{t('mail-editor-sort-alpha')}</option><option value="numeric">{t('mail-editor-sort-numeric')}</option></select>,
  markers:()=><button type="button" class="compose-rt__btn" aria-pressed={props.markers()} onClick={props.onMarkers} aria-label={t('mail-editor-markers')} data-tooltip={t('mail-editor-markers')}><Icon name="paragraph"/></button>,
  paragraphOptions:()=><RibbonPopover label={t('mail-editor-paragraph')} icon="preferences" iconOnly keepSelection><div class="compose-rt__options compose-rib__form">
    <label>{t('mail-editor-alignment')}<select aria-label={t('mail-editor-alignment')} value={attrs()['align']??'left'} onChange={event=>execute(setParagraphAttributes({align:event.currentTarget.value}))}><For each={['left','center','right','justify']}>{value=><option value={value}>{t(`mail-editor-align-${value}`)}</option>}</For></select></label>
    <label>{t('mail-editor-line-height')}<select aria-label={t('mail-editor-line-height')} value={attrs()['lineHeight']??''} onChange={event=>execute(setParagraphAttributes({lineHeight:event.currentTarget.value||null}))}><option value="">{t('mail-compose-font-inherit')}</option><For each={LINE_HEIGHTS}>{value=><option>{value}</option>}</For></select></label>
    <For each={['before','after'] as const}>{side=><label>{t(`mail-editor-space-${side}`)}<select aria-label={t(`mail-editor-space-${side}`)} value={attrs()[side]??''} onChange={event=>execute(setParagraphAttributes({[side]:event.currentTarget.value===''?null:Number(event.currentTarget.value)}))}><option value="">{t('mail-compose-font-inherit')}</option><For each={PARAGRAPH_SPACING}>{value=><option value={value}>{value} pt</option>}</For></select></label>}</For>
    <label>{t('mail-editor-indent')}<select aria-label={t('mail-editor-indent')} value={attrs()['indent']??0} onChange={event=>execute(setParagraphAttributes({indent:Number(event.currentTarget.value)}))}><For each={Array.from({length:INDENT_MAX+1},(_,i)=>i)}>{value=><option value={value}>{value*40} px</option>}</For></select></label>
    <div class="compose-rib__color-row"><span aria-hidden="true">{t('mail-editor-shading')}</span>{color('shading',value=>execute(setParagraphAttributes({shade:value})),()=>typeof attrs()['shade']==='string'?attrs()['shade'] as string:null,{fallback:'#eeeeee',emptyLabel:()=>t('color-picker-no-colour'),contrast:underText,variant:'field'})}</div>{button('clear-shading',setParagraphAttributes({shade:null}))}
   </div></RibbonPopover>,
  findReplace:()=><RibbonPopover label={t('mail-editor-find-replace')} icon="search" keepSelection><div class="compose-rt__options compose-rib__form"><label>{t('mail-editor-find')}<input maxlength="256" aria-label={t('mail-editor-find')} value={needle()} onInput={event=>setNeedle(event.currentTarget.value)}/></label><label>{t('mail-editor-replacement')}<input maxlength="4096" aria-label={t('mail-editor-replacement')} value={replacement()} onInput={event=>setReplacement(event.currentTarget.value)}/></label><label><input type="checkbox" checked={caseSensitive()} onChange={event=>setCaseSensitive(event.currentTarget.checked)}/>{t('mail-editor-match-case')}</label>{button('previous',(state,dispatch)=>selectLiteral(needle(),-1,caseSensitive())(state,dispatch))}{button('next',(state,dispatch)=>selectLiteral(needle(),1,caseSensitive())(state,dispatch))}{button('replace',(state,dispatch)=>replaceLiteral(needle(),replacement(),false,caseSensitive())(state,dispatch))}{button('replace-all',(state,dispatch)=>replaceLiteral(needle(),replacement(),true,caseSensitive())(state,dispatch))}<span>{t('mail-editor-matches',{count:matches()})}</span></div></RibbonPopover>,
  selectAll:()=>button('select-all',selectDocument()),
  clearSelection:()=>button('clear-selection',(state,dispatch)=>{dispatch?.(state.tr.setSelection(TextSelection.create(state.doc,state.selection.to)));return true;}),
  tableRows:()=><label class="compose-rib__field">{t('mail-editor-table-rows')}<input type="number" min="1" max={TABLE_LIMITS.rows} value={rows()} onInput={event=>setRows(Number(event.currentTarget.value))}/></label>,
  tableColumns:()=><label class="compose-rib__field">{t('mail-editor-table-columns')}<input type="number" min="1" max={TABLE_LIMITS.columns} value={columns()} onInput={event=>setColumns(Number(event.currentTarget.value))}/></label>,
  insertTable:()=><button type="button" class="compose-rt__btn" onMouseDown={event=>event.preventDefault()} data-tooltip={t('mail-editor-table-limits')} onClick={()=>execute((state,dispatch)=>insertTable(rows(),columns())(state,dispatch))}><Icon name="table"/><span class="compose-rib__text">{t('mail-editor-table-insert')}</span></button>,
  tableActionList:tableActions,
  tableAction:(name:string,command:Command)=><button type="button" class="compose-rt__btn" disabled={!props.state()||!command(props.state()!)} onMouseDown={event=>event.preventDefault()} data-tooltip={t(`mail-editor-table-${name}`)} onClick={()=>execute(command)}><Icon name={tableIcons[name]??'table'}/><span class="compose-rib__text">{t(`mail-editor-table-${name}`)}</span></button>,
  tableShading:()=>color('table-shading',value=>execute(setCellAttr('shade',value)),()=>{const state=props.state();if(!state)return null;for(let depth=state.selection.$from.depth;depth>0;depth--){const node=state.selection.$from.node(depth);if(node.type.spec.tableRole==='cell'||node.type.spec.tableRole==='header_cell'){const shade=node.attrs['shade'];return typeof shade==='string'?shade:null;}}return null;},{fallback:'#eeeeee',emptyLabel:()=>t('color-picker-no-colour'),contrast:underText}),
  clearTableShading:()=>button('clear-shading',setCellAttr('shade',null)),
 };
}
