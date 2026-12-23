import { ReactLenis } from 'lenis/react';
import 'lenis/dist/lenis.css';
import { Boot } from './components/Boot';
import { HudNav } from './components/HudNav';
import { OpenSource } from './components/OpenSource';
import { Stage } from './components/Stage';
import { Broadcast } from './sections/Broadcast';
import { Contact } from './sections/Contact';
import { Hero } from './sections/Hero';
import { Projects } from './sections/Projects';
import { Record } from './sections/Record';
import { Signal } from './sections/Signal';
import { Work } from './sections/Work';
import { profile } from './data/site';

function App() {
  return (
    <ReactLenis root options={{ autoRaf: true, anchors: true, lerp: 0.11, respectReducedMotion: true }}>
      <Boot />
      <Stage />
      <HudNav />
      <main id="main">
        <Hero />
        <Signal />
        <Work />
        <Projects />
        <OpenSource />
        <Broadcast />
        <Record />
        <Contact />
      </main>
      <footer className="foot">
        <p>
          {profile.name} · {profile.location}
        </p>
        <a href="#top">Back to top</a>
      </footer>
    </ReactLenis>
  );
}

export default App;
