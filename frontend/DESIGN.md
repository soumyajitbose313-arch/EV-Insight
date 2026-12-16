# EV Insight design system

Direction, set by the owner: a finished product site with full-screen photography, large tight
headlines and restrained motion. Near-black carbon by default, with dark and light themes and a choice
of accent colours. Every hover and focus state uses the current accent.

Values live in [`src/styles/tokens.css`](src/styles/tokens.css). Components use token names, never
hex values. `/design` (development only) shows the UI parts in every theme and accent.

## Theme settings

| Setting | Values                                              | First visit |
| ------- | --------------------------------------------------- | ----------- |
| Mode    | `system`, `light`, `dark`, `carbon`                 | `carbon`    |
| Accent  | `blue`, `cyan`, `violet`, `yellow`, `red`, `orange` | `blue`      |

- There is no green accent, so that green keeps one meaning elsewhere in the app.
- `<html>` carries `data-theme="light|dark|carbon"` and `data-accent="<name>"`. `system` resolves to light or
  dark, never carbon, and follows the operating system live.
- Only `{ mode, accent }` is stored, as JSON under `ev-insight.theme` in `localStorage`.
- A small script in `index.html` sets the attributes before the first paint. It repeats the key,
  names and defaults from `src/lib/theme.ts`; a test fails if they drift apart.
- Code reads and changes the theme through `useTheme()`.
- The attributes work on any element. Content over photographs uses `useOverlayTheme()`, which keeps
  it dark when the site is light.
- The switcher is a popover behind the "Theme" button from 1024 px. Below that it sits in the menu
  drawer. Escape, a press outside or moving focus away closes it.
- Sign in and sign up show light or dark only. A saved `carbon` shows as dark and `system` as the
  system's choice; the switch there offers Light and Dark, with the six accents. The script in
  `index.html` applies the same rule from the address, so there is no flash.
- `<meta name="theme-color">` follows the page background (`THEME_COLORS` in `src/lib/theme.ts`,
  checked against `--bg` by a test).

## Colour tokens

| CSS variable       | Tailwind name    | Carbon    | Dark      | Light     | Use                                  |
| ------------------ | ---------------- | --------- | --------- | --------- | ------------------------------------ |
| `--bg`             | `bg`             | `#050608` | `#070B14` | `#F4F7FC` | Page background                      |
| `--surface`        | `surface`        | `#0C0E12` | `#0E1626` | `#FFFFFF` | Header, cards, fields                |
| `--surface-raised` | `surface-raised` | `#14171D` | `#141F36` | `#FFFFFF` | Popovers, warnings, disabled buttons |
| `--border`         | `border`         | `#262B34` | `#1F2D4A` | `#D7E0EE` | Dividers and card edges              |
| `--text`           | `text`           | `#F1F3F7` | `#E8EEF9` | `#0B1426` | Main text                            |
| `--text-muted`     | `muted`          | `#A0A8B6` | `#93A3BF` | `#52617A` | Secondary text, field edges          |

Carbon uses the same accents as dark.

| Accent | `--accent` dark / light | `--accent-strong` dark / light | `--accent-soft` dark / light |
| ------ | ----------------------- | ------------------------------ | ---------------------------- |
| blue   | `#3B82F6` / `#1D4ED8`   | `#60A5FA` / `#1E40AF`          | `#14264A` / `#DBEAFE`        |
| cyan   | `#22D3EE` / `#0E7490`   | `#67E8F9` / `#155E75`          | `#0C2E3D` / `#CFFAFE`        |
| violet | `#A78BFA` / `#6D28D9`   | `#C4B5FD` / `#5B21B6`          | `#231F45` / `#EDE9FE`        |
| yellow | `#FACC15` / `#A16207`   | `#FDE047` / `#854D0E`          | `#2E2A17` / `#FEF9C3`        |
| red    | `#F87171` / `#B91C1C`   | `#FCA5A5` / `#991B1B`          | `#321A24` / `#FEE2E2`        |
| orange | `#FB923C` / `#C2410C`   | `#FDBA74` / `#9A3412`          | `#31201A` / `#FFEDD5`        |

