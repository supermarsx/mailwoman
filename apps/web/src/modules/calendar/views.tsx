// The nine calendar views (plan §3 e4): day / 3-day / work-week / week share the
// vertical time grid; month + tri-month share the month grid; schedule + agenda
// share the list; year is a 12-mini-month overview. Every view renders the same
// `EventInstance` shape the controller exposes (engine-expanded), so views are
// agnostic to the mock-vs-engine backend. Conflict badges come from the
// controller's `hasConflict` set.
//
// a11y (t8-e2, SPEC §24): the month view is the flagship WAI-ARIA `grid` — a
// `role=grid` of `role=row` weeks and `role=gridcell` days with a single roving
// tabindex, full arrow-key date navigation (RTL-mirrored), and a polite live
// region announcing the focused day + its event count. The time grid's day
// headers form a companion navigable row. All user-controlled event titles are
// bidi-isolated (`<bdi>` for display, `isolate()` for accessible names).

import { For, Index, Match, Show, Switch, createEffect, createMemo, createSignal, createUniqueId, type JSX } from 'solid-js';
import { t, isolate } from '../../i18n';
import type { CalendarController } from './controller.ts';
import type { CalendarView, EventInstance } from './types.ts';
import { effectiveDir, inWindow, nextGridDate } from './a11y.ts';
import {
  addDays,
  addMonths,
  dateToCalDate,
  dayMinuteSpan,
  daysFrom,
  daysInMonth,
  formatDayHeader,
  formatFull,
  formatMonth,
  formatMonthYear,
  formatTime,
  formatWeekday,
  isToday,
  localeWeekStart,
  monthGrid,
  sameDay,
  startOfDay,
  startOfMonth,
  startOfWeek,
  weekdayNames,
} from './datetime.ts';
import * as css from './calendar.css.ts';
import { inAllDayRow, inkOn, layoutColumns, layoutRowSpans, spansDays, type ColumnSlot, type RowSpans, type SpanBar } from './layout.ts';

const HOUR_PX = 48;
/** Bar lanes before "+N more": the time grid's all-day row, and a month week. */
const ALL_DAY_LANES = 3;
const MONTH_LANES = 3;
/** Rows a month cell shows in all: bar lanes first, then single-day chips. */
const MONTH_ROWS = 4;

export interface ViewProps {
  controller: CalendarController;
  onOpenEvent: (inst: EventInstance) => void;
  /** Open the event editor to create at a focused date (grid Enter on an empty day). */
  onNewAt?: (day: Date) => void;
}

/** The plural "N events" fragment for a day (also used in accessible names). */
function eventsCount(n: number): string {
  return t('calendar-events-count', { count: n });
}

/** The states an event shows besides its time and title (t92): tentative,
 *  cancelled, and free (TRANSP:TRANSPARENT). Each has its own look, and each is
 *  spoken, so none of them is told by colour or pattern alone. */
function eventStates(inst: EventInstance): string[] {
  const out: string[] = [];
  if (inst.event.status === 'tentative') out.push(t('calendar-status-tentative'));
  if (inst.event.status === 'cancelled') out.push(t('calendar-status-cancelled'));
  if (inst.event.freeBusyStatus === 'free') out.push(t('calendar-busy-free'));
  return out;
}

function withStates(inst: EventInstance, label: string): string {
  const states = eventStates(inst);
  return states.length === 0 ? label : t('calendar-event-with-status', { event: label, status: states.join(', ') });
}

/** Accessible name for one event instance: time + isolated title (or "all day"),
 *  then its tentative / cancelled / free state. */
function eventLabel(inst: EventInstance): string {
  const title = isolate(inst.event.title);
  return withStates(
    inst,
    inst.allDay
      ? t('calendar-event-allday', { title })
      : t('calendar-event-at', { time: formatTime(inst.start), title }),
  );
}

/** Accessible name for a bar covering several days: its whole date range, so a
 *  bar cut at a week edge still says where the event starts and ends. */
function spanLabel(inst: EventInstance): string {
  if (!spansDays(inst)) return eventLabel(inst);
  const title = isolate(inst.event.title);
  const last = new Date(Math.max(inst.end.getTime() - 1, inst.start.getTime()));
  const start = inst.allDay ? formatFull(inst.start) : `${formatFull(inst.start)} ${formatTime(inst.start)}`;
  const end = inst.allDay ? formatFull(last) : `${formatFull(inst.end)} ${formatTime(inst.end)}`;
  return withStates(inst, t('calendar-event-range', { title, start, end }));
}

