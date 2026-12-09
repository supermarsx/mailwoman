// Reading-pane layout switch (W3): drives the shell grid off the
// `:root[data-reading-pane]` attribute set by readingPane.ts.
//
// `right` is the default 3-column shell (sidebar | list | reader) and needs no
// override. `bottom` docks the reader under the list; `off` collapses the reader
// column and only shows the reader as a full-width overlay while a message is
// open (`.reader--open`, set by Reader.tsx).
//
// Every override is guarded to the desktop layout width (> 760px) so it never fights the
// narrow-viewport container query in app.css (≤ 760px), which stacks the shell into
// one pane and shows the open reader as a full-height view whatever this setting
// is. The 220px offset matches the shell's fixed sidebar column in app.css.
// Regions are split by the 3px rule in the control border colour (t32), the
// same rule app.css draws between the sidebar, the list and the reader.

import { globalStyle } from '@vanilla-extract/css';
import { vars } from '../theme/contract.css.ts';

const DESKTOP = 'app-viewport (width > 760px)';
const NARROW = 'app-viewport (max-width: 760px)';

// Keep the already configured skeleton over the opaque frame until its current
// document has parsed. Never show the empty bridge's default canvas in between.
globalStyle('.reader__frame--pending', {visibility:'hidden',pointerEvents:'none'});
// Local feedback stays within the body area and never captures input.
globalStyle('.reader__frame-loading', {inlineSize:'100%',boxSizing:'border-box',position:'absolute',insetBlockStart:0,insetInlineStart:0,zIndex:1,pointerEvents:'none'});
// Another message is loading into the open reader: its chrome stays mounted and updates in place.
// Known metadata from the selected list row stays in place; pending actions are inert.
globalStyle('.reader[data-switching] .reader__header', {pointerEvents:'none'});

// One loading surface spans body fetching, sanitization and opaque-frame presentation.
globalStyle('.reader__content', {position:'relative',display:'flex',flexDirection:'column',flex:'1 1 14rem',minInlineSize:0,minBlockSize:'14rem','@container':{[NARROW]:{minBlockSize:0}}});
globalStyle('.reader__content-stage', {display:'flex',flexDirection:'column',flex:'1 1 auto',minInlineSize:0,minBlockSize:0});
globalStyle('.reader__loading-overlay', {position:'absolute',insetBlockStart:0,insetInlineStart:0,inlineSize:'100%',zIndex:1,pointerEvents:'none'});

globalStyle(':root .reader--open .reader__header', {'@container':{[NARROW]:{paddingBlock:'4px',paddingInline:'8px',maxBlockSize:'min(calc(42dvh / var(--mw-ui-zoom, 1)), 17rem)'}}});
globalStyle(':root .reader--open .reader__subject', {'@container':{[NARROW]:{fontSize:'1rem',lineHeight:'1.25',marginBlockEnd:'4px'}}});
globalStyle(':root .reader--open .reader__subject-row', {'@container':{[NARROW]:{marginBlockEnd:'4px'}}});
globalStyle(':root .reader--open .reader__subject-row > .reader__subject', {'@container':{[NARROW]:{marginBlockEnd:0}}});
globalStyle(':root .reader--open .reader__close', {'@media':{'(pointer: fine)':{'@container':{[NARROW]:{minHeight:'32px',marginBlockEnd:'4px',paddingBlock:'3px'}}}}});

// ── bottom: list on top, reader beneath (within the content column) ──────────
globalStyle(':root[data-reading-pane="bottom"] .shell', {
  '@container': { [DESKTOP]: { gridTemplateColumns: '220px minmax(0, 1fr)', gridTemplateRows: 'minmax(0, 1fr) minmax(0, 1fr)' } },
});
globalStyle(':root[data-reading-pane="bottom"] .sidebar', {
  '@container': { [DESKTOP]: { gridColumn: '1', gridRow: '1 / 3' } },
});
globalStyle(':root[data-reading-pane="bottom"] .mail-pane', {
  '@container': { [DESKTOP]: { gridColumn: '2', gridRow: '1', minHeight: 0 } },
});
globalStyle(':root[data-reading-pane="bottom"] .reader', {
  '@container': {
    [DESKTOP]: {
      gridColumn: '2',
      gridRow: '2',
      minHeight: 0,
      borderBlockStart: `${vars.border.heavy} solid ${vars.color.borderStrong}`,
    },
  },
});

// ── off: no persistent reader; list takes the whole content column ───────────
globalStyle(':root[data-reading-pane="off"] .shell', {
  '@container': { [DESKTOP]: { gridTemplateColumns: '220px 1fr' } },
});
globalStyle(':root[data-reading-pane="off"] .mail-pane', {
  '@container': { [DESKTOP]: { gridColumn: '2' } },
});
// Hidden when nothing is open …
globalStyle(':root[data-reading-pane="off"] .reader:not(.reader--open)', {
  '@container': { [DESKTOP]: { display: 'none' } },
});
// … and a full-content overlay while reading (its own back button closes it).
globalStyle(':root[data-reading-pane="off"] .reader.reader--open', {
  '@container': {
    [DESKTOP]: {
      position: 'fixed',
      insetBlock: 0,
      insetInlineEnd: 0,
      insetInlineStart: '220px',
      zIndex: 30,
      background: vars.color.bg,
      borderInlineStart: `${vars.border.heavy} solid ${vars.color.borderStrong}`,
    },
  },
});
