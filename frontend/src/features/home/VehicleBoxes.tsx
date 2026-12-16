import { Reveal } from '@/components/motion/Reveal';
import { Card } from '@/components/ui/Card';
import { Picture } from '@/components/ui/Picture';
import { SectionHeading } from '@/features/home/SectionHeading';
import { STAGGER } from '@/styles/motion';

// Decoration only: no links, no lookup and nothing passed to a form.
const vehicles = [
  { brand: 'Kia', picture: 'model-kia' },
  { brand: 'Tata', picture: 'model-tata-punch' },
  { brand: 'Hyundai', picture: 'model-hyundai' },
  { brand: 'Suzuki', picture: 'model-4' },
] as const;

export function VehicleBoxes() {
  return (
    <section aria-labelledby="vehicles-title" className="section shell">
      <SectionHeading
        id="vehicles-title"
        eyebrow="Illustration only, not a vehicle lookup"
        title="The method works from the measurement, not the badge."
        text="These pictures are examples. EV Insight holds no data about these vehicles and is not connected to their makers."
      />
      <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {vehicles.map((vehicle, index) => (
          <li key={vehicle.brand}>
            <Reveal delay={index * STAGGER.cards}>
              <Card tilt>
                <div className="aspect-4/3 overflow-hidden">
                  <Picture
                    name={vehicle.picture}
                    sizes="(min-width: 80rem) 19rem, (min-width: 40rem) 50vw, 100vw"
                    className="card-zoom"
                  />
                </div>
                <p className="p-5 font-display text-xl font-semibold">{vehicle.brand}</p>
              </Card>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