/** The live-region / cell announcement for a focused day. */
function announceDay(controller: CalendarController, day: Date): string {
  return t('calendar-announce', { date: formatFull(day), events: eventsCount(controller.instancesForDay(day).length) });
}

/** An event chip's calendar tint and the ink that reads on it. A free event
 *  (TRANSP:TRANSPARENT) is outlined in the calendar colour instead of filled:
 *  it does not block the time (t92). */
function chipStyle(inst: EventInstance): JSX.CSSProperties {
  if (inst.event.freeBusyStatus === 'free') return { 'border-color': inst.color };
  return { 'background-color': inst.color, color: inkOn(inst.color) };
}

/** `data-status` for a chip: only the non-default statuses are styled. */
function chipStatus(inst: EventInstance): string | undefined {
  const s = inst.event.status;
  return s === 'cancelled' || s === 'tentative' ? s : undefined;
}

/** `data-busy="free"` on an event that does not block time. */
function chipBusy(inst: EventInstance): string | undefined {
  return inst.event.freeBusyStatus === 'free' ? 'free' : undefined;
}

/** Diagonal hatching for a tentative event, drawn as an SVG pattern in the
 *  chip's own ink (`currentColor`): no CSS gradient (style rules, t92). */
function Hatch(): JSX.Element {
  const id = `mw-cal-hatch-${createUniqueId()}`;
  return (
    <svg class={css.hatch} aria-hidden="true" data-testid="event-hatch">
      <defs>
        <pattern id={id} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="2" height="6" fill="currentColor" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** The parts every event chip shares: the hatch when tentative, then the text. */
function ChipBody(props: { inst: EventInstance; children: JSX.Element }): JSX.Element {
  return (
    <>
      <Show when={props.inst.event.status === 'tentative'}>
        <Hatch />
      </Show>
      <span class={css.chipText}>{props.children}</span>
    </>
  );
}

/** Every instance touching any of `days`, once each, in start order. */
function instancesForDays(c: CalendarController, days: readonly Date[], keep: (i: EventInstance) => boolean): EventInstance[] {
  const seen = new Map<string, EventInstance>();
  for (const d of days) for (const i of c.instancesForDay(d)) if (keep(i) && !seen.has(i.key)) seen.set(i.key, i);
  return [...seen.values()].sort((a, b) => a.start.getTime() - b.start.getTime());
}

/** One bar of a row: starts in its first column's cell and reaches across
 *  `span` columns (logical inline size, so it grows leftwards under RTL). */
function SpanBarButton(props: {
  bar: SpanBar<EventInstance>;
  class: string;
  tabindex?: number | undefined;
  conflict: boolean;
  onOpen: (i: EventInstance) => void;
}): JSX.Element {
  const inst = (): EventInstance => props.bar.item;
  const edge = (): string | undefined => {
    const b = props.bar;
    if (b.continuesBefore && b.continuesAfter) return 'both';
    if (b.continuesBefore) return 'before';
    if (b.continuesAfter) return 'after';
    return undefined;
  };
  return (
    <button
      type="button"
      class={props.class}
      tabindex={props.tabindex}
      data-testid="span-bar"
      data-span={props.bar.span}
      data-continues={edge()}
      data-calendar-event-id={inst().event.id}
      data-status={chipStatus(inst())}
      data-busy={chipBusy(inst())}
      style={{ ...chipStyle(inst()), 'inline-size': `calc(${props.bar.span} * (100% + ${css.spanGap}) - ${css.spanGap})` }}
      title={inst().event.title}
      aria-label={spanLabel(inst())}
      onClick={(e) => {
        e.stopPropagation();
        props.onOpen(inst());
      }}
    >
      <ChipBody inst={inst()}>
        {inst().allDay || props.bar.continuesBefore ? '' : `${formatTime(inst().start)} `}
        <bdi>{inst().event.title}</bdi>
        <Show when={props.conflict}>
          <span class={css.conflictBadge} aria-label={t('calendar-conflict')}>!</span>
        </Show>
      </ChipBody>
    </button>
  );
}

/** The lane stack of one day cell: a bar where one starts in this column, an
 *  empty slot where a bar passes through or the lane is free, so every cell of
 *  the row keeps the bars on the same lines. */
function SpanLanes(props: {
  spans: RowSpans<EventInstance>;
  col: number;
  barClass: string;
  tabindex?: number | undefined;
  hasConflict: (id: string) => boolean;
  onOpen: (i: EventInstance) => void;
}): JSX.Element {
  const lanes = (): number[] => Array.from({ length: props.spans.lanes }, (_, i) => i);
  return (
    <For each={lanes()}>
      {(lane) => {
        const bar = (): SpanBar<EventInstance> | undefined => props.spans.bars.find((b) => b.lane === lane && b.startCol === props.col);
        return (
          <div class={css.spanLane}>
            <Show when={bar()}>
              {(b) => (
                <SpanBarButton
                  bar={b()}
                  class={props.barClass}
                  tabindex={props.tabindex}
                  conflict={props.hasConflict(b().item.event.id)}
                  onOpen={props.onOpen}
                />
              )}
            </Show>
          </div>
        );
      }}
    </For>
  );
}

/** How many day-columns each time-grid view shows. */
function dayCount(view: CalendarView): number {
  switch (view) {
    case 'day':
      return 1;
    case '3day':
      return 3;
    case 'work-week':
      return 5;
    default:
      return 7;
  }
}

/** The first day of a time-grid view around the focused date. */
function gridStart(view: CalendarView, focus: Date): Date {
  if (view === 'day' || view === '3day') return startOfDay(focus);
  return startOfWeek(focus, localeWeekStart());
}

function EventChip(props: {
  inst: EventInstance;
  top: number;
  height: number;
  slot: ColumnSlot;
  conflict: boolean;
  onOpen: (i: EventInstance) => void;
}): JSX.Element {
  return (
    <button
      type="button"
      class={css.eventBlock}
      data-calendar-event-id={props.inst.event.id}
      data-status={chipStatus(props.inst)}
      data-busy={chipBusy(props.inst)}
      style={{
        ...chipStyle(props.inst),
        top: `${props.top}px`,
        height: `${props.height}px`,
        // Concurrent events share the day column side by side (Outlook-style).
        'inset-inline-start': `calc(${(props.slot.col / props.slot.cols) * 100}% + 2px)`,
        width: `calc(${100 / props.slot.cols}% - 4px)`,
      }}
      title={props.inst.event.title}
      aria-label={eventLabel(props.inst)}
      onClick={() => props.onOpen(props.inst)}
    >
      <ChipBody inst={props.inst}>
        {formatTime(props.inst.start)} <bdi>{props.inst.event.title}</bdi>
        <Show when={props.conflict}>
          <span class={css.conflictBadge} aria-label={t('calendar-conflict')}>{t('calendar-conflict')}</span>
        </Show>
      </ChipBody>
    </button>
  );
}

export function TimeGridView(props: ViewProps): JSX.Element {
  const c = props.controller;
  const view = (): CalendarView => c.view();
  const days = (): Date[] => daysFrom(gridStart(view(), c.focusDate()), dayCount(view()));
  const hours = Array.from({ length: 24 }, (_, h) => h);
  const cols = (): string => `3.5rem repeat(${days().length}, 1fr)`;

  // All-day and day-or-longer events live in the all-day row, never the hourly grid.
  const timed = (day: Date): EventInstance[] => c.instancesForDay(day).filter((i) => !inAllDayRow(i));
  // t92: all-day and day-or-longer events are bars across the days they cover,
  // cut at the view's edges; past three lanes a day says "+N more".
  const allDaySpans = createMemo(() => layoutRowSpans(instancesForDays(c, days(), inAllDayRow), days(), ALL_DAY_LANES));

  /** A day's timed instances with their minute span and overlap column. */
  function placed(day: Date): Array<{ inst: EventInstance; top: number; height: number; slot: ColumnSlot }> {
    const rows = timed(day).flatMap((inst) => {
      const s = dayMinuteSpan(inst.start, inst.end, day);
      return s === null ? [] : [{ inst, top: s.top, height: s.height }];
    });
    const slots = layoutColumns(rows.map((r) => ({ start: r.top, end: r.top + r.height })));
    return rows.map((r, i) => ({ ...r, slot: slots[i]! }));
  }

  // Roving date navigation across the day-header row (companion to the month grid).
  const [hdrActive, setHdrActive] = createSignal<Date>(startOfDay(c.focusDate()));
  let headerEl: HTMLDivElement | undefined;
  createEffect(() => {
    const f = startOfDay(c.focusDate());
    setHdrActive((prev) => (sameDay(prev, f) ? prev : f));
  });
  const liveText = createMemo(() => announceDay(c, hdrActive()));

  function focusHeader(day: Date): void {
    headerEl?.querySelector<HTMLElement>(`[data-date="${dateToCalDate(day)}"]`)?.focus();
  }
  function onHeaderKey(e: KeyboardEvent): void {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      c.goToDate(hdrActive());
      return;
    }
    const back = effectiveDir(headerEl) === 'rtl' ? 1 : -1;
    let delta = 0;
    if (e.key === 'ArrowRight') delta = -back;
    else if (e.key === 'ArrowLeft') delta = back;
    else if (e.key === 'Home') delta = -999;
    else if (e.key === 'End') delta = 999;
    else return;
    e.preventDefault();
    const list = days();
    const idx = list.findIndex((d) => sameDay(d, hdrActive()));
    const nextIdx = Math.max(0, Math.min(list.length - 1, (idx < 0 ? 0 : idx) + delta));
    const next = list[nextIdx];
    if (next !== undefined) {
      setHdrActive(startOfDay(next));
      focusHeader(next);
    }
  }

  return (
    <div class={css.timeGridView}>
      <div class={css.srOnly} aria-live="polite" aria-atomic="true">{liveText()}</div>
      <div ref={headerEl} role="grid" aria-label={t('calendar-time-grid')}>
        {/* grid → row → gridcell (WCAG 1.3.1): the day headers are a single grid
            row; the CSS grid lives on the row so the layout is unchanged. */}
        <div role="row" class={css.gridRow} style={{ 'grid-template-columns': cols() }}>
          <div class={css.gutter} role="presentation" />
          <For each={days()}>
            {(d) => (
              <div
                role="gridcell"
                data-date={dateToCalDate(d)}
                tabindex={sameDay(d, hdrActive()) ? 0 : -1}
                aria-current={isToday(d) ? 'date' : undefined}
                aria-label={formatDayHeader(d)}
                aria-description={t('calendar-cell', { date: formatFull(d), events: eventsCount(c.instancesForDay(d).length) })}
                class={css.dayHeader}
                onKeyDown={onHeaderKey}
                onFocus={() => setHdrActive(startOfDay(d))}
                onClick={() => c.goToDate(d)}
              >
                <span aria-hidden="true">{formatDayHeader(d)}</span>
              </div>
            )}
          </For>
        </div>
      </div>
      {/* Only the column track is dynamic. `display:grid` and the border are on
          `allDayRow` already — restating them inline made Solid hoist them into
          the compiled template as a literal `style="…"` attribute, which
          `style-src 'self'` blocks (t24-e13); the inline `1px solid` also
          overrode the class's themed border colour with `currentColor`. */}
      <div style={{ 'grid-template-columns': cols() }} class={css.allDayRow}>
        <div class={`${css.gutter} ${css.allDayLabel}`}>
          {t('calendar-all-day')}
        </div>
        <Index each={days()}>
          {(d, col) => (
            <div class={css.allDayCell} data-testid="all-day-cell" data-date={dateToCalDate(d())}>
              <SpanLanes
                spans={allDaySpans()}
                col={col}
                barClass={css.allDayChip}
                hasConflict={(id) => c.hasConflict(id)}
                onOpen={props.onOpenEvent}
              />
              <Show when={(allDaySpans().hidden[col] ?? 0) > 0}>
                <button
                  type="button"
                  class={css.moreLink}
                  data-testid="span-more"
                  aria-label={t('calendar-more-label', { count: allDaySpans().hidden[col] ?? 0, date: formatFull(d()) })}
                  onClick={() => {
                    c.setView('day');
                    c.goToDate(d());
                  }}
                >
                  {t('calendar-more', { count: allDaySpans().hidden[col] ?? 0 })}
                </button>
              </Show>
            </div>
          )}
        </Index>
      </div>
      <div class={css.timeBody} style={{ 'grid-template-columns': cols() }}>
        <div class={css.gutter}>
          <For each={hours}>
            {(h) => (
              <div class={css.hourCell}>
                {h === 0 ? '' : `${String(h).padStart(2, '0')}:00`}
              </div>
            )}
          </For>
        </div>
        <For each={days()}>
          {(day) => (
            <div class={css.dayColumn} data-testid="day-column">
              <For each={hours}>{() => <div class={css.hourLine} />}</For>
              <For each={placed(day)}>
                {(p) => (
                  <EventChip
                    inst={p.inst}
                    top={(p.top / 60) * HOUR_PX}
                    height={(p.height / 60) * HOUR_PX}
                    slot={p.slot}
                    conflict={c.hasConflict(p.inst.event.id)}
                    onOpen={props.onOpenEvent}
                  />
                )}
              </For>
            </div>
          )}
        </For>
      </div>
    </div>
  );
}

/** The interactive month grid (WAI-ARIA `grid`), used by the Month view. */
export function MonthView(props: ViewProps): JSX.Element {
  const c = props.controller;
  const weekStart = localeWeekStart();
  const focus = (): Date => c.focusDate();
  const weeks = (): Date[][] => monthGrid(focus().getFullYear(), focus().getMonth(), weekStart);

  const [active, setActive] = createSignal<Date>(startOfDay(c.focusDate()));
  let gridEl: HTMLDivElement | undefined;
  let wantFocus = false;

  // Realign the roving anchor when the focus date changes externally
  // (Today / prev / next / view switch) — without stealing focus.
  createEffect(() => {
    const f = startOfDay(c.focusDate());
    setActive((prev) => (sameDay(prev, f) ? prev : f));
  });

  // After a month-crossing navigation reloads + re-renders, pull DOM focus onto
  // the active cell so keyboard nav feels continuous across month boundaries.
  createEffect(() => {
    c.instances();
    c.focusDate();
    if (!wantFocus) return;
    wantFocus = false;
    queueMicrotask(() => gridEl?.querySelector<HTMLElement>(`[data-date="${dateToCalDate(active())}"]`)?.focus());
  });

  const liveText = createMemo(() => announceDay(c, active()));

  function focusCell(day: Date): void {
    gridEl?.querySelector<HTMLElement>(`[data-date="${dateToCalDate(day)}"]`)?.focus();
  }

  function openDay(day: Date): void {
    const evs = c.instancesForDay(day);
    if (evs.length > 0) props.onOpenEvent(evs[0]!);
    else props.onNewAt?.(day);
  }

  function onKeyDown(e: KeyboardEvent): void {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openDay(active());
      return;
    }
    const next = nextGridDate(e.key, active(), { dir: effectiveDir(gridEl), weekStart, shift: e.shiftKey });
    if (next === null) return;
    e.preventDefault();
    const nd = startOfDay(next);
    setActive(nd);
    if (inWindow(nd, c.window())) {
      focusCell(nd);
    } else {
      wantFocus = true;
      c.goToDate(nd);
    }
  }

  return (
    <div class={css.viewColumn}>
      <div class={css.srOnly} aria-live="polite" aria-atomic="true" data-testid="calendar-live">{liveText()}</div>
      <div class={css.weekdayHead} aria-hidden="true">
        <For each={weekdayNames(weekStart)}>{(w) => <div class={css.weekdayCell}>{w}</div>}</For>
      </div>
      <div
        ref={gridEl}
        role="grid"
        aria-label={t('calendar-month-grid', { month: formatMonthYear(focus()) })}
        class={css.monthGridRows}
        onKeyDown={onKeyDown}
      >
        <For each={weeks()}>
          {(week) => {
            // t92: events covering several days are one bar per week row.
            const spans = createMemo(() => layoutRowSpans(instancesForDays(c, week, spansDays), week, MONTH_LANES));
            return (
            <div role="row" class={css.monthRow}>
              <For each={week}>
                {(day, colIndex) => {
                  const col = (): number => colIndex();
                  const inMonth = (): boolean => day.getMonth() === focus().getMonth();
                  const evs = (): EventInstance[] => c.instancesForDay(day);
                  const singles = (): EventInstance[] => evs().filter((i) => !spansDays(i));
                  const chipRoom = (): number => Math.max(0, MONTH_ROWS - spans().lanes);
                  const more = (): number => (spans().hidden[col()] ?? 0) + Math.max(0, singles().length - chipRoom());
                  const isActive = (): boolean => sameDay(day, active());
                  return (
                    <div
                      role="gridcell"
                      data-date={dateToCalDate(day)}
                      tabindex={isActive() ? 0 : -1}
                      aria-selected={isActive()}
                      aria-current={isToday(day) ? 'date' : undefined}
                      aria-label={t('calendar-cell', { date: formatFull(day), events: eventsCount(evs().length) })}
                      class={inMonth() ? css.monthCell : css.monthCellOut}
                      onFocus={() => setActive(startOfDay(day))}
                      onClick={() => {
                        setActive(startOfDay(day));
                        openDay(day);
                      }}
                    >
                      <span class={isToday(day) ? css.dayNumToday : css.dayNum} aria-hidden="true">{day.getDate()}</span>
                      <SpanLanes
                        spans={spans()}
                        col={col()}
                        barClass={css.monthEvent}
                        tabindex={-1}
                        hasConflict={(id) => c.hasConflict(id)}
                        onOpen={props.onOpenEvent}
                      />
                      <For each={singles().slice(0, chipRoom())}>
                        {(inst) => (
                          <button
                            type="button"
                            tabindex={-1}
                            class={css.monthEvent}
                            data-calendar-event-id={inst.event.id} data-status={chipStatus(inst)}
                            data-busy={chipBusy(inst)}
                            style={chipStyle(inst)}
                            title={inst.event.title}
                            aria-label={eventLabel(inst)}
                            onClick={(e) => {
                              e.stopPropagation();
                              props.onOpenEvent(inst);
                            }}
                          >
                            <ChipBody inst={inst}>
                              {inst.allDay ? '' : `${formatTime(inst.start)} `}
                              <bdi>{inst.event.title}</bdi>
                              <Show when={c.hasConflict(inst.event.id)}>
                                <span class={css.conflictBadge} aria-label={t('calendar-conflict')}>!</span>
                              </Show>
                            </ChipBody>
                          </button>
                        )}
                      </For>
                      <Show when={more() > 0}>
                        <span class={css.dimText} data-testid="month-more" aria-label={t('calendar-more-label', { count: more(), date: formatFull(day) })}>
                          {t('calendar-more', { count: more() })}
                        </span>
                      </Show>
                    </div>
                  );
                }}
              </For>
            </div>
            );
          }}
        </For>
      </div>
    </div>
  );
}

