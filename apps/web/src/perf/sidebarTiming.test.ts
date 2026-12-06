import { describe, expect, it } from 'vitest';
import { KEEP, SIDEBAR_MEASURES, SidebarTiming, type SidebarMeasure, type SidebarTimingDeps } from './sidebarTiming.ts';

interface Recorded { name: SidebarMeasure; start: number; end: number; detail: Readonly<Record<string, string>> | undefined }

/** A hand-driven clock and frame queue; `timeline` is what DevTools would list. */
function harness() {
  let clock = 0;
  let frames: (() => void)[] = [];
  let paints: (() => void)[] = [];
  let timeline: Recorded[] = [];
  const cleared: SidebarMeasure[] = [];
  const deps: SidebarTimingDeps = {
    now: () => clock,
    frame: (fn) => { frames.push(fn); },
    afterPaint: (fn) => { paints.push(fn); },
    measure: (name, start, end, detail) => { timeline.push({ name, start, end, detail }); },
    clear: (name) => { cleared.push(name); timeline = timeline.filter((entry) => entry.name !== name); },
  };
  return {
    timing: new SidebarTiming(deps),
    deps,
    at(ms: number) { clock = ms; },
    /** Run the callbacks queued for the next frame at `ms`. */
    frame(ms: number) { clock = ms; const run = frames; frames = []; for (const fn of run) fn(); },
    paint(ms: number) { clock = ms; const run = paints; paints = []; for (const fn of run) fn(); },
    timeline: () => timeline,
    cleared,
    queuedFrames: () => frames.length,
  };
}

