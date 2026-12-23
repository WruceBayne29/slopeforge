import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Drawer } from '@base-ui/react/drawer';
import { Menu } from '@base-ui/react/menu';
import { Tabs } from '@base-ui/react/tabs';
import {
  ChevronDown,
  CircleHelp,
  FileDown,
  FolderOpen,
  Link2,
  Moon,
  Redo2,
  Save,
  SlidersHorizontal,
  Sun,
  Undo2,
  X,
} from 'lucide-react';
import { analyseCircle, prepare } from '../engine';
import type { CircleAnalysis, PreparedModel, SlopeModel } from '../engine';
import { parseProjectText, ProjectFormatError, serializeProject } from '../io/projectFile';
import { decodeProject, payloadFromHash, shareUrl } from '../io/share';
import { deletePoint, linePoints, movePoint } from '../model/edit';
import { defaultProject, EXAMPLES, findExample } from '../model/examples';
import { historyReducer, startHistory } from '../model/history';
import { cleanSettings, cloneProject } from '../model/project';
import type { Project, Settings } from '../model/project';
import { Compare, Sensitivity, SliceForces, SliceTable, Working } from './Details';
import type { DetailTab } from './Details';
import { buildReport, reportFileName } from '../io/report';
import type { Figure } from '../io/report';
import { MapSelect, Tip, TipProvider, useMedia } from './controls';
import { TextField } from './fields';
import { About, Tour } from './Guide';
import { LogPanel } from './LogPanel';
import { Results } from './Results';
import { rasterise } from './rasterise';
import { Section } from './Section';
import type { Selection } from './Section';
import { notify, Toasts } from './toast';
import { initialTheme, LIGHT, NIGHT, PaletteContext, THEME_KEY } from './palette';
import type { Theme } from './palette';
import { useAnalysis } from './useAnalysis';

const TABS: { id: DetailTab; label: string }[] = [
  { id: 'slices', label: 'Slice table' },
  { id: 'working', label: 'Working' },
  { id: 'forces', label: 'Slice forces' },
  { id: 'compare', label: 'Fellenius vs Bishop' },
  { id: 'sensitivity', label: 'Sensitivity' },
];

const TOUR_KEY = 'slopeforge-tour-seen';