/** Display-only month grid (no roving nav) — used by the Quarter/tri-month view. */
function MonthGrid(props: { controller: CalendarController; year: number; month0: number; onOpenEvent: (i: EventInstance) => void }): JSX.Element {
  const weekStart = localeWeekStart();
  const weeks = (): Date[][] => monthGrid(props.year, props.month0, weekStart);
  return (
    <div class={css.viewColumn}>
      <div class={css.weekdayHead} aria-hidden="true">
        <For each={weekdayNames(weekStart)}>{(w) => <div class={css.weekdayCell}>{w}</div>}</For>
      </div>
      <div class={css.monthGridEl}>
        <For each={weeks()}>
          {(week) => (
            <For each={week}>
              {(day) => {
                const inMonth = day.getMonth() === props.month0;
                const evs = props.controller.instancesForDay(day);
                return (
                  <div
                    class={inMonth ? css.monthCell : css.monthCellOut}
                    aria-label={t('calendar-cell', { date: formatFull(day), events: eventsCount(evs.length) })}
                  >
                    <span class={isToday(day) ? css.dayNumToday : css.dayNum} aria-hidden="true">{day.getDate()}</span>
                    <For each={evs.slice(0, 4)}>
                      {(inst) => (
                        <button
                          type="button"
                          class={css.monthEvent}
                          data-calendar-event-id={inst.event.id} data-status={chipStatus(inst)}
                          style={chipStyle(inst)}
                          title={inst.event.title}
                          aria-label={eventLabel(inst)}
                          onClick={() => props.onOpenEvent(inst)}
                        >
                          {inst.allDay ? '' : `${formatTime(inst.start)} `}
                          <bdi>{inst.event.title}</bdi>
                          <Show when={props.controller.hasConflict(inst.event.id)}>
                            <span class={css.conflictBadge} aria-label={t('calendar-conflict')}>!</span>
                          </Show>
                        </button>
                      )}
                    </For>
                    <Show when={evs.length > 4}>
                      <span class={css.dimText}>{t('calendar-more', { count: evs.length - 4 })}</span>
                    </Show>
                  </div>
                );
              }}
            </For>
          )}
        </For>
      </div>
    </div>
  );
}

