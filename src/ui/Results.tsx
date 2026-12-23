import { fix } from '../engine';
import type { CircleAnalysis, CircleSuccess, SearchResult } from '../engine';
import type { Settings } from '../model/project';
import NumberFlow from '@number-flow/react';
import { usePalette } from './palette';

interface Props {
  settings: Settings;
  search: SearchResult | null;
  critical: CircleSuccess | null;
  /** Analysis of the hand-placed circle, if there is one. */
  trial: CircleAnalysis | null;
  problems: string[];
  busy: boolean;
  elapsed: number | null;
  onToggleTrial: () => void;
}

export function verdict(f: number | null): {
  word: string;
  text: string;
  level: 'fail' | 'warn' | 'ok';
} {
  if (f === null || !Number.isFinite(f))
    return { word: 'No result', text: 'No factor of safety could be computed.', level: 'warn' };
  if (f < 1)
    return {
      word: 'Unstable',
      text: 'F is below 1: failure is predicted on this surface.',
      level: 'fail',
    };
  if (f < 1.25)
    return {
      word: 'Marginal',
      text: 'F is between 1.00 and 1.25: little margin against sliding.',
      level: 'warn',
    };
  if (f < 1.5)
    return {
      word: 'Moderate',
      text: 'F is between 1.25 and 1.50: often accepted for temporary slopes.',
      level: 'ok',
    };
  return {
    word: 'Adequate',
    text: 'F is at least 1.50, the margin usually asked of permanent slopes.',
    level: 'ok',
  };
}

const LO = 0.5;
const HI = 2.5;

/**
 * The factor of safety on a graduated scale bar, drawn like the scale on a map: alternating
 * segments every 0.25, a band of zones above them, and a pointer for each method. The zones are
 * named in the verdict below, so colour is never the only cue.
 */
function Gauge({
  lead,
  other,
  leadName,
}: {
  lead: number | null;
  other: number | null;
  leadName: string;
}) {
  const pal = usePalette();
  const w = 272;
  const x = (f: number): number =>
    8 + ((Math.min(HI, Math.max(LO, f)) - LO) / (HI - LO)) * (w - 16);
  const zones: [number, number, string][] = [
    [LO, 1, pal.slip],
    [1, 1.25, pal.name === 'light' ? '#c58a1a' : '#d9a94a'],
    [1.25, 1.5, pal.name === 'light' ? '#8fb49a' : '#4f8a66'],
    [1.5, HI, pal.accent],
  ];
  const segments = Array.from({ length: 8 }, (_, i) => LO + i * 0.25);
  return (
    <svg
      className="gauge"
      width={w}
      height="64"
      viewBox={`0 0 ${w} 64`}
      role="img"
      aria-label={`${leadName} factor of safety ${lead === null ? 'not available' : lead.toFixed(3)} on a scale from 0.5 to 2.5`}
    >
      {zones.map(([a, b, colour]) => (
        <rect key={a} x={x(a)} y="20" width={x(b) - x(a)} height="4" fill={colour} />
      ))}
      {segments.map((f, i) => (
        <rect
          key={f}
          x={x(f)}
          y="26"
          width={x(f + 0.25) - x(f)}
          height="6"
          fill={i % 2 === 0 ? pal.ink : pal.paper}
          stroke={pal.ink}
          strokeWidth="0.7"
        />
      ))}
      <line x1={x(1)} y1="16" x2={x(1)} y2="36" stroke={pal.slip} strokeWidth="1.2" />
      {[0.5, 1, 1.5, 2, 2.5].map((f) => (
        <text
          key={f}
          x={x(f)}
          y="50"
          textAnchor="middle"
          fontSize="11"
          fontFamily="'Fira Sans Condensed', 'Fira Sans', sans-serif"
          fill={f === 1 ? pal.slip : pal.muted}
          fontWeight={f === 1 ? 500 : 400}
        >
          {f.toFixed(1)}
        </text>
      ))}
      {other !== null && (
        <g className="pointer" style={{ transform: `translateX(${x(other)}px)` }}>
          <path d="M-4.5 6 h9 l-4.5 9 z" fill={pal.paper} stroke={pal.soft} strokeWidth="1.2" />
        </g>
      )}
      {lead !== null && (
        <g className="pointer lead" style={{ transform: `translateX(${x(lead)}px)` }}>
          <path d="M-6 2 h12 l-6 12 z" fill={pal.ink} />
          <line x1="0" y1="14" x2="0" y2="38" stroke={pal.ink} strokeWidth="1.5" />
        </g>
      )}
      {lead !== null && lead > HI && (
        <text x={w - 8} y="62" textAnchor="end" fontSize="10.5" fill={pal.muted}>
          off the scale
        </text>
      )}
    </svg>
  );
}

/** A figure that rolls to its new value; the plain value is kept for screen readers and tests. */
function Figure({ value, testId }: { value: number | null; testId: string }) {
  return (
    <span className="value">
      <span className="sr-only" data-testid={testId}>
        {value === null ? '–' : fix(value, 3)}
      </span>
      <span aria-hidden="true">
        {value === null ? (
          '–'
        ) : (
          <NumberFlow
            value={Number(value.toFixed(3))}
            locales="en-GB"
            format={{ minimumFractionDigits: 3, maximumFractionDigits: 3, useGrouping: false }}
            transformTiming={{ duration: 280, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }}
            spinTiming={{ duration: 280, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }}
            opacityTiming={{ duration: 180, easing: 'ease-out' }}
          />
        )}
      </span>
    </span>
  );
}

