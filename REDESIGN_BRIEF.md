# Redesign brief: SlopeForge as a topographic survey map

Redesign SlopeForge (live at https://wrucebayne29.github.io/slopeforge/) so it stops looking AI-generated and no longer resembles the owner's RCForge app. Its new identity: **a topographic / geological survey map**. Keep every feature working. The owner is away: make decisions yourself and log them in DECISIONS.md. Don't ask questions.

Start from `main` on a new branch `design/survey-map`. Commit and push small steps often.

## Why

Today SlopeForge looks too much like RCForge (https://wrucebayne29.github.io/rcforge/). Both are black ink on white paper, with thin ruled lines, monospace numbers, square boxes and a "printed drawing sheet" feel. RCForge keeps that warm calculation-sheet look, so SlopeForge must move clearly away from it. It must also differ from FrameForge (https://wrucebayne29.github.io/frameforge/), which is being redesigned as dark graphite CAD software with a safety-orange accent.

## Design skills to follow

If the `unslop` and `emil` plugins aren't loaded in this session, fetch their instructions from GitHub and follow them as if they were loaded:
- **Unslop:** `heydamir/unslop`, file `skills/unslop/SKILL.md` and everything under `skills/unslop/references/`.
  - Use its audit → direction → passes method: spacing, colour, icons, copy, type, layout, details, visuals, motion.
  - The direction below is already approved, so don't stop for approval.
  - No paid image services; skip the story video.
- **Emil Kowalski's skills:** `emilkowalski/skills`, folders `skills/pick-ui-library`, `skills/emil-design-eng`, `skills/review-animations` and `skills/fix-layout-shift`.
  - Use pick-ui-library to choose the libraries, and the other three for a final polish pass.

## Direction: topographic / geological survey map

- **Colour.**
  - Map greens for ground and vegetation.
  - River and sea blues for water. The water table and pore pressure should read as water.
  - Earth browns and ochres for soil strata, slate for rock.
  - A cool map-paper base, not warm cream. A muted night-map dark theme as an option.
- **Texture.** Contour-line textures and subtle relief shading where they help. Strata keep geological hatch patterns, recoloured to the map palette.
- **Type.** A cartographic typeface: a clean, slightly condensed or humanist sans in the style of map labels, with tabular figures. No serif headings (those belong to RCForge), and not monospace everywhere.
- **Panels.** Styled like map legend and inset boxes with neat keylines. Keep or improve the north arrow, scale bar and section label.
- **Factor of safety.** Make it the one standout element, for example a clear map-style gauge. Consider NumberFlow so it rolls to its new value while the user drags, respecting reduced motion.
- **Remove AI tells:** uppercase tracked labels on every heading, uniform boxes everywhere, generic spacing.

## Libraries

Avoid default shadcn and flashy effect libraries (Magic UI, Aceternity). Unless pick-ui-library argues otherwise, use:
- **Sonner** for toasts;
- **Vaul** for bottom sheets at phone width;
- **Radix (or Base UI) primitives, unstyled and themed by us** for dialogs, menus, tabs, tooltips and selects;
- **NumberFlow** for the factor of safety, if it earns its place.

## Rules

- **No feature may be lost:**
  - the editor: dragging points, layers, the water table;
  - Fellenius and Bishop;
  - the critical-circle search and its F contour map;
  - the slice table, worked steps and sensitivity;
  - examples, PDF, JSON, share links and the tour.
- **Accessibility:**
  - WCAG AA contrast in both themes;
  - colour-blind-safe strata: hatching plus colour, never colour alone;
  - visible focus and keyboard operation;
  - reduced motion respected.
- **Checks:**
  - All checks in `package.json` must pass, and the validation suite stays unchanged. Never weaken a test.
  - Check exit codes properly.
  - Update the Playwright e2e script for the new markup and make sure it passes against a production preview build.
- **Screenshots and docs:**
  - Take before-and-after screenshots at desktop and phone width, look at them yourself, and fix what looks off.
  - Regenerate the README screenshots and GIF, and restyle the PDF report to match.
  - Update README, DECISIONS and PROGRESS.

## Done means

A PR from `design/survey-map` into `main`, **not merged**, with:
- before-and-after screenshots;
- the libraries added and why;
- final test and e2e numbers;
- anything you were unsure about.
