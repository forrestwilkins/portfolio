import { FormEvent, useEffect, useState } from 'react';
import SlotsGame, { type SlotReels } from '../components/slots/slots-game';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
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
  const [reels, setReels] = useState<SlotReels | null>(null);
  const [accessToken, setAccessToken] = useState(readAccessToken);
  const [isLoadingReels, setIsLoadingReels] = useState(!!accessToken);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Jackpot';
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    if (!accessToken) {
      return;
    }

    const controller = new AbortController();
    const loadReels = async () => {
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
        const { reels }: { reels: SlotReels } = await result.json();
        if (!controller.signal.aborted) {
          setReels(reels);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError('Could not load the reels. Try refreshing.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingReels(false);
        }
      }
    };

    void loadReels();
    return () => controller.abort();
  }, [accessToken]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!pin || isChecking || isLoadingReels) {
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
      setIsLoadingReels(true);
      setAccessToken(token);
    } catch {
      setError('Something went wrong. Try again.');
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <main className="slots-scene grid min-h-svh place-items-center px-3 py-16">
      {isLoadingReels ? (
        <p role="status">Checking access…</p>
      ) : reels ? (
        <SlotsGame reels={reels} />
      ) : (
        <form
          onSubmit={handleSubmit}
          autoComplete="off"
          className="slots-lock flex w-full max-w-72 flex-col gap-3 rounded-xl border p-5"
        >
          <label
            htmlFor="slots-pin"
            className="font-mono text-sm tracking-[0.28em] uppercase"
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
            className="text-center font-mono tracking-[0.5em]"
          />
          <Button type="submit" disabled={!pin || isChecking}>
            {isChecking ? 'Checking…' : 'Unlock'}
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