`--accent-contrast` is `#070B14` on every dark accent and `#FFFFFF` on every light one.

- `accent`: fills (solid button, selected tab, call-to-action band) and hover borders.
- `accent-contrast`: text and icons on an accent fill.
- `accent-strong`: links, eyebrows, icons and focus outlines.
- `accent-soft`: tinted background behind normal text.

Opacity works on every name, for example `bg-accent/20`.

Everything takes the current accent: buttons, links, field and card borders on hover, focus rings,
tabs, icons, text selection, scrollbars and checkboxes.

## SOH colour band

Separate from the accents, so changing the accent never changes its meaning. Set on an element with
`data-health="good|moderate|low|check|neutral"`, which provides `--tone` and `--tone-soft`
(Tailwind `text-tone`, `bg-tone-soft`, `border-tone`). `neutral` is the accent, used when
`VITE_ENABLE_HEALTH_TONE` is off.

| Token               | Carbon and dark | Light      | Label                       |
| ------------------- | --------------- | ---------- | --------------------------- |
| `--health-good`     | `#4ADE80`       | `#166534`  | Good remaining capacity     |
| `--health-moderate` | `#FACC15`       | `#854D0E`  | Moderate remaining capacity |
| `--health-low`      | `#F87171`       | `#B91C1C`  | Low remaining capacity      |
| `--health-check`    | `#94A3B8`       | `#475569`  | Check the measurement       |
| `--health-*-soft`   | dark tints      | pale tints | Chip backgrounds            |

Thresholds are in `src/lib/healthBand.ts` (70 and 30). The band always shows the number, an icon
and the label together, and fades in over 400 ms (`.tone-in`).

## Glass

`GlassCard` (`.glass`): nearly clear at rest (`--glass-rest`, 38% of `--surface`) with a faint
border. On hover or focus-within it rises to `--glass-active` (78%), mixes in `--glass-tint` (6%)
of the accent and takes an accent border, over 200 ms. A radial spotlight (`--glass-spotlight`, 8%)
follows a mouse pointer; touch never turns it on.

`.glass-strong` is the sign-in card over a picture: the picture is shaded with `--bg` at
`--auth-scrim` (70%), the card backing is `--auth-glass` (88%, 92% on hover) and its spotlight
`--auth-spotlight` (6%). Each variant mixes its own accent tint into the card (2, 4 and 6%), which
replaces the hover tint. The top bar there is `--bg` at `--auth-bar` (85%).

## Results area

`.results-zone` is a little brighter than the rest of the site: `--results-bg` behind, the carbon
texture at `--results-texture` (0.35, carbon only), and opaque `.result-panel` cards in `--panel`
(about 9% lighter than `--surface` in the dark themes). `.result-panel-main` adds a stronger accent
ring and a glow in the band colour behind the panel. Text never sits on the texture inside a panel.

## Carbon texture and edge glow

`--texture` (the `bg-carbon` picture) and `--edge-glow` (55% of the accent) are set only in carbon, so
`.texture` and `.edge-glow` do nothing in the other themes.

Use the texture behind the header, hero overlay, ticker and page title bands. Never put it
behind forms, tables or long text.

## Contrast rules

Checked for every theme and accent by `src/lib/contrast.test.ts`, which reads `tokens.css`.

| Pair                                                       | Minimum |
| ---------------------------------------------------------- | ------- |
| `text` on `bg`, `surface`, `surface-raised`, `accent-soft` | 4.5 : 1 |
| `text-muted` on `bg`, `surface`, `surface-raised`          | 4.5 : 1 |
| `accent-contrast` on `accent` and `accent-strong`          | 4.5 : 1 |
| `accent-strong` on `bg`, `surface`, `surface-raised`       | 4.5 : 1 |
| `accent` on `bg`                                           | 3 : 1   |

The test also checks, for every theme and accent:

- the four health colours on `--bg`, `--surface`, `--panel`, `--panel-raised` and their soft
  background (4.5 : 1);
- text, muted text and accent text on the results panels and `--results-bg` (4.5 : 1), and on the
  carbon texture's brightest pixel at `--results-texture`, read from the image file;
