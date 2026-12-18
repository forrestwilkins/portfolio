import { FormEvent, useEffect, useState } from 'react';
import SlotsBackground from '../components/slots/slots-background';
import SlotsGame, { type SlotGameConfig } from '../components/slots/slots-game';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { usePwaStore } from '../store/pwa.store';
import { cn } from '../utils/shared.utils';
import '../styles/slots.css';

const accessTokenKey = 'slotsAccessToken';

const readAccessToken = () => {
  try {
    return localStorage.getItem(accessTokenKey);
  } catch {
    return null;
  }
};

const storeAccessToken = (token: string | null) => {
  try {
    if (token) {
      localStorage.setItem(accessTokenKey, token);
    } else {
      localStorage.removeItem(accessTokenKey);
    }
  } catch {
    return;
  }
};

const SlotsPage = () => {
  const [pin, setPin] = useState('');
  const [game, setGame] = useState<SlotGameConfig | null>(null);
  const [accessToken, setAccessToken] = useState(readAccessToken);
  const [isLoadingGame, setIsLoadingGame] = useState(!!accessToken);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const online = usePwaStore((state) => state.online);
  const pageTitle = game?.title;

  useEffect(() => {
    if (!pageTitle) {
      return;
    }
    const previousTitle = document.title;
    document.title = pageTitle;
    return () => {
      document.title = previousTitle;
    };
  }, [pageTitle]);

  useEffect(() => {
    const defaultIcons = document.head.querySelectorAll('link[rel="icon"]');
    const gameIcon = document.createElement('link');
    gameIcon.rel = 'icon';
    gameIcon.href = '/lookit.ico';
    gameIcon.setAttribute('sizes', 'any');

    defaultIcons.forEach((icon) => icon.remove());
    document.head.append(gameIcon);
    return () => {
      gameIcon.remove();
      document.head.append(...defaultIcons);
    };
  }, []);

  useEffect(() => {
    if (!accessToken || !online || game) {
      return;
    }

    setIsLoadingGame(true);
    const controller = new AbortController();
    const loadGame = async () => {
      try {
        const result = await fetch('/api/slots/reels', {
          headers: { Authorization: `Bearer ${accessToken}` },
          signal: controller.signal,
        });
        if (controller.signal.aborted) {
          return;
        }
        if (result.status === 401) {
          if (readAccessToken() === accessToken) {
            storeAccessToken(null);
          }
          setAccessToken(null);
          return;
        }
        if (!result.ok) {
          throw new Error('Slots are unavailable');
        }
        const { title, reels }: SlotGameConfig = await result.json();
        if (!controller.signal.aborted) {
          setGame({ title, reels });
        }
      } catch {
        if (!controller.signal.aborted) {
          setError('Could not load the game. Try refreshing.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingGame(false);
        }
      }
    };

    void loadGame();
    return () => controller.abort();
  }, [accessToken, online, game]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!pin || isChecking || isLoadingGame) {
      return;
    }
    setIsChecking(true);
    setError(null);
    try {
      const result = await fetch('/api/slots/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      if (result.status === 401) {
        setError('Wrong PIN');
        setPin('');
        return;
      }
      if (!result.ok) {
        setError('Slots are unavailable. Try again.');
        return;
      }
      const { token }: { token: string } = await result.json();
      storeAccessToken(token);
      setPin('');
      setIsLoadingGame(true);
      setAccessToken(token);
    } catch {
      setError('Something went wrong. Try again.');
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <main className="slots-scene grid min-h-svh place-items-center px-3 py-10">
      <SlotsBackground />
      {!online && !game ? (
        <p role="status">
          You’re offline. This page will reconnect automatically.
        </p>
      ) : isLoadingGame ? (
        <p role="status">Checking access…</p>
      ) : game ? (
        <SlotsGame title={game.title} reels={game.reels} />
      ) : (
        <form
          onSubmit={handleSubmit}
          autoComplete="off"
          className="slots-lock flex w-full flex-col gap-4"
        >
          <label
            htmlFor="slots-pin"
            className="slots-lock-label font-mono text-xs tracking-[0.22em] uppercase"
          >
            Enter PIN
          </label>
          <Input
            id="slots-pin"
            type="text"
            inputMode="text"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            autoFocus
            value={pin}
            aria-invalid={!!error}
            onChange={(e) => {
              setPin(e.target.value);
              setError(null);
            }}
            className="text-center font-mono tracking-[0.28em]"
          />
          <Button
            className="slots-lock-button"
            type="submit"
            disabled={!pin || isChecking}
          >
            {isChecking ? 'Checking…' : 'Continue'}
          </Button>
          <p
            role="alert"
            className={cn(
              'text-destructive min-h-5 text-center text-sm transition-opacity duration-300',
              error ? 'opacity-100' : 'opacity-0',
            )}
          >
            {error}
          </p>
        </form>
      )}
    </main>
  );
};

export default SlotsPage;