/** The mark: contour lines of a hillside crossed by a slip circle. */
function Logo() {
  return (
    <svg className="logo" width="32" height="32" viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="var(--accent)" />
      <g fill="none" stroke="var(--accent-ink)" strokeOpacity="0.55" strokeLinecap="round">
        <path d="M-2 50c14-2 22-10 30-22s16-20 38-22" strokeWidth="2.5" />
        <path d="M-2 60c18-2 28-10 36-22s14-18 32-20" strokeWidth="4.5" />
        <path d="M-2 40c10-2 16-8 22-18S32 4 44-2" strokeWidth="2.5" />
      </g>
      <path
        d="M14 56a34 34 0 0 0 40-38"
        fill="none"
        stroke="var(--accent-ink)"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function download(name: string, text: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const slug = (title: string): string =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40) || 'slope';

export function App() {
  const [history, dispatch] = useReducer(historyReducer, undefined, () =>
    startHistory(defaultProject()),
  );
  const project = history.present;
  const { model, settings } = project;
  const [selection, setSelection] = useState<Selection | null>(null);
  const [selectedSlice, setSelectedSlice] = useState<number | null>(null);
  // On a phone the centre grid crowds the section, so it starts hidden there.
  const [showMap, setShowMap] = useState(() => window.innerWidth >= 700);
  const [showSlices, setShowSlices] = useState(true);
  const [tab, setTab] = useState<DetailTab>('slices');
  const [exampleId, setExampleId] = useState(EXAMPLES[0].id);
  const [about, setAbout] = useState(false);
  const [theme, setTheme] = useState<Theme>(initialTheme);
  // The PDF figure is always drawn on light map paper.
  const [exporting, setExporting] = useState(false);
  const phone = useMedia('(max-width: 700px)');
  const [sheet, setSheet] = useState(false);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'night' ? NIGHT.page : LIGHT.page);
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // private browsing: the theme falls back to the system setting next time
    }
  }, [theme]);
  const palette = exporting || theme === 'light' ? LIGHT : NIGHT;
  const [tour, setTour] = useState(() => {
    try {
      return window.localStorage.getItem(TOUR_KEY) === null && !window.location.hash;
    } catch {
      return false;
    }
  });
  const endTour = useCallback(() => {
    setTour(false);
    try {
      window.localStorage.setItem(TOUR_KEY, '1');
    } catch {
      // private browsing: the tour will simply show again next time
    }
  }, []);
  const fileInput = useRef<HTMLInputElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const prepared = useMemo<PreparedModel | null>(() => {
    try {
      return prepare(model);
    } catch {
      return null;
    }
  }, [model]);

  const analysis = useAnalysis(model, settings, {
    sensitivity: tab === 'sensitivity',
    other: tab === 'compare',
  });
  const response = analysis.response;
  const search = response?.search ?? null;
  const critical = prepared ? (search?.critical ?? null) : null;
  const trial = useMemo<CircleAnalysis | null>(
    () =>
      settings.trial && prepared
        ? analyseCircle(prepared, settings.trial, { slices: settings.slices })
        : null,
    [prepared, settings.trial, settings.slices],
  );
  const shown = trial?.ok ? trial : critical;

  const commit = useCallback((next: Project) => dispatch({ type: 'commit', project: next }), []);
  const commitModel = useCallback(
    (m: SlopeModel) => commit({ ...project, model: m }),
    [commit, project],
  );
  const commitSettings = useCallback(
    (patch: Partial<Settings>) =>
      commit({ ...project, settings: cleanSettings({ ...settings, ...patch }) }),
    [commit, project, settings],
  );
  const load = useCallback((next: Project) => {
    dispatch({ type: 'load', project: cloneProject(next) });
    setSelection(null);
    setSelectedSlice(null);
  }, []);

  // A project in the URL fragment takes precedence over the default example.
  useEffect(() => {
    const payload = payloadFromHash(window.location.hash);
    if (!payload) return;
    decodeProject(payload)
      .then((shared) => {
        load(shared);
        setExampleId('');
        notify('Opened the section from the link.');
      })
      .catch((e: unknown) =>
        notify(e instanceof Error ? e.message : 'This link could not be opened.', 'error'),
      );
  }, [load]);

  const toggleTrial = useCallback(() => {
    if (settings.trial) commitSettings({ trial: null });
    else if (critical) {
      const c = critical.circle;
      commitSettings({
        trial: { xc: Math.round(c.xc), yc: Math.round(c.yc + 2), r: Math.round(c.r + 2) },
      });
    } else {
      const g = model.ground;
      const span = g[g.length - 1].x - g[0].x;
      const high = Math.max(...g.map((p) => p.y));
      commitSettings({ trial: { xc: g[0].x + span / 2, yc: high + span / 4, r: span / 3 } });
    }
  }, [settings.trial, critical, commitSettings, model.ground]);

  const save = (): void => {
    download(
      `${slug(project.title)}.slopeforge.json`,
      serializeProject(project),
      'application/json',
    );
    notify('Saved the section as a JSON file.');
  };
  const open = async (file: File | undefined): Promise<void> => {
    if (!file) return;
    try {
      if (file.size > 2_000_000)
        throw new ProjectFormatError('This file is too large to be a SlopeForge section.');
      load(parseProjectText(await file.text()));
      setExampleId('');
      notify(`Opened ${file.name}.`);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'The file could not be opened.', 'error');
    }
  };
  const share = async (): Promise<void> => {
    const url = await shareUrl(project, window.location.href);
    window.history.replaceState(null, '', url);
    try {
      await navigator.clipboard.writeText(url);
      notify('Link copied. Anyone who opens it gets this section.');
    } catch {
      notify('The link is in the address bar; copy it from there.');
    }
  };

  const pdf = async (): Promise<void> => {
    if (!shown) {
      notify('There is no slip circle to report yet.', 'error');
      return;
    }
    try {
      let pending: Promise<Figure> | null = null;
      if (svgRef.current) {
        // Redraw with the light palette, clone the drawing, and switch back before any paint.
        flushSync(() => setExporting(true));
        try {
          pending = svgRef.current ? rasterise(svgRef.current, 2.5) : null;
        } finally {
          flushSync(() => setExporting(false));
        }
      }
      const figure = pending ? await pending.catch(() => null) : null;
      const doc = buildReport({
        project,
        result: shown,
        kind: trial?.ok ? 'trial' : 'critical',
        search,
        figure,
      });
      doc.save(reportFileName(project.title));
      notify('PDF report downloaded.');
    } catch (e) {
      notify(
        e instanceof Error
          ? `The PDF could not be made: ${e.message}`
          : 'The PDF could not be made.',
        'error',
      );
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (about || tour) return;
      const target = e.target as HTMLElement | null;
      const typing =
        target !== null &&
        (/^(SELECT|TEXTAREA)$/.test(target.tagName) ||
          (target.tagName === 'INPUT' &&
            !/^(checkbox|radio|file)$/.test((target as HTMLInputElement).type)));
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z') {
        if (typing) return;
        e.preventDefault();
        dispatch({ type: e.shiftKey ? 'redo' : 'undo' });
        return;
      }
      if (mod && e.key.toLowerCase() === 'y') {
        if (typing) return;
        e.preventDefault();
        dispatch({ type: 'redo' });
        return;
      }
      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        save();
        return;
      }
      if (typing || mod) return;
      if (e.key === 'Escape') {
        setSelection(null);
        setSelectedSlice(null);
      } else if (e.key === '?') setAbout(true);
      else if (e.key === 'm' || e.key === 'M') setShowMap((v) => !v);
      else if (e.key === 'l' || e.key === 'L') setShowSlices((v) => !v);
      else if (e.key === 't' || e.key === 'T') toggleTrial();
      else if (selection && (e.key === 'Delete' || e.key === 'Backspace')) {
        e.preventDefault();
        const next = deletePoint(model, selection.line, selection.index);
        if (next) {
          commitModel(next);
          setSelection(null);
        } else notify('That point cannot be removed: the line would be too short.');
      } else if (selection && e.key.startsWith('Arrow')) {
        const p = linePoints(model, selection.line)[selection.index];
        if (!p) return;
        e.preventDefault();
        const d = (settings.snap > 0 ? settings.snap : 0.1) * (e.shiftKey ? 5 : 1);
        const to = {
          x: p.x + (e.key === 'ArrowRight' ? d : e.key === 'ArrowLeft' ? -d : 0),
          y: p.y + (e.key === 'ArrowUp' ? d : e.key === 'ArrowDown' ? -d : 0),
        };
        commitModel(movePoint(model, selection.line, selection.index, to));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const log = (
    <LogPanel
      model={model}
      settings={settings}
      selection={selection}
      onSelect={setSelection}
      onModel={commitModel}
      onSettings={commitSettings}
    />
  );
  const governing = shown
    ? settings.method === 'bishop'
      ? shown.bishop.fos
      : shown.fellenius.fos
    : null;

  const body =
    tab === 'sensitivity' && critical ? (
      <Sensitivity
        curves={response?.sensitivity ?? null}
        busy={analysis.busy}
        method={settings.method === 'bishop' ? 'Bishop' : 'ordinary method'}
      />
    ) : !shown ? (
      <p className="hint">Nothing to show until a slip circle has been analysed.</p>
    ) : tab === 'slices' ? (
      <SliceTable model={model} result={shown} picked={selectedSlice} onPick={setSelectedSlice} />
    ) : tab === 'working' ? (
      <Working model={model} result={shown} />
    ) : tab === 'forces' ? (
      <SliceForces model={model} result={shown} picked={selectedSlice} onPick={setSelectedSlice} />
    ) : (
      <Compare
        result={shown}
        settings={settings}
        search={search}
        other={response?.other ?? null}
        busy={analysis.busy}
      />
    );

  return (
    <PaletteContext.Provider value={palette}>
      <TipProvider>
        <div className="app" data-busy={analysis.busy ? 'true' : 'false'}>
          <header className="masthead">
            <div className="brand">
              <Logo />
              <div>
                <h1>SlopeForge</h1>
                <span>Slope stability by the method of slices</span>
              </div>
            </div>
            <label className="job">
              <span>Section</span>
              <TextField
                label="Section title"
                value={project.title}
                onChange={(title) => commit({ ...project, title })}
              />
            </label>
            <div className="actions" data-tour="actions">
              <MapSelect
                className="examples"
                label="Load an example"
                placeholder="Examples"
                value={exampleId}
                options={EXAMPLES.map((e) => ({ value: e.id, label: e.name }))}
                onChange={(id) => {
                  const example = findExample(id);
                  if (!example) return;
                  setExampleId(example.id);
                  load(example.project);
                  window.history.replaceState(
                    null,
                    '',
                    window.location.pathname + window.location.search,
                  );
                }}
              />
              <div className="group">
                <Tip label="Undo" keys="Ctrl Z">
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Undo"
                    onClick={() => dispatch({ type: 'undo' })}
                    disabled={history.past.length === 0 && !history.anchor}
                  >
                    <Undo2 aria-hidden="true" strokeWidth={1.5} />
                  </button>
                </Tip>
                <Tip label="Redo" keys="Ctrl ⇧ Z">
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Redo"
                    onClick={() => dispatch({ type: 'redo' })}
                    disabled={history.future.length === 0}
                  >
                    <Redo2 aria-hidden="true" strokeWidth={1.5} />
                  </button>
                </Tip>
              </div>
              <span className="divider" aria-hidden="true" />
              <Menu.Root>
                <Menu.Trigger className="btn">
                  File
                  <ChevronDown aria-hidden="true" strokeWidth={1.5} />
                </Menu.Trigger>
                <Menu.Portal>
                  <Menu.Positioner sideOffset={6} align="start">
                    <Menu.Popup className="popup file-menu">
                      <Menu.Item className="popup-item" onClick={() => fileInput.current?.click()}>
                        <FolderOpen aria-hidden="true" strokeWidth={1.5} />
                        <span>Open a saved section</span>
                      </Menu.Item>
                      <Menu.Item className="popup-item" onClick={save}>
                        <Save aria-hidden="true" strokeWidth={1.5} />
                        <span>
                          Save as JSON <kbd>Ctrl S</kbd>
                        </span>
                      </Menu.Item>
                    </Menu.Popup>
                  </Menu.Positioner>
                </Menu.Portal>
              </Menu.Root>
              <button
                type="button"
                className="btn"
                aria-label="Share link"
                onClick={() => void share()}
              >
                <Link2 aria-hidden="true" strokeWidth={1.5} />
                <span className="label-long">Share link</span>
              </button>
              <button type="button" className="btn primary" onClick={() => void pdf()}>
                <FileDown aria-hidden="true" strokeWidth={1.5} />
                PDF report
              </button>
              <span className="divider" aria-hidden="true" />
              <div className="group">
                <Tip label={theme === 'night' ? 'Light map' : 'Night map'}>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="Night map"
                    aria-pressed={theme === 'night'}
                    onClick={() => setTheme(theme === 'night' ? 'light' : 'night')}
                  >
                    {theme === 'night' ? (
                      <Sun aria-hidden="true" strokeWidth={1.5} />
                    ) : (
                      <Moon aria-hidden="true" strokeWidth={1.5} />
                    )}
                  </button>
                </Tip>
                <Tip label="About and keys" keys="?">
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => setAbout(true)}
                    aria-label="About SlopeForge"
                  >
                    <CircleHelp aria-hidden="true" strokeWidth={1.5} />
                  </button>
                </Tip>
              </div>
              <input
                ref={fileInput}
                type="file"
                accept=".json,application/json"
                hidden
                onChange={(e) => {
                  void open(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </div>
          </header>

          <div className="desk">
            {!phone && log}

            <main className="sheet">
              <div className="sheet-bar" data-tour="tools">
                <span className="fig">Fig. 1</span>
                <span className="fig-title">
                  Cross-section with {trial ? 'trial and critical' : 'critical'} slip circle
                </span>
                <span className="spacer" />
                <label className="tick">
                  <input
                    type="checkbox"
                    checked={showMap}
                    onChange={(e) => setShowMap(e.target.checked)}
                  />
                  Centre grid and F contours
                </label>
                <label className="tick">
                  <input
                    type="checkbox"
                    checked={showSlices}
                    onChange={(e) => setShowSlices(e.target.checked)}
                  />
                  Slices
                </label>
              </div>
              <div className="drawing" data-tour="drawing">
                <Section
                  title={project.title}
                  model={model}
                  prepared={prepared}
                  settings={settings}
                  search={prepared ? search : null}
                  critical={critical}
                  trial={trial?.ok ? trial : null}
                  showMap={showMap}
                  showSlices={showSlices}
                  selectedSlice={selectedSlice}
                  onSelectSlice={setSelectedSlice}
                  selection={selection}
                  onSelect={setSelection}
                  onPreviewModel={(m) =>
                    dispatch({ type: 'preview', project: { ...project, model: m } })
                  }
                  onPreviewSettings={(patch) =>
                    dispatch({
                      type: 'preview',
                      project: { ...project, settings: { ...settings, ...patch } },
                    })
                  }
                  onSettle={() => dispatch({ type: 'settle' })}
                  onCommitModel={commitModel}
                  svgRef={svgRef}
                />
              </div>
              <p className="caption">
                Drag the square points to reshape the ground, the diamonds for layer boundaries and
                the water table. Double-click a line to add a point, double-click a point to remove
                it. Crosses are trial centres; the brown contours join centres with the same minimum
                factor of safety, and the darker the tint, the lower F.
              </p>

              <Tabs.Root
                className="details"
                data-tour="details"
                value={tab}
                onValueChange={(value) => setTab(value as DetailTab)}
              >
                <Tabs.List className="tabs">
                  {TABS.map((t) => (
                    <Tabs.Tab key={t.id} value={t.id}>
                      {t.label}
                    </Tabs.Tab>
                  ))}
                  <Tabs.Indicator className="tab-indicator" />
                </Tabs.List>
                {TABS.map((t) => (
                  <Tabs.Panel key={t.id} value={t.id} className="tab-body">
                    {tab === t.id && body}
                  </Tabs.Panel>
                ))}
              </Tabs.Root>
            </main>

            <Results
              settings={settings}
              search={search}
              critical={critical}
              trial={trial}
              problems={prepared ? [] : (response?.problems ?? [])}
              busy={analysis.busy}
              elapsed={response?.elapsed ?? null}
              onToggleTrial={toggleTrial}
            />
          </div>
          <footer className="colophon">
            SlopeForge is a learning tool. Circular slip surfaces by the ordinary (Fellenius) and
            Bishop simplified methods; not a substitute for a site-specific geotechnical assessment.
            ·{' '}
            <a href="https://github.com/WruceBayne29/slopeforge" target="_blank" rel="noreferrer">
              Source and validation
            </a>
          </footer>

          {phone && (
            <Drawer.Root open={sheet} onOpenChange={setSheet} swipeDirection="down">
              <div className="phone-bar" data-tour="log">
                <span className="phone-fos">
                  F
                  <b>
                    {governing === null || governing === undefined ? '–' : governing.toFixed(3)}
                  </b>
                </span>
                <Drawer.Trigger className="btn primary">
                  <SlidersHorizontal aria-hidden="true" strokeWidth={1.5} />
                  Strata and loads
                </Drawer.Trigger>
              </div>
              <Drawer.Portal>
                <Drawer.Backdrop className="sheet-backdrop" />
                <Drawer.Viewport className="sheet-viewport">
                  <Drawer.Popup className="sheet-popup">
                    <div className="sheet-head">
                      <Drawer.Title render={<h2 />}>Strata and loads</Drawer.Title>
                      <Drawer.Close className="icon-btn" aria-label="Close">
                        <X aria-hidden="true" strokeWidth={1.5} />
                      </Drawer.Close>
                    </div>
                    {log}
                  </Drawer.Popup>
                </Drawer.Viewport>
              </Drawer.Portal>
            </Drawer.Root>
          )}
          <About
            open={about}
            onClose={() => setAbout(false)}
            onTour={() => {
              setAbout(false);
              setTour(true);
            }}
          />
          {tour && <Tour onClose={endTour} />}
          <Toasts />
        </div>
      </TipProvider>
    </PaletteContext.Provider>
  );
}
