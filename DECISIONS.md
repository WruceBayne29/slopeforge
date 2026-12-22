# Decisions log

Calls made autonomously while building, newest last.

1. **Separate repo and site** (`slopeforge`), toolchain copied from RCForge (TypeScript pinned to
   6.0 for typescript-eslint, ESLint + Prettier, Vitest, relative Vite base, same CI and Pages
   workflows).
2. **Visual identity: a site-investigation drawing, not a dashboard.** The main view is a
   geological cross-section sheet: white ground, black linework, strata filled with muted earth
   tones and traditional hatch patterns (stipple for sand, dashes for clay, and so on), an
   elevation axis (RL) and a chainage axis, a scale bar and a drawing title block. Soils are
   edited in a table laid out like a **borehole log** (legend strip, description, γ, c′, φ′).
   Colour is used only where a drawing would use it: blue for water, red for the slip surface.
   Lettering is condensed uppercase sans (Barlow Condensed) with monospace figures (JetBrains
   Mono). Square corners, no gradients, no pills, no shadows. Light only.
3. **Slices use exact areas.** Slice boundaries are placed at every ground, layer and water-table
   vertex and at every point where the circle crosses a layer boundary or the water table, so
   inside a slice every line is straight and the arc is integrated analytically. Weights are
   therefore exact for any slice count; only the base angle (taken at the mid-width of the base,
   as in a hand calculation) is discretised.
4. **Pore pressure from a phreatic line is γw × vertical depth below the line** at the base
   mid-point. This is the usual classroom assumption; it over-estimates u under a steeply sloping
   phreatic surface (no cos² correction). Stated in THEORY.md.
5. **Negative effective normal force on a slice base is taken as zero friction** (the slice keeps
   its cohesion) in both methods, with a note on the result, rather than letting friction go
   negative.
6. **Sliding direction comes from the sign of the gravity moment about the circle centre**, so
   slopes facing either way work without the user declaring which side is the toe.
7. **The seismic coefficient acts on soil weight only**, horizontally towards the toe, at the
   centroid height of each slice. Surcharges are not multiplied by kh.
8. **When a circle dips below the ground in more than one place, the stretch whose ends differ
   most in elevation is the slip surface.** A circle through a steep face near the toe also passes
   under the level ground in front; taking the widest stretch (the first implementation) picked
   the wrong one and missed Taylor's toe circles for steep slopes by 4 %.
9. **The ordinary method uses the textbook N′ = W cos α − u l**, not the "effective weight"
   variant, so hand calculations match. Its known weakness under high pore pressure is reported
   as a warning and explained in THEORY.md; the submerged-slope validation uses Bishop.
10. **Search = grid of centres × radius scan × golden-section on radius, then a compass search**
    from the three best local minima of the grid, re-optimising the radius at every step.
    The radius range at a centre runs from "just touching the ground" to "touching the firm base
    or the far end of the section".
11. **The search runs in a web worker** (`src/ui/analysis.worker.ts`) and only the newest request
    is kept while one is running, so dragging a point never queues work. A hand-placed trial
    circle is analysed on the main thread because one circle takes under a millisecond.
12. **Sensitivity curves re-optimise the circle locally** (`refineCircle`) from the current
    critical circle at each point instead of a full grid search: nine points per curve stay fast
    enough to compute on demand, and the curve follows the critical surface as it moves.
13. **Nine examples**, including the three ACADS benchmarks, rather than the six asked for, so the
    validated problems can be opened in the app.
14. **The forces-on-a-slice drawing is a schematic**: true base and ground angles, a fixed width
    and force arrows to scale with one another, because real slices are often ten times taller
    than wide.
15. **On phones the centre grid starts hidden** and the title block moves under the scale bar.

## Redesign: topographic survey map (branch `design/survey-map`)

Made without the owner, following `REDESIGN_BRIEF.md`. Method: the unslop skill
(heydamir/unslop, CC BY 4.0, by Damir Sokolovsky) for audit → direction → passes, Emil
Kowalski's `pick-ui-library` for libraries and `emil-design-eng`, `review-animations` and
`fix-layout-shift` for the last polish pass.

### Audit of the drawing-sheet look (before)

- Uppercase, widely tracked labels everywhere: masthead, every panel heading, every button, tab,
  table header, tag and the SVG lettering (`letter-spacing: 0.06–0.16em; text-transform:
  uppercase`). The most visible AI tell, and also the RCForge look.
- Uniform square boxes: every panel is the same full-width box with a 1 px black rule, every
  button the same black-outlined rectangle, so nothing leads.
- Black ink on white paper, thin rules, monospace figures in every number: a printed calculation
  sheet, the same family as RCForge.
- The factor of safety, the one answer, is set at the same weight as ten other figures; the
  gauge is a small ruler.
- Nine buttons in the masthead at equal weight (Undo, Redo, Open, Save, Share, PDF, ?) with no
  grouping.
- Hand-rolled toasts and dialog (no focus trap in the About note), native selects next to custom
  segmented controls.
