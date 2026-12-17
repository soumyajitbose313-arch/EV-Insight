# Credits

## Pictures

Originals are in `assets-originals/`, outside the build. The site uses the copies in
`public/images/optimized/`, made by `node scripts/optimize-images.mjs`. Each has a 960 px wide copy
ending in `-small.jpg`.

Source, author and licence are blank because they have not been supplied; the files carry no author
or copyright information. "AI-generated" was judged by eye. Only `hero-2` has a visible generator
mark, so confirm each one.

| Original file                 | Used as            | What it shows                                                            | Where                                                           | Source | Author | Licence | Needs checking                                                            |
| ----------------------------- | ------------------ | ------------------------------------------------------------------------ | --------------------------------------------------------------- | ------ | ------ | ------- | ------------------------------------------------------------------------- |
| `battery-1.jpg`               | `battery-1`        | Top-down view of an EV chassis with an open battery pack and motors      | Home: Buyer; sign in and sign up: Buyer; social preview         |        |        |         | AI-generated                                                              |
| `battery-3d.jpg`              | `battery-3d`       | See-through side view of a car with its battery pack highlighted in blue | Home: Seller, battery pack section; sign in and sign up: Seller |        |        |         | AI-generated                                                              |
| `bg-carbon.jpg`               | `bg-carbon`        | Dark carbon-fibre texture                                                | Carbon theme; results area                                      |        |        |         | needs checking                                                            |
| `hero-1.jpg`                  | `hero-1`           | Four people in a grey-blue car on a coast road                           | Home: hero                                                      |        |        |         | AI-generated                                                              |
| `hero-2.jpg`                  | `hero-2`           | Family of four inside a moving car                                       | Home: hero                                                      |        |        |         | AI-generated                                                              |
| `hero-3.jpg`                  | `hero-3`           | Green "EV" charging-point sign with palms behind                         | Home: hero                                                      |        |        |         | needs checking                                                            |
| `model- kia.jpeg`             | `model-kia`        | Kia EV9 parked by the sea (Kia logo)                                     | Home: vehicle boxes                                             |        |        |         | needs checking: looks like a press photo                                  |
| `model 2 - tata punch ev.jpg` | `model-tata-punch` | Tata Punch.ev, front three-quarter view, city behind (Tata logo)         | Home: vehicle boxes                                             |        |        |         | needs checking: may be promotional art or AI-generated                    |
| `model - hyundai.jpg`         | `model-hyundai`    | Hyundai hatchback at night, appears to be an i20                         | Home: vehicle boxes                                             |        |        |         | needs checking: not an electric car; used for now by the owner's decision |
| `model- suzuki.jpg`           | `model-4-suzuki`   | Suzuki electric SUV on a highway, with driver (Suzuki logo)              | Home: vehicle boxes                                             |        |        |         | AI-generated                                                              |

Maker logos are visible on the cars themselves. The site adds no logos and says it is not connected to
the makers.

### Not used

| File name               | What it shows                                | Source | Author | Licence | Needs checking                      |
| ----------------------- | -------------------------------------------- | ------ | ------ | ------- | ----------------------------------- |
| `unsuitable/hero-4.jpg` | Instrument cluster of a petrol or diesel car |        |        |         | needs checking: not an electric car |
| `extra-1`               | Never supplied; there is no file             |        |        |         | not used                            |

## Fonts

Installed from Fontsource and served with the site. Licence as stated in each package.

| Font           | Package                               | Licence |
| -------------- | ------------------------------------- | ------- |
| Sora           | `@fontsource-variable/sora`           | OFL-1.1 |
| Manrope        | `@fontsource-variable/manrope`        | OFL-1.1 |
| JetBrains Mono | `@fontsource-variable/jetbrains-mono` | OFL-1.1 |

## Logo

The battery icon in `src/components/brand/LogoMark.tsx` and `public/favicon.svg`: AI-generated
(Gemini), recreated as SVG. The picture itself is not used by the site.

## Icons and drawings

The icons, the formula, the battery line drawing, the SOH gauge
and the chart marks are original SVGs made for this project.