- glass at rest, tinted, and under the spotlight (4.5 : 1);
- on sign in and sign up (light and dark): the card, the headline on the shade and the top bar
  over both a white and a black picture pixel (4.5 : 1).

Text over the Home photographs and the blurred header must still be measured in a browser whenever
a hero picture, `.hero-shade` or the header background changes.

`--border` is decorative and below 3 : 1. Where an edge is needed to find a control, such as a field,
use `--text-muted`.

## Meaning is never colour alone

Errors and warnings carry a symbol and a word ("Error:", "Warning:"). The current page is bold and
underlined. A selected accent has a ring and a check mark.

Red, orange and yellow are accent choices, so they must not be the only sign of a problem. Status
colours for the SOH band are not defined yet.

## Typography

Self-hosted through Fontsource and bundled with the site, so no font request leaves it.

| Family         | Token          | Weights       | Use                    |
| -------------- | -------------- | ------------- | ---------------------- |
| Sora           | `font-display` | 600 to 800    | Headlines, wordmark    |
| Manrope        | `font-sans`    | 400, 500, 700 | Body text and controls |
| JetBrains Mono | `font-mono`    | 700           | Numbers and formulas   |

| Class                    | Size                            | Use                              |
| ------------------------ | ------------------------------- | -------------------------------- |
| `text-hero`              | 38.4 to 96 px, fluid            | Home headline only               |
| `text-title`             | 32 to 56 px, fluid              | Section and page titles          |
| `text-2xl` to `text-4xl` | 24 to 36 px                     | Headings inside cards and panels |
| `text-lg`                | 18 px                           | Lead text                        |
| `text-base`              | 16 px                           | Body text and controls           |
| `text-sm`, `text-xs`     | 14, 12 px                       | Helper text, captions, tags      |
| `.eyebrow`               | 12 px capitals, 0.2 em tracking | Label above a title              |

Headings have -0.025 em letter-spacing; the Home headline has -0.04 em.

## Spacing and shape