- Spacing off the 4 px grid in places (3, 5, 7, 9, 11 px paddings).
- No dark theme; colours of the drawing hard-coded in SVG attributes.

Severity: heavy for this brief (type, colour, layout and identity all change), so the full
nine-pass process was run. Features, content and the order of sections are kept.

### Direction

- **Product.** A browser tool that finds the factor of safety of a soil slope by the method of
  slices, for engineering students and engineers checking a hand calculation.
- **Character.** Surveyed, patient, legible.
- **World.** A topographic and geological survey sheet: cool map paper, contour brown, river
  blue, vegetation green, earth ochres, slate, and the neat keylined legend boxes of a printed map.
- **Moments.** (1) The cross-section with the F-contour map drawn as a real topographic map:
  brown contours with heavier index contours, labels set along the line and a soft hypsometric
  tint under them. (2) The factor of safety as a graduated map scale bar with a pointer and a
  large rolling figure.
- **Signature.** The contour line. It appears in the logo, the F map, the plan inset beside the
  section, and the gauge zones, and nowhere decorative.

### Calls made

16. **Palette.** Light: cool grey-green map paper (`#eef1ec` page, `#f9faf7` legend boxes) with
    green-black ink; accent is survey green (`#2f6b4c`), used for the primary action, the
    selection and the gauge pointer. Water `#1f68a6`, slip surface a map red `#b3322a` (faults
    are red on geological maps). Strata: ochre sand, buff silt, brown clay, tan gravel, grey-brown
    fill, slate rock, dark peat, each still carrying its hatch. Night: a muted night-map
    (`#121816` page) with the same hues lifted and desaturated. All text pairs checked to WCAG AA.
17. **Type.** Fira Sans for the interface and Fira Sans Condensed for map lettering on the
    drawing, both with tabular figures. Fira is a humanist sans close to the lettering on survey
    maps; it is not a serif (RCForge) and not a mono. JetBrains Mono and Barlow are removed.
    Sentence case everywhere; the only italics are water labels, because maps letter hydrography
    in italic (a convention, not emphasis).
18. **Libraries** (pick-ui-library): Base UI (`@base-ui/react`) for the dialog, menu, tabs,
    tooltips, selects and the phone bottom sheet; Sonner for toasts; NumberFlow for the factor of
    safety. The brief named Vaul for bottom sheets, but pick-ui-library recommends Base UI's
    Drawer, and Base UI is already the primitive library here, so one dependency covers both and
    Vaul is not added. No shadcn, no effect libraries.
19. **Drawing colours come from a palette object, not CSS variables**, so the SVG can still be
    rasterised for the PDF. The PDF figure is always drawn with the light palette: the export
    switches the palette synchronously, clones the SVG and switches back before the next paint.
20. **North arrow.** A cross-section has no north, so the north arrow lives on a small plan inset
    beside the section: contours of the ground surface derived from the profile, assuming the
    slope is uniform along strike, with the section line A–A′ across them. The assumption is
    printed under the inset. The section ends are lettered A and A′ on the drawing.
21. **F-map relief shading** is a 1-pixel-per-centre image scaled with bilinear smoothing, so the
    tint is smooth and costs one element instead of hundreds of rectangles.
22. **Theme** follows `prefers-color-scheme` on the first visit, can be switched in the masthead,
    and is remembered. An inline script sets it before the first paint, so there is no flash.
23. **The phone layout puts the legend in a bottom sheet** (Base UI Drawer, swipe down to close)
    opened from a sticky bar that also shows F, so the drawing and the answer come first.
24. **File actions are grouped in a File menu** (open, save as JSON); Share link and PDF report
    stay as buttons, the PDF as the one primary action. Undo, redo, the theme and About are icon
    buttons with tooltips that show their keys.
25. **γsat moved under γ** in the strata key, so the hatch select has room and the two unit
    weights read as a pair.
26. **The PDF keeps jsPDF's built-in Helvetica** rather than embedding Fira Sans (about 150 kB
    more per weight). It takes the map palette instead: sentence-case headings in survey green
    over a contour-brown rule, a keylined title cartouche on map paper, no Courier. The drawing in
    it is rasterised from an SVG image, where web fonts do not load, so its lettering falls back
    to the system sans.
27. **Motion** (review-animations): one ease-out curve `cubic-bezier(0.23, 1, 0.32, 1)`; 150 ms for
    hover and popups scaling from their trigger, 125 ms tooltips that open instantly after the
    first, 200 ms dialog, 400 ms bottom sheet on the iOS drawer curve, 280 ms NumberFlow and 240 ms
    gauge pointer, both interruptible. Press feedback is `scale(0.97)`. Hovers are gated to fine
    pointers. The tour frame used to animate left/top/width/height; that transition was removed.
    Under `prefers-reduced-motion` movement is dropped and only colour and opacity change, and
    NumberFlow switches to plain swaps. Layout shift (fix-layout-shift): fallback font faces with
    Fira's metrics, fixed-width tabular figures, fixed drawing height, select triggers of fixed
    width.
28. **Icons are lucide**, one size (16 px) and one stroke (1.5), in the text colour.