export function TriMonthView(props: ViewProps): JSX.Element {
  const months = (): Date[] => {
    const base = startOfMonth(props.controller.focusDate());
    return [addMonths(base, -1), base, addMonths(base, 1)];
  };
  return (
    <div class={css.triMonth}>
      <For each={months()}>
        {(m) => (
          <div>
            <div class={css.miniTitle}>
              {formatMonth(m)} {m.getFullYear()}
            </div>
            <MonthGrid controller={props.controller} year={m.getFullYear()} month0={m.getMonth()} onOpenEvent={props.onOpenEvent} />
          </div>
        )}
      </For>
    </div>
  );
}

/** Agenda: upcoming instances grouped under per-day headers (distinct from the
 *  flat, gap-aware Schedule feed below). */
export function AgendaView(props: ViewProps): JSX.Element {
  const days = (): Date[] => {
    const start = startOfDay(props.controller.focusDate());
    return Array.from({ length: 30 }, (_, i) => addDays(start, i)).filter(
      (d) => props.controller.instancesForDay(d).length > 0,
    );
  };
  return (
    <div class={css.agenda} role="list" aria-label={t('calendar-view-agenda')}>
      <Show when={days().length > 0} fallback={<p class={css.dimText}>{t('calendar-no-events-30')}</p>}>
        <For each={days()}>
          {(day) => (
            <div class={css.agendaDay} role="listitem">
              <div class={css.agendaDate}>
                {formatWeekday(day)} {day.getDate()}/{day.getMonth() + 1}
              </div>
              <For each={props.controller.instancesForDay(day)}>
                {(inst) => (
                  <button type="button" class={css.agendaRow} data-calendar-event-id={inst.event.id} data-status={chipStatus(inst)} aria-label={eventLabel(inst)} onClick={() => props.onOpenEvent(inst)}>
                    <span class={css.agendaTime} aria-hidden="true">
                      {inst.allDay ? t('calendar-all-day-full') : `${formatTime(inst.start)} – ${formatTime(inst.end)}`}
                    </span>
                    <span class={css.agendaDot} style={{ background: inst.color }} aria-hidden="true" />
                    <span><bdi>{inst.event.title}</bdi></span>
                    <Show when={props.controller.hasConflict(inst.event.id)}>
                      <span class={css.conflictBadge} aria-label={t('calendar-conflict')}>{t('calendar-conflict')}</span>
                    </Show>
                  </button>
                )}
              </For>
            </div>
          )}
        </For>
      </Show>
    </div>
  );
}