function Rows({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="facts">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function circleRows(a: CircleSuccess): [string, string][] {
  return [
    ['Centre', `CH ${fix(a.circle.xc, 2)}  RL ${fix(a.circle.yc, 2)}`],
    ['Radius', `${fix(a.circle.r, 2)} m`],
    ['Toe end', `CH ${fix(a.toe.x, 2)}`],
    ['Crest end', `CH ${fix(a.crest.x, 2)}`],
    ['Greatest depth', `${fix(a.maxDepth, 2)} m`],
    ['Sliding mass', `${fix(a.area, 1)} m²  ·  ${fix(a.weight, 0)} kN/m`],
    ['Driving moment', `${fix(a.drivingMoment, 0)} kN·m/m`],
    [
      'Resisting (Bishop)',
      a.bishop.fos === null ? '–' : `${fix(a.bishop.resistingMoment, 0)} kN·m/m`,
    ],
    ['Resisting (ordinary)', `${fix(a.fellenius.resistingMoment, 0)} kN·m/m`],
  ];
}

/** The answer: factors of safety, where the critical circle is, and any cautions. */
export function Results({
  settings,
  search,
  critical,
  trial,
  problems,
  busy,
  elapsed,
  onToggleTrial,
}: Props) {
  const shown = trial?.ok ? trial : critical;
  const bishop = shown?.bishop.fos ?? null;
  const fellenius = shown?.fellenius.fos ?? null;
  const governing = settings.method === 'bishop' ? bishop : fellenius;
  const v = verdict(shown ? governing : null);
  const leadName = settings.method === 'bishop' ? 'Bishop simplified' : 'Ordinary (Fellenius)';
  const otherName = settings.method === 'bishop' ? 'Ordinary (Fellenius)' : 'Bishop simplified';
  const warnings = [...(shown?.warnings ?? []), ...(shown?.bishop.note ? [shown.bishop.note] : [])];

  return (
    <aside className="results" data-tour="results" aria-live="polite">
      <section className="panel answer">
        <header>
          <h2>Factor of safety</h2>
          <span className={`tag state ${busy ? 'busy' : ''}`}>
            {busy ? 'Searching' : trial ? 'Trial circle' : 'Critical circle'}
          </span>
        </header>
        {problems.length > 0 ? (
          <div className="problems" role="alert">
            <strong>The section cannot be analysed yet.</strong>
            <ul>
              {problems.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
        ) : !shown ? (
          <div className="problems" role="status">
            <strong>
              {trial && !trial.ok
                ? 'This trial circle cannot be analysed.'
                : busy
                  ? 'Working…'
                  : 'No slip circle found.'}
            </strong>
            <p>{trial && !trial.ok ? trial.message : (search?.message ?? '')}</p>
          </div>
        ) : (
          <>
            <div className="fos-main">
              <div className="fos lead">
                <span className="method">{leadName}</span>
                <Figure value={governing} testId={`fos-${settings.method}`} />
              </div>
              <div className="fos">
                <span className="method">{otherName}</span>
                <Figure
                  value={settings.method === 'bishop' ? fellenius : bishop}
                  testId={`fos-${settings.method === 'bishop' ? 'fellenius' : 'bishop'}`}
                />
              </div>
            </div>
            <Gauge
              lead={governing}
              other={settings.method === 'bishop' ? fellenius : bishop}
              leadName={leadName}
            />
            <p className={`verdict ${v.level}`}>
              <span>
                <b>{v.word}.</b> {v.text}
              </span>
            </p>
            {trial && !trial.ok && <p className="verdict warn">{trial.message}</p>}
          </>
        )}
      </section>

      {shown && (
        <section className="panel">
          <header>
            <h2>{trial?.ok ? 'Trial circle' : 'Critical circle'}</h2>
          </header>
          <Rows rows={circleRows(shown)} />
          {trial?.ok && critical && (
            <p className="hint">
              The search found F ={' '}
              {fix(
                (settings.method === 'bishop' ? critical.bishop.fos : critical.fellenius.fos) ??
                  NaN,
                3,
              )}
              ; no circle you place should come out lower.
            </p>
          )}
          <div className="row">
            <button
              type="button"
              className={settings.trial ? 'on' : ''}
              onClick={onToggleTrial}
              aria-pressed={settings.trial !== null}
            >
              {settings.trial ? 'Remove trial circle' : 'Place a trial circle'}
            </button>
          </div>
        </section>
      )}

      {warnings.length > 0 && (
        <section className="panel cautions">
          <header>
            <h2>Cautions</h2>
          </header>
          <ul>
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </section>
      )}

      {search && (
        <section className="panel">
          <header>
            <h2>Search record</h2>
          </header>
          <Rows
            rows={[
              ['Minimised', settings.method === 'bishop' ? 'Bishop simplified' : 'Ordinary method'],
              ['Trial centres', `${search.xs.length} × ${search.ys.length}`],
              ['Circles analysed', search.evaluated.toLocaleString('en-GB')],
              ['Best on the grid', search.gridMinimum === null ? '–' : fix(search.gridMinimum, 3)],
              [
                'After refinement',
                critical
                  ? fix(
                      (settings.method === 'bishop'
                        ? critical.bishop.fos
                        : critical.fellenius.fos) ?? NaN,
                      3,
                    )
                  : '–',
              ],
              ...(elapsed !== null ? ([['Time', `${elapsed} ms`]] as [string, string][]) : []),
            ]}
          />
        </section>
      )}
    </aside>
  );
}
