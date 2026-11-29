import { FormEvent, useState } from 'react';
import SlotsGame, { type SlotReels } from '../components/slots/slots-game';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { cn } from '../utils/shared.utils';
import '../styles/slots.css';

const SlotsPage = () => {
  const [pin, setPin] = useState('');
  const [reels, setReels] = useState<SlotReels | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!pin || isChecking) {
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
      const { reels }: { reels: SlotReels } = await result.json();
      setReels(reels);
    } catch {
      setError('Something went wrong. Try again.');
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <main className="slots-scene grid min-h-svh place-items-center px-3 py-16">
      {reels ? (
        <SlotsGame reels={reels} />
      ) : (
        <form
          onSubmit={handleSubmit}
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
            type="password"
            inputMode="numeric"
            autoComplete="off"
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
              'text-destructive h-5 text-center text-sm transition-opacity duration-300',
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
