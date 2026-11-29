import { FormEvent, useState } from 'react';
import SlotsGame, { type SlotReels } from '../components/slots/slots-game';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { cn } from '../utils/shared.utils';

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

  if (reels) {
    return <SlotsGame reels={reels} />;
  }

  return (
    <div className="animate-in fade-in flex min-h-screen items-center justify-center duration-500">
      <form
        onSubmit={handleSubmit}
        className="flex w-full max-w-64 flex-col gap-3"
      >
        <label
          htmlFor="slots-pin"
          className="text-muted-foreground font-mono text-sm tracking-[0.28em] uppercase"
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
    </div>
  );
};

export default SlotsPage;