/** A compact "Xh Ym" gap duration for the schedule's free-time rows. */
function formatGap(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h > 0 && m > 0) return t('calendar-gap-hm', { h, m });
  if (h > 0) return t('calendar-gap-h', { h });
  return t('calendar-gap-m', { m });
}

/**
 * The Schedule view — a distinct render from the Agenda list (which groups
 * events under per-day headers). Schedule is a single flat chronological feed of
 * every upcoming instance across the 30-day window, with a day divider whenever
 * the date changes and an explicit free-time row between consecutive same-day
 * events, plus a start–end time range and duration per event. This planner-style
 * timeline is what makes it visibly different from Agenda (plan #15: "stop
 * aliasing agenda — render a real distinct schedule view").
 */
export function ScheduleView(props: ViewProps): JSX.Element {
  const c = props.controller;
  const items = createMemo<EventInstance[]>(() => {
    const start = startOfDay(c.focusDate());
    const seen = new Set<string>();
    const out: EventInstance[] = [];
    for (let i = 0; i < 30; i += 1) {
      for (const inst of c.instancesForDay(addDays(start, i))) {
        if (seen.has(inst.key)) continue;
        seen.add(inst.key);
        out.push(inst);
      }
    }
    return out.sort((a, b) => a.start.getTime() - b.start.getTime());
  });

  function scheduleLabel(inst: EventInstance): string {
    const title = isolate(inst.event.title);
    return inst.allDay
      ? t('calendar-event-allday', { title })
      : t('calendar-schedule-row', { start: formatTime(inst.start), end: formatTime(inst.end), title });
  }

  return (
    <div class={css.schedule} role="list" aria-label={t('calendar-view-schedule')} data-testid="schedule-view">
      <Show when={items().length > 0} fallback={<p class={css.dimText}>{t('calendar-no-events-30')}</p>}>
        <For each={items()}>
          {(inst, i) => {
            const prev = (): EventInstance | undefined => (i() > 0 ? items()[i() - 1] : undefined);
            const newDay = (): boolean => {
              const p = prev();
              return p === undefined || !sameDay(p.start, inst.start);
            };
            const gapMin = (): number => {
              const p = prev();
              if (p === undefined || newDay() || inst.allDay || p.allDay) return 0;
              return Math.round((inst.start.getTime() - p.end.getTime()) / 60000);
            };
            return (
              <>
                <Show when={newDay()}>
                  <div class={css.scheduleDay} role="listitem">{formatFull(inst.start)}</div>
                </Show>
                <Show when={gapMin() > 0}>
                  <div class={css.scheduleGap} role="listitem" data-testid="schedule-gap">
                    {t('calendar-schedule-free', { gap: formatGap(gapMin()) })}
                  </div>
                </Show>
                <div role="listitem">
                  <button type="button" class={css.scheduleRow} data-calendar-event-id={inst.event.id} data-status={chipStatus(inst)} aria-label={scheduleLabel(inst)} onClick={() => props.onOpenEvent(inst)}>
                    <span class={css.scheduleRange} aria-hidden="true">
                      {inst.allDay ? t('calendar-all-day-full') : `${formatTime(inst.start)} – ${formatTime(inst.end)}`}
                    </span>
                    <span class={css.scheduleDot} style={{ background: inst.color }} aria-hidden="true" />
                    <span class={css.scheduleTitle}><bdi>{inst.event.title}</bdi></span>
                    <Show when={inst.event.locations[0] !== undefined}>
                      <span class={css.dimText}><bdi>{inst.event.locations[0]!.name}</bdi></span>
                    </Show>
                    <Show when={c.hasConflict(inst.event.id)}>
                      <span class={css.conflictBadge} aria-label={t('calendar-conflict')}>{t('calendar-conflict')}</span>
                    </Show>
                  </button>
                </div>
              </>
            );
          }}
        </For>
      </Show>
    </div>
  );
}

