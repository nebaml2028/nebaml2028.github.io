import { useRef, useState } from 'react';
import { DiscoBallPile } from './components/DiscoBallPile';
import { HaleyMansionCanvas } from './components/HaleyMansionCanvas';
import { Navbar } from './components/Navbar';
import { ScrollPrompt } from './components/ScrollPrompt';
import { WildflowerDrift } from './components/WildflowerDrift';
import { useScrollProgress } from './hooks/useScrollProgress';

export function App() {
  const scrollTrackRef = useRef<HTMLDivElement | null>(null);
  const phases = useScrollProgress(scrollTrackRef);
  const [activeTab, setActiveTab] = useState<string | null>(null);

  const scrollToSceneEnd = () => {
    const track = scrollTrackRef.current;
    if (!track) return;
    const maxScroll = Math.max(0, track.offsetHeight - window.innerHeight);
    window.scrollTo({ top: maxScroll, behavior: 'smooth' });
  };

  const scrollToOpening = () => {
    setActiveTab(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div ref={scrollTrackRef} className="scroll-track">
      <div className="stage-viewport">
        {/* Soft Spring pastel bloom — stays invisible at load so screen starts pure off-white */}
        <div
          className="ambient-bloom"
          aria-hidden="true"
          style={{ opacity: phases.ambientBloomOpacity }}
        />

        {/* Static 2D piled silvery disco balls yanked upward by strings on scroll */}
        <DiscoBallPile discoAscent={phases.discoAscent} />

        {/* Subtle botanical New England wildflowers drifting up behind disco balls */}
        <WildflowerDrift progress={phases.wildflowerProgress} />

        {/* Opening upward arrow + "scroll" text sitting directly on the background */}
        <ScrollPrompt opacity={phases.promptOpacity} onClickScroll={scrollToSceneEnd} />

        {/* 3D isometric Haley Mansion & grounds fading and scaling onto the canvas */}
        <HaleyMansionCanvas
          revealProgress={phases.mansionReveal}
          activeTab={activeTab}
          onDismissTab={() => setActiveTab(null)}
        />

        {/* Borderless "Nora & Adam" header fading in once centerpiece settles */}
        <Navbar
          revealProgress={phases.navbarReveal}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          onBrandClick={scrollToOpening}
        />
      </div>
    </div>
  );
}

export default App;
