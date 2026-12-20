import { ThemeProvider } from '@mui/material';
import CssBaseline from '@mui/material/CssBaseline';
import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import useAppStore from '../../store/app.store';
import { usePwaStore } from '../../store/pwa.store';
import theme from '../../styles/theme';
import { getToneJS } from '../../utils/audio.utils';
import { isTouchDevice } from '../../utils/shared.utils';
import ColorSchemeSync from './color-scheme-sync';
import Layout from './layout';

const readToken = () => {
  try {
    return localStorage.getItem('token');
  } catch {
    return null;
  }
};

const App = () => {
  const { isAudioEnabled, setIsAudioEnabled, setToken, token } = useAppStore(
    (state) => state,
  );

  const online = usePwaStore((state) => state.online);

  useEffect(() => {
    if (token || !online) return;
    const controller = new AbortController();
    let retry: number | undefined;
    const init = async () => {
      const stored = readToken();
      if (stored) {
        setToken(stored);
        return;
      }

      const result = await fetch('/api/auth', {
        method: 'POST',
        signal: controller.signal,
      });
      if (!result.ok) throw new Error('Cannot start a session');
      const data: { token: string } = await result.json();
      if (!controller.signal.aborted) {
        setToken(data.token);
        localStorage.setItem('token', data.token);
      }
    };
    const connect = () => {
      void init().catch(() => {
        if (!controller.signal.aborted)
          retry = window.setTimeout(connect, 5000);
      });
    };
    connect();
    return () => {
      controller.abort();
      window.clearTimeout(retry);
    };
  }, [token, setToken, online]);

  useEffect(() => {
    const enableAudio = async () => {
      if (isAudioEnabled) {
        return;
      }

      const Tone = await getToneJS();
      await Tone.start();

      setIsAudioEnabled(true);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        ['Space', 'Enter', 'Key', 'Digit'].some((key) => e.code.includes(key))
      ) {
        enableAudio();
      }
    };

    // Prevent context menu for long-press on mobile
    const handleContextMenu = (e: MouseEvent) => {
      if (isTouchDevice()) {
        e.preventDefault();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', enableAudio);
    document.addEventListener('contextmenu', handleContextMenu);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', enableAudio);
      document.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [isAudioEnabled, setIsAudioEnabled]);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <ColorSchemeSync />
      <Layout>
        <Outlet />
      </Layout>
    </ThemeProvider>
  );
};

export default App;
