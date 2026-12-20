import { create } from 'zustand';

export type HomeBackground = 'stars' | 'psych';

const HOME_BACKGROUND_KEY = 'homeBackground';

const readHomeBackground = (): HomeBackground => {
  try {
    const stored = localStorage.getItem(HOME_BACKGROUND_KEY);
    return stored === 'psych' ? stored : 'stars';
  } catch {
    return 'stars';
  }
};

interface AppState {
  token: string | null;
  isAudioEnabled: boolean;
  isCanvasPaused: boolean;
  homeBackground: HomeBackground;
  setToken(token: string): void;
  setIsAudioEnabled(isAudioEnabled: boolean): void;
  setIsCanvasPaused(isCanvasPaused: boolean): void;
  setHomeBackground(homeBackground: HomeBackground): void;
}

const useAppStore = create<AppState>((set) => ({
  token: null,
  isAudioEnabled: false,
  isCanvasPaused: false,
  homeBackground: readHomeBackground(),

  setToken(token) {
    set({ token });
  },
  setIsAudioEnabled(isAudioEnabled) {
    set({ isAudioEnabled });
  },
  setIsCanvasPaused(isCanvasPaused) {
    set({ isCanvasPaused });
  },
  setHomeBackground(homeBackground) {
    try {
      localStorage.setItem(HOME_BACKGROUND_KEY, homeBackground);
    } catch {
      // Storage can be unavailable, e.g. in private browsing
    }
    set({ homeBackground });
  },
}));

export default useAppStore;
