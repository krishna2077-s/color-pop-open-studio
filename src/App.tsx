import { useState } from 'react';
import { ColoringStudio } from './components/ColoringStudio';
import { GalleryHome } from './components/GalleryHome';
import type { ColoringPageSpec } from './types/studio';

export function App() {
  const [activeSession, setActiveSession] = useState<{
    page: ColoringPageSpec;
    customLineCanvas?: HTMLCanvasElement | null;
  } | null>(null);

  if (activeSession) {
    return (
      <ColoringStudio
        page={activeSession.page}
        customLineCanvas={activeSession.customLineCanvas}
        onBack={() => setActiveSession(null)}
      />
    );
  }

  return (
    <GalleryHome
      onSelectPage={(page, customLineCanvas) =>
        setActiveSession({ page, customLineCanvas })
      }
    />
  );
}

export default App;
