import { useState } from 'react';

import { PackExplorer } from '@/features/battery-3d/PackExplorer';
import { AudienceTabs } from '@/features/home/AudienceTabs';
import { CallToAction } from '@/features/home/CallToAction';
import { EntryCards } from '@/features/home/EntryCards';
import { Hero } from '@/features/home/Hero';
import { HowItWorks } from '@/features/home/HowItWorks';
import { MethodTicker } from '@/features/home/MethodTicker';
import { TrustSection } from '@/features/home/TrustSection';
import { ValueCards } from '@/features/home/ValueCards';
import { VehicleBoxes } from '@/features/home/VehicleBoxes';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function HomePage() {
  useDocumentTitle('Home');
  // One button in the hero stops both the slideshow and the ticker.
  const [stopped, setStopped] = useState(false);

  return (
    <>
      <Hero stopped={stopped} onStoppedChange={setStopped} />
      <MethodTicker stopped={stopped} />
      <AudienceTabs />
      <ValueCards />
      <HowItWorks />
      <PackExplorer />
      <VehicleBoxes />
      <EntryCards />
      <TrustSection />
      <CallToAction />
    </>
  );
}
