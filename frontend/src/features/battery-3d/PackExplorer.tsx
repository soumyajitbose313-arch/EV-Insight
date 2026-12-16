import { motion } from 'motion/react';
import { useState } from 'react';

import { Reveal } from '@/components/motion/Reveal';
import { Picture } from '@/components/ui/Picture';
import { SectionHeading } from '@/features/home/SectionHeading';
import { useOverlayTheme } from '@/hooks/useTheme';
import { DURATION, EASE } from '@/styles/motion';

// Positions are percentages of the battery-3d picture.
const parts = [
  {
    id: 'bms',
    name: 'BMS',
    title: 'Battery management system',
    text: 'Electronics that track voltage, current and temperature, and keep the cells balanced.',
    x: 36,
    y: 67,
  },
  {
    id: 'busbars',
    name: 'Busbars',
    title: 'Busbars',
    text: 'Solid metal strips that join the cells and carry the current between them.',
    x: 46.5,
    y: 75,
  },
  {
    id: 'cells',
    name: 'Cells',
    title: 'Cells',
    text: 'The parts that store the energy. A pack connects many of them to reach its full capacity.',
    x: 57,
    y: 73,
  },
  {
    id: 'cooling',
    name: 'Cooling',
    title: 'Cooling',
    text: 'Plates or channels that carry heat away, so the pack stays in a suitable temperature range.',
    x: 67.5,
    y: 69,
  },
] as const;

type PartId = (typeof parts)[number]['id'];

/**
 * General explanation of a pack. The frame below is the slot for the 3D viewer;
 * the part names and descriptions can stay as they are.
 */
export function PackExplorer() {
  const overlayTheme = useOverlayTheme();
  const [selectedId, setSelectedId] = useState<PartId>('cells');
  const selected = parts.find((part) => part.id === selectedId) ?? parts[0];

  return (
    <section aria-labelledby="pack-title" className="section shell">
      <SectionHeading
        id="pack-title"
        eyebrow="Inside a battery pack"
        title="What is under the floor."
        text="Point at or tap a marker to see what each part does."
      />

      <Reveal>
        <div {...overlayTheme} className="card edge-glow bg-bg text-text">
          <div className="relative aspect-4/3 overflow-hidden sm:aspect-2000/846">
            {/* On phones the picture is enlarged around the pack, so the markers stay apart. */}
            <div className="absolute top-1/2 left-1/2 aspect-2000/846 w-[230%] -translate-x-[52.5%] -translate-y-[62%] sm:inset-0 sm:w-full sm:translate-none">
              <Picture
                name="battery-3d"
                sizes="(min-width: 80rem) 75rem, (min-width: 40rem) 100vw, 230vw"
              />
              {parts.map((part) => {
                const active = part.id === selectedId;
                return (
                  <button
                    key={part.id}
                    type="button"
                    aria-pressed={active}
                    className="absolute flex size-11 -translate-1/2 items-center justify-center rounded-full"
                    style={{ left: `${part.x}%`, top: `${part.y}%` }}
                    onPointerEnter={(event) => {
                      if (event.pointerType === 'mouse') setSelectedId(part.id);
                    }}
                    onFocus={() => setSelectedId(part.id)}
                    onClick={() => setSelectedId(part.id)}
                  >
                    <span
                      aria-hidden="true"
                      className={`size-5 rounded-full border-2 border-text transition-transform ${active ? 'scale-125 bg-accent' : 'bg-bg'}`}
                    />
                    <span
                      className={`absolute bottom-full rounded-full px-2.5 py-0.5 text-xs font-bold whitespace-nowrap sm:text-sm ${active ? 'bg-accent text-accent-contrast' : 'bg-bg/85 text-text'}`}
                    >
                      {part.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            aria-live="polite"
            className="border-t border-border bg-surface p-6 sm:min-h-36 sm:p-8"
          >
            <motion.div
              key={selected.id}
              className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: DURATION.panel, ease: EASE }}
            >
              <h3 className="text-2xl">{selected.title}</h3>
              <p className="tag text-muted">General explanation</p>
              <p className="w-full text-lg text-muted">{selected.text}</p>
            </motion.div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
