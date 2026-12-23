import { createContext, useContext } from 'react';
import type { Pattern } from '../engine';

/**
 * Colours of the survey-map drawing. The drawing writes them as SVG attributes (not CSS
 * variables) so that it can be rasterised for the PDF report, which always uses `LIGHT`.
 * The page chrome uses the matching CSS variables in styles.css.
 */
export interface MapPalette {
  name: 'light' | 'night';
  /** Map paper inside the frame. */
  paper: string;
  /** Page behind the frame. */
  page: string;
  ink: string;
  soft: string;
  muted: string;
  /** Grid and hairlines. */
  grid: string;
  rule: string;
  accent: string;
  water: string;
  waterFill: string;
  slip: string;
  /** Contour lines of the F map and the plan inset. */
  contour: string;
  contourIndex: string;
  /** Vegetation band along the ground surface. */
  turf: string;
  /** Hypsometric tint of the F map, from the lowest F to the highest. */
  tintLow: [number, number, number];
  tintHigh: [number, number, number];
  /** Hatch marks over the strata. */
  mark: string;
  tones: Record<Pattern, string>;
  /** Fill behind small labels so they read over hatching. */
  halo: string;
}

export const LIGHT: MapPalette = {
  name: 'light',
  paper: '#f9faf7',
  page: '#eef1ec',
  ink: '#17221d',
  soft: '#45524b',
  muted: '#5c6861',
  grid: '#e2e7e0',
  rule: '#b9c2bb',
  accent: '#2f6b4c',
  water: '#1f68a6',
  waterFill: '#c9def0',
  slip: '#b3322a',
  contour: '#9a6a3a',
  contourIndex: '#7a4c22',
  turf: '#5f9447',
  tintLow: [214, 176, 128],
  tintHigh: [214, 232, 205],
  mark: '#4d4136',
  tones: {
    sand: '#ecdca8',
    silt: '#ddd3b2',
    clay: '#d2b592',
    gravel: '#dfc8a0',
    fill: '#cfc6b9',
    rock: '#b7c2c9',
    peat: '#ab9473',
  },
  halo: '#f9faf7',
};

export const NIGHT: MapPalette = {
  name: 'night',
  paper: '#18201d',
  page: '#121816',
  ink: '#e3e9e4',
  soft: '#b4beb8',
  muted: '#939f98',
  grid: '#243029',
  rule: '#3d4a43',
  accent: '#7cc39a',
  water: '#6eb0e6',
  waterFill: '#1e3a52',
  slip: '#ee7a6b',
  contour: '#c29262',
  contourIndex: '#dcae7c',
  turf: '#7fb76a',
  tintLow: [112, 78, 46],
  tintHigh: [30, 52, 40],
  mark: '#d8ccb6',
  tones: {
    sand: '#6a5e3c',
    silt: '#5e5845',
    clay: '#654e3b',
    gravel: '#685b42',
    fill: '#57514a',
    rock: '#47545c',
    peat: '#4c3e2f',
  },
  halo: '#18201d',
};

export const PaletteContext = createContext<MapPalette>(LIGHT);

export const usePalette = (): MapPalette => useContext(PaletteContext);

export type Theme = 'light' | 'night';

export const THEME_KEY = 'slopeforge-theme';

/** The theme stored by the inline script in index.html, or the system preference. */
export function initialTheme(): Theme {
  const set = document.documentElement.dataset.theme;
  if (set === 'night' || set === 'light') return set;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'night' : 'light';
}