Base unit 4 px (Tailwind's scale).

- `.shell`: page width, at most 1440 px, centred, with 16 to 40 px at the sides (more where a
  phone's safe area needs it). Backgrounds and the hero stay full-bleed.
- `.hero-height`: the hero fills the smallest viewport height (`svh`), so phone browser bars never
  cut it off; drawers use `dvh`.
- `.section`: 64 to 128 px above and below a Home section.
- Corners: full for buttons, tabs and tags; 20 px for cards; 8 px for fields.
- Every control is at least 44 px: buttons, tabs, links in the header, the hero picture dots, and the
  accent swatches (a 32 px swatch inside a 44 px target).

## Motion

Constants are in [`src/styles/motion.ts`](src/styles/motion.ts). One easing everywhere:
`cubic-bezier(0.22, 1, 0.36, 1)`.

| Constant                           | Value         | Use                                    |
| ---------------------------------- | ------------- | -------------------------------------- |
| `DURATION.hover`                   | 250 ms        | Button fill, card edge, link underline |
| `DURATION.panel`                   | 300 ms        | Tab panel, sliding highlights          |
| `DURATION.page`                    | 500 ms        | Page fade and rise, accent bar         |
| `DURATION.wipe`                    | 600 ms        | Picture wipe                           |
| `DURATION.reveal`                  | 700 ms        | Reveal on scroll                       |
| `STAGGER.lines`, `STAGGER.cards`   | 80, 100 ms    | Headline lines, card groups            |
| `DISTANCE.reveal`, `DISTANCE.page` | 24, 12 px     | Rise on enter                          |
| `DISTANCE.magnet`, `DISTANCE.lift` | 6 px          | Button lean, card lift                 |
| `DISTANCE.heroPointer`             | 12 px         | Hero picture shift                     |
| `CARD_TILT_DEGREES`                | 6             | Vehicle card tilt                      |
| `--duration-theme`                 | 200 ms        | Colour fade on a theme change          |
| `STAGGER.panels`                   | 80 ms         | Dashboard and result panels in turn    |
| `HERO_INTRO_TIMING`                | see file      | Home hero opening animation (below)    |
| `DASHBOARD_ROUTE`                  | 300 ms, 16 px | Dashboard content on a route change    |
| Glass, drawers                     | 200, 250 ms   | Glass tint; drawer slide               |
| `.tone-in`, `.gauge-arc`           | 400, 1200 ms  | Band colour fade; SOH gauge drawing    |

Home headline: the eyebrow fades in; "Know your" and "EV battery" rise out of hidden strips (125 ms
apart, 950 ms); then "before you buy." appears letter by letter (40 ms apart), the accent gradient
fades in over the letters and drifts in a 12 s loop, an underline draws once (1100 ms) and an accent
glow pulses once, then follows a mouse pointer. While the page scrolls the headline rises 40 px and
fades by 60%. Screen readers get the sentence once, as plain text.

- Move with `transform` and `opacity` only. Three exceptions are small or brief: the `clip-path`
  picture wipe, the outline drawing of icons and the formula, and the field focus ring.
- Pointer effects (lean, tilt, glow, spotlight, hero shift, headline glow) respond to a mouse only.
- The page transition is decoration. Never tie it to loading or show a percentage.
- Content that moves on its own needs the pause button in the hero, which stops the slides and the
  ticker together.
- With `prefers-reduced-motion`, nothing moves: reveals, slides, tabs and button fills only fade, the
  ticker is a still list and "How it works" is not pinned. The headline shows its final state with a
  fade (still gradient, no pulse), drawers fade, numbers do not count, the gauge is drawn at once.

## Components

| Class or component              | Use                                                                        |
| ------------------------------- | -------------------------------------------------------------------------- |
| `Button`, `ButtonLink`          | `solid` (main action), `outline`, `invert` (on an accent band)             |
| `Card`                          | Surface with accent edge and pointer glow; `lift` and `tilt` are optional  |
| `.card-fill`                    | Card that fills with the accent on hover                                   |
| `.link`                         | Text link whose underline grows from the left                              |
| `.tag`                          | Small outlined label, such as "Experimental"                               |
| `Reveal`, `Parallax`, `CountUp` | Scroll effects that already respect reduced motion                         |
| `Picture`                       | Optimised picture with alt text; lazy unless `priority` is set             |
| `PageHeader`                    | Title band used by every page except Home                                  |
| `GlassCard`                     | Glass surface with pointer spotlight; `strong` over pictures               |
| `Drawer`, `MenuButton`          | Full-height modal drawer under 1024 px (focus stays inside, Escape closes) |
| `FloatingField`                 | Text field with a floating label and error and hint text                   |
| `HealthChip`, `BandIcon`        | SOH band: icon and label, never colour alone                               |
| `ResultNumber`                  | A returned figure that counts up once and ends on the exact value          |
| `EstimateNotice`                | The fixed line under every result                                          |
| `StaggerGroup`, `StaggerItem`   | Panels that appear one after another                                       |

## Signed in and signed out

The public header and its drawer show "Sign in" and "Sign up" when signed out, and "Dashboard" and
"Logout" when a preview session is active. No service status (API or model) is shown anywhere.

## Help and intro content

Explanatory content (the Guide, the panels above the assessment forms) is a `GlassCard` capped at
`max-w-3xl`, wrapped in `Reveal`. Terms are a `dl` divided by hairlines, units are a `.tag` in
`font-mono`, and the one thing not to miss in a card (a formula, a warning) sits in a box with
`border-accent bg-accent-soft`.

## End of the page

There is no footer. Pages with the public header end at a thin `edge-glow` line (accent in carbon,
the border colour in dark and light), with 24 px plus the bottom safe area below it.

## Small screens

Below 1024 px (`lg`) the site navigation, sign in, sign up and the theme move into a drawer from the
right, and the dashboard sidebar into a drawer from the left; neither menu button shows from 1024 px.
Tables and charts scroll sideways inside their own focusable box. Forms are one column on phones. "How it works" is pinned only from
1024 px wide and 688 px high; otherwise it is a plain sequence.
