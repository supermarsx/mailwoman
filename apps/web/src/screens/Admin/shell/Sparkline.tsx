// A one-series trend line (t32-admin.md §2.1/§2.2).
//
// Inline SVG, one series per chart (two measures of different scale get two
// charts, never two axes). The title names the series, so there is no legend.
// Pointer hover shows the bucket's time and value; the text alternative is a
// visually hidden table with every point, and a visible summary line gives the
// latest and highest values in text.

import { For, Show, createMemo, createSignal, createUniqueId, type JSX } from 'solid-js';
import { formatNumber, formatTime, t, loadCatalog } from '../../../i18n';
import * as css from './shell.css.ts';
void loadCatalog('admin-shell');

export interface SparkPoint {
  /** Bucket start (Unix seconds). */
  t: number;
  /** Null marks unavailable history, rather than a measured zero. */
  value: number | null;
  /** The step this value was measured in (e.g. 1 ms), passed to the formatter. */
  resolution?: number | null | undefined;
}

export interface SparklineProps {
  title: string;
  points: readonly SparkPoint[];
  /** Formats a value for the hover (and the summary and table without `formatSet`). */
  format?: (n: number, resolution?: number | null) => string;
  /**
   * Builds one formatter for the whole series, so the summary and the table
   * read in one unit chosen from the largest value (durations: "0.4 ms",
   * "12 ms"). The hover keeps `format`, which picks the best unit per value.
   */
  formatSet?: (values: readonly (number | null)[]) => (n: number, resolution?: number | null) => string;
  /** Formats a bucket time. */
  formatTime?: (unixSecs: number) => string;
  tone?: 'accent' | 'danger';
  /** Shown instead of the chart when there are no points. */
  emptyText?: string;
  testId?: string;
}

const W = 100;
const H = 48;

export function Sparkline(props: SparklineProps): JSX.Element {
  const id = createUniqueId();
  const fmt = (n: number | null, resolution?: number | null): string => n === null ? t('admin-shell-not-available') : (props.format ? props.format(n, resolution) : formatNumber(n));
  const setFormat = createMemo(() => props.formatSet?.(props.points.map(p => p.value)));
  const fmtSet = (n: number | null, resolution?: number | null): string => {
    const f = setFormat();
    return n === null || f === undefined ? fmt(n, resolution) : f(n, resolution);
  };
  const fmtTime = (s: number): string =>
    props.formatTime ? props.formatTime(s) : formatTime(s * 1000);

  const geom = createMemo(() => {
    const pts = props.points;
    const known = pts.flatMap(p => p.value === null ? [] : [p.value]);
    const max = Math.max(0, ...known);
    const step = pts.length > 1 ? W / (pts.length - 1) : 0;
    const xy = pts.map((p, i) => p.value === null ? null : ({
      x: pts.length > 1 ? i * step : W / 2,
      y: max > 0 ? H - (p.value / max) * (H - 2) - 1 : H - 1,
    }));
    const segments: string[][] = [];
    let segment: string[] = [];
    for (const point of xy) {
      if (point === null) { if (segment.length) segments.push(segment); segment = []; }
      else segment.push(`${point.x},${point.y}`);
    }
    if (segment.length) segments.push(segment);
    return { max: known.length ? max : null, step, xy, segments };
  });
  const [hover, setHover] = createSignal<number | null>(null);

  function onMove(e: PointerEvent): void {
    const svg = e.currentTarget as SVGSVGElement;
    const box = svg.getBoundingClientRect();
    if (box.width === 0 || props.points.length === 0) return;
    // SVG coordinates remain left-to-right even when surrounding text is RTL.
    const frac = (e.clientX - box.left) / box.width;
    const i = Math.round(frac * (props.points.length - 1));
    setHover(Math.min(props.points.length - 1, Math.max(0, i)));
  }

  const latest = (): SparkPoint | undefined => props.points[props.points.length - 1];
  const maxResolution = (): number | null | undefined => {
    const max = geom().max;
    return max === null ? undefined : props.points.find(p => p.value === max)?.resolution;
  };

  return (
    <section class={css.chart} aria-labelledby={`${id}-title`} data-testid={props.testId}>
      <h3 id={`${id}-title`} class={css.chartTitle}>
        {props.title}
      </h3>
      <Show when={props.points.length > 0} fallback={<p class={css.chartSummary}>{props.emptyText}</p>}>
        <svg
          class={css.chartSvg}
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
        >
          <line class={css.chartBase} x1="0" y1={H - 0.5} x2={W} y2={H - 0.5} />
          <For each={geom().segments}>{segment => <polyline
            class={[css.chartLine, props.tone === 'danger' ? css.chartLineDanger : ''].join(' ')}
            points={segment.join(' ')}
          />}</For>
          <rect class={css.chartHit} x="0" y="0" width={W} height={H} />
          <Show when={hover() !== null && geom().xy[hover()!]}>
            {(p) => <rect class={css.chartDot} x={p().x - 1} y={p().y - 3} width="2" height="6" />}
          </Show>
        </svg>
        <p class={css.chartTip} aria-hidden="true">
          <Show when={hover() !== null && props.points[hover()!]}>
            {(p) => <span>{t('admin-shell-chart-point', { time: fmtTime(p().t), value: fmt(p().value, p().resolution) })}</span>}
          </Show>
        </p>
        <p class={css.chartSummary}>
          {t('admin-shell-chart-summary', {
            latest: fmtSet(latest()?.value ?? null, latest()?.resolution),
            max: fmtSet(geom().max, maxResolution()),
          })}
        </p>
        <table class={css.srOnly}>
          <caption>{props.title}</caption>
          <thead>
            <tr>
              <th scope="col">{t('admin-shell-chart-col-time')}</th>
              <th scope="col">{t('admin-shell-chart-col-value')}</th>
            </tr>
          </thead>
          <tbody>
            <For each={props.points}>
              {(p) => (
                <tr>
                  <td>{fmtTime(p.t)}</td>
                  <td>{fmtSet(p.value, p.resolution)}</td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </Show>
    </section>
  );
}