export function YearView(props: ViewProps): JSX.Element {
  const year = (): number => props.controller.focusDate().getFullYear();
  const months = Array.from({ length: 12 }, (_, m) => m);
  return (
    <div class={css.yearGrid}>
      <For each={months}>
        {(m0) => {
          const first = new Date(year(), m0, 1);
          const total = daysInMonth(year(), m0);
          const days = Array.from({ length: total }, (_, i) => new Date(year(), m0, i + 1));
          return (
            <div class={css.miniMonth}>
              <div class={css.miniTitle}>{formatMonth(first)}</div>
              <div class={css.miniGrid}>
                <For each={days}>
                  {(day) => {
                    const count = props.controller.instancesForDay(day).length;
                    const cls = isToday(day) ? css.miniDayToday : count > 0 ? css.miniDayEvent : css.miniDay;
                    return (
                      <button
                        type="button"
                        class={cls}
                        aria-label={t('calendar-cell', { date: formatFull(day), events: eventsCount(count) })}
                        onClick={() => props.controller.goToDate(day)}
                      >
                        {day.getDate()}
                      </button>
                    );
                  }}
                </For>
              </div>
            </div>
          );
        }}
      </For>
    </div>
  );
}

/** Route the active view to its component. */
export function ActiveView(props: ViewProps): JSX.Element {
  const v = (): CalendarView => props.controller.view();
  const isGrid = (): boolean => v() === 'day' || v() === '3day' || v() === 'work-week' || v() === 'week';
  return (
    <Switch fallback={<TimeGridView {...props} />}>
      <Match when={isGrid()}>
        <TimeGridView {...props} />
      </Match>
      <Match when={v() === 'month'}>
        <MonthView {...props} />
      </Match>
      <Match when={v() === 'tri-month'}>
        <TriMonthView {...props} />
      </Match>
      <Match when={v() === 'schedule'}>
        <ScheduleView {...props} />
      </Match>
      <Match when={v() === 'agenda'}>
        <AgendaView {...props} />
      </Match>
      <Match when={v() === 'year'}>
        <YearView {...props} />
      </Match>
    </Switch>
  );
}