describe('sidebar timing measures', () => {
  it('measures account verified -> tree shown, with the source and kind and nothing else in detail', () => {
    const h = harness();
    h.at(100); h.timing.accountVerified('boot');
    h.at(130); h.timing.foldersSet('network');
    h.at(131); h.timing.treeShown();
    // Not inside the task that inserted the rows: on the next frame.
    expect(h.timeline()).toEqual([]);
    h.frame(146);
    expect(h.timeline()).toEqual([{ name: 'mw:sidebar-ready', start: 100, end: 146, detail: { source: 'network', kind: 'boot' } }]);
    // Later tree updates (count changes) add nothing.
    h.at(500); h.timing.treeShown(); h.frame(516);
    expect(h.timeline()).toHaveLength(1);
  });

  it('waits for a folder list of the verified account: a tree shown before one is set is the previous tree', () => {
    const h = harness();
    h.at(10); h.timing.accountVerified('switch');
    h.at(11); h.timing.treeShown(); h.frame(16);
    expect(h.timeline()).toEqual([]);
    h.at(40); h.timing.foldersSet('snapshot-ram');
    // A second source for the same verification does not replace the first.
    h.timing.foldersSet('network');
    h.at(41); h.timing.treeShown(); h.frame(48);
    expect(h.timeline()).toEqual([{ name: 'mw:sidebar-ready', start: 10, end: 48, detail: { source: 'snapshot-ram', kind: 'switch' } }]);
  });

  it('ends on the first frame that has a folder row when the rows are not in the document yet', () => {
    const h = harness();
    let rows = false;
    h.at(0); h.timing.accountVerified('switch'); h.timing.foldersSet('snapshot-ram');
    h.at(5); h.timing.treeShown(() => rows);
    h.frame(16);
    expect(h.timeline()).toEqual([]);
    rows = true;
    h.frame(32);
    expect(h.timeline()).toEqual([{ name: 'mw:sidebar-ready', start: 0, end: 32, detail: { source: 'snapshot-ram', kind: 'switch' } }]);
    expect(h.queuedFrames()).toBe(0);
  });

  it('repeated reports for one verification start one wait and end the measure once', () => {
    const h = harness();
    let rows = false;
    h.at(0); h.timing.accountVerified('boot'); h.timing.foldersSet('network');
    h.at(5); h.timing.treeShown(() => rows);
    h.at(9); h.timing.treeShown(() => rows);
    expect(h.queuedFrames()).toBe(1);
    rows = true;
    h.frame(16);
    h.at(20); h.timing.treeShown(() => rows); h.frame(32);
    expect(h.timeline()).toEqual([{ name: 'mw:sidebar-ready', start: 0, end: 16, detail: { source: 'network', kind: 'boot' } }]);
    expect(h.queuedFrames()).toBe(0);
  });

  it('a tree that never gets a row is given up on, and a later report can start again', () => {
    const h = harness();
    let rows = false;
    h.at(0); h.timing.accountVerified('boot'); h.timing.foldersSet('network');
    h.timing.treeShown(() => rows);
    for (let frame = 1; frame <= 200; frame++) h.frame(frame * 16);
    expect(h.queuedFrames()).toBe(0);
    expect(h.timeline()).toEqual([]);
    rows = true;
    h.at(5000); h.timing.treeShown(() => rows); h.frame(5016);
    expect(h.timeline()).toEqual([{ name: 'mw:sidebar-ready', start: 0, end: 5016, detail: { source: 'network', kind: 'boot' } }]);
  });

  it('ignores a folder list set with no verification pending', () => {
    const h = harness();
    h.timing.foldersSet('network');
    h.at(5); h.timing.treeShown(); h.frame(16);
    expect(h.timeline()).toEqual([]);
  });

  it('measures a mailbox pick to its acknowledgement frame and to the destination tree', () => {
    const h = harness();
    let busy = false;
    h.at(1000); h.timing.switchClicked(() => busy);
    h.frame(1016);
    expect(h.timeline()).toEqual([]);
    busy = true;
    h.frame(1032);
    expect(h.timeline()).toEqual([{ name: 'mw:mailbox-switch-ack', start: 1000, end: 1032, detail: undefined }]);
    h.at(1300); h.timing.accountVerified('switch');
    h.timing.foldersSet('network');
    h.at(1450); h.timing.treeShown(); h.frame(1460);
    expect(h.timeline().slice(1)).toEqual([
      { name: 'mw:sidebar-ready', start: 1300, end: 1460, detail: { source: 'network', kind: 'switch' } },
      { name: 'mw:mailbox-switch', start: 1000, end: 1460, detail: undefined },
    ]);
  });

  it('does not measure a switch that failed, was refused, or was picked long before this verification', () => {
    const h = harness();
    h.at(0); h.timing.switchClicked(() => true);
    h.timing.switchEnded();
    h.at(50); h.timing.accountVerified('switch'); h.timing.foldersSet('network'); h.timing.treeShown(); h.frame(66);
    // The acknowledgement was shown and is measured; the switch itself is not.
    expect(h.timeline().map((entry) => entry.name).sort()).toEqual(['mw:mailbox-switch-ack', 'mw:sidebar-ready']);
    // An abandoned pick, then a verification 61 s later (a restore at boot, say).
    h.at(1000); h.timing.switchClicked(() => true);
    h.at(62_000); h.timing.accountVerified('switch'); h.timing.foldersSet('network'); h.timing.treeShown(); h.frame(62_016);
    expect(h.timeline().filter((entry) => entry.name === 'mw:mailbox-switch')).toEqual([]);
    // A boot verification never closes a switch.
    h.at(70_000); h.timing.switchClicked(() => true);
    h.at(70_010); h.timing.accountVerified('boot'); h.timing.foldersSet('network'); h.timing.treeShown(); h.frame(70_026);
    expect(h.timeline().filter((entry) => entry.name === 'mw:sidebar-ready')).toHaveLength(3);
    expect(h.timeline().filter((entry) => entry.name === 'mw:mailbox-switch')).toEqual([]);
  });

  it('measures a folder click to the frame that shows the highlight, and to the paint after its rows', () => {
    const h = harness();
    let highlighted = false;
    h.at(200); h.timing.folderClicked(() => highlighted);
    highlighted = true;
    h.at(203); h.timing.folderRows('ram');
    // A later source for the same click (the network refresh) is not a second measure.
    h.timing.folderRows('network');
    h.frame(216);
    h.paint(217);
    expect(h.timeline()).toEqual([
      { name: 'mw:folder-highlight', start: 200, end: 216, detail: undefined },
      { name: 'mw:folder-rows', start: 200, end: 217, detail: { source: 'ram' } },
    ]);
  });

  it('a newer click supersedes an older one whose highlight has not shown', () => {
    const h = harness();
    h.at(0); h.timing.folderClicked(() => false);
    h.at(5); h.timing.folderClicked(() => true);
    h.frame(16);
    expect(h.timeline()).toEqual([{ name: 'mw:folder-highlight', start: 5, end: 16, detail: undefined }]);
    expect(h.queuedFrames()).toBe(0);
  });

  it('rows set without a click (boot, search, switch) are not measured, and a switch ends a pending click', () => {
    const h = harness();
    h.timing.folderRows('network');
    h.paint(10);
    h.at(20); h.timing.folderClicked(() => true);
    h.at(21); h.timing.accountVerified('switch');
    h.at(30); h.timing.folderRows('network');
    h.paint(40);
    expect(h.timeline().filter((entry) => entry.name === 'mw:folder-rows')).toEqual([]);
  });

  it('gives up on a highlight that never shows instead of polling for ever', () => {
    const h = harness();
    h.at(0); h.timing.folderClicked(() => false);
    for (let frame = 1; frame <= 200; frame++) h.frame(frame * 16);
    expect(h.queuedFrames()).toBe(0);
    expect(h.timeline()).toEqual([]);
  });

  it('keeps at most twice KEEP measures in the timeline and prunes back to the newest KEEP', () => {
    const h = harness();
    for (let click = 0; click < KEEP * 2 - 1; click++) {
      h.at(click * 100); h.timing.folderClicked(() => true); h.frame(click * 100 + 16);
    }
    expect(h.timeline()).toHaveLength(KEEP * 2 - 1);
    h.at(1_000_000); h.timing.accountVerified('boot'); h.timing.foldersSet('network'); h.timing.treeShown(); h.frame(1_000_050);
    expect([...h.cleared].sort()).toEqual([...SIDEBAR_MEASURES].sort());
    expect(h.timeline()).toHaveLength(KEEP);
    expect(h.timing.entries()).toHaveLength(KEEP);
    // The newest survive with their original times; the oldest are gone.
    expect(h.timeline().at(-1)).toEqual({ name: 'mw:sidebar-ready', start: 1_000_000, end: 1_000_050, detail: { source: 'network', kind: 'boot' } });
    expect(h.timeline()[0]).toEqual({ name: 'mw:folder-highlight', start: (KEEP * 2 - KEEP) * 100, end: (KEEP * 2 - KEEP) * 100 + 16, detail: undefined });
  });

  it('never throws into the app when the clock, a frame or the timeline fails', () => {
    const broken: SidebarTimingDeps = {
      now: () => { throw new Error('no clock'); },
      frame: () => { throw new Error('no frames'); },
      afterPaint: () => { throw new Error('no paint'); },
      measure: () => { throw new Error('no timeline'); },
      clear: () => { throw new Error('no timeline'); },
    };
    const timing = new SidebarTiming(broken);
    expect(() => {
      timing.accountVerified('boot'); timing.foldersSet('network'); timing.treeShown();
      timing.folderClicked(() => true); timing.folderRows('disk');
      timing.switchClicked(() => true); timing.switchEnded();
    }).not.toThrow();
    const h = harness();
    h.deps.measure = () => { throw new Error('quota'); };
    h.timing.accountVerified('boot'); h.timing.foldersSet('network');
    expect(() => { h.timing.treeShown(); h.frame(16); }).not.toThrow();
    expect(() => { h.timing.folderClicked(() => { throw new Error('detached'); }); h.frame(16); }).not.toThrow();
  });

  it('measures settings ready and confirmed once per verification, from a kept copy or the network', () => {
    const h = harness();
    // Nothing verified yet: nothing to count from.
    h.timing.settingsReady('network'); h.timing.settingsConfirmed();
    expect(h.timeline()).toEqual([]);
    h.at(100); h.timing.accountVerified('boot');
    h.at(260); h.timing.settingsConfirmed();
    h.at(300); h.timing.settingsConfirmed(); h.timing.settingsReady('kept-ram');
    expect(h.timeline()).toEqual([
      { name: 'mw:settings-ready', start: 100, end: 260, detail: { source: 'network', kind: 'boot' } },
      { name: 'mw:settings-confirmed', start: 100, end: 260, detail: { kind: 'boot' } },
    ]);
    // A switch to a mailbox seen before: the kept copy is usable at once, the answer confirms it later.
    h.at(1000); h.timing.accountVerified('switch');
    h.at(1001); h.timing.settingsReady('kept-ram');
    h.at(1160); h.timing.settingsConfirmed();
    expect(h.timeline().slice(2)).toEqual([
      { name: 'mw:settings-ready', start: 1000, end: 1001, detail: { source: 'kept-ram', kind: 'switch' } },
      { name: 'mw:settings-confirmed', start: 1000, end: 1160, detail: { kind: 'switch' } },
    ]);
  });

  it('measures a Settings open to the first frame that shows a control, and says whether the pane code was loaded', () => {
    const h = harness();
    let shown = false;
    h.at(0); h.timing.settingsOpened(() => shown);
    for (let frame = 1; frame <= 200; frame++) h.frame(frame * 16);
    // Still waiting after more frames than a folder highlight gets: a chunk and catalogs take longer.
    expect(h.queuedFrames()).toBe(1);
    h.timing.settingsChunkLoaded();
    shown = true;
    h.frame(3300);
    expect(h.timeline()).toEqual([{ name: 'mw:settings-open', start: 0, end: 3300, detail: { chunk: 'fetched' } }]);
    h.at(5000); h.timing.settingsOpened(() => shown); h.frame(5016);
    expect(h.timeline()[1]).toEqual({ name: 'mw:settings-open', start: 5000, end: 5016, detail: { chunk: 'loaded' } });
  });

  it('measures a section pick, and a newer pick or open supersedes one still waiting', () => {
    const h = harness();
    let second = false;
    h.at(0); h.timing.settingsSection(() => false);
    h.at(10); h.timing.settingsSection(() => second);
    h.frame(16);
    second = true;
    h.frame(32);
    expect(h.timeline()).toEqual([{ name: 'mw:settings-section', start: 10, end: 32, detail: undefined }]);
    expect(h.queuedFrames()).toBe(0);
  });

  it('carries only the fixed words in detail', () => {
    const h = harness();
    h.timing.accountVerified('switch'); h.timing.foldersSet('snapshot-disk'); h.timing.treeShown(); h.frame(8);
    h.timing.folderClicked(() => true); h.timing.folderRows('disk'); h.frame(16); h.paint(17);
    const words = new Set(['snapshot-ram', 'snapshot-disk', 'network', 'boot', 'switch', 'ram', 'disk']);
    for (const entry of h.timeline()) for (const [key, value] of Object.entries(entry.detail ?? {})) {
      expect(['source', 'kind']).toContain(key);
      expect(words.has(value)).toBe(true);
    }
  });
});
