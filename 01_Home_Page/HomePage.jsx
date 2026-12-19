import React from 'react';
import { HeroSection } from '../components/sections/HeroSection';
import { AboutSection } from '../components/sections/AboutSection';
import { PlatformSection } from '../components/sections/PlatformSection';
import { HowItWorks } from '../components/sections/HowItWorks';
import { ResearchSection } from '../components/sections/ResearchSection';

export function HomePage() {
  return (
    <main>
      <HeroSection />
      <AboutSection />
      <PlatformSection />
      <HowItWorks />
      <ResearchSection />
    </main>
  );
}
