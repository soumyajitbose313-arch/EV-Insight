/** Every picture on the site. Rights are tracked in docs/credits.md. */
export const PICTURES = {
  'hero-1': {
    file: 'hero-1',
    width: 2000,
    height: 1161,
    alt: 'Four people smiling in a grey-blue electric car on a winding coast road.',
  },
  'hero-2': {
    file: 'hero-2',
    width: 2000,
    height: 1500,
    alt: 'A family of four laughing together inside a moving car.',
  },
  'hero-3': {
    file: 'hero-3',
    width: 2000,
    height: 2667,
    alt: 'A green and white EV charging sign in front of palm leaves.',
  },
  'battery-1': {
    file: 'battery-1',
    width: 2000,
    height: 1128,
    alt: 'An open electric car battery pack seen from above, with rows of cells and orange cables.',
  },
  'battery-3d': {
    file: 'battery-3d',
    width: 2000,
    height: 846,
    alt: 'A see-through car from the side, with the battery pack in its floor glowing blue.',
  },
  'bg-carbon': {
    file: 'bg-carbon',
    width: 2000,
    height: 1098,
    alt: 'Dark carbon-fibre texture.',
  },
  'model-kia': {
    file: 'model-kia',
    width: 1000,
    height: 600,
    alt: 'A blue Kia SUV parked on a terrace by the sea.',
  },
  'model-tata-punch': {
    file: 'model-tata-punch',
    width: 1672,
    height: 940,
    alt: 'A copper-coloured Tata SUV on a road with a city skyline behind it.',
  },
  'model-hyundai': {
    file: 'model-hyundai',
    width: 2000,
    height: 1125,
    alt: 'A dark blue Hyundai hatchback at night with its headlights on.',
  },
  'model-4': {
    file: 'model-4-suzuki',
    width: 2000,
    height: 1397,
    alt: 'A dark blue Suzuki SUV driving on a highway.',
  },
} as const;

export type PictureName = keyof typeof PICTURES;
