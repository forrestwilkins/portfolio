// TODO: Build the slot machine game in place of the unlocked placeholder.
//
// Context for whoever picks this up:
// - This is a secret page. Nothing in the app should link to or mention it:
//   no home page link, no nav item, no sitemap. People only reach it by
//   typing the URL (see SLOTS_PATH in routes/app.router.tsx).
// - Entry is gated by a PIN set as SLOTS_PIN in .env. The PIN is checked on
//   the server (POST /api/slots/unlock, src/slots/). Never read SLOTS_PIN in
//   view code: vite.config.ts defines process.env for the client, so anything
//   referenced there ships in the bundle. Unlocked state is only kept in
//   component state for now, so a refresh asks for the PIN again. If the game
//   ever stores anything worth protecting, have the server issue a token on
//   unlock and check it on those routes too. Consider rate limiting the
//   unlock route before relying on a short PIN.
// - Keep the game really simple and minimal to start: a few reels, a spin
//   button, and a win/lose result. Add features only after that works.
// - Follow the project's conventions: shadcn/ui components from
//   components/ui (style "new-york", see components.json; add new ones by hand
//   in the same format if the shadcn CLI fails), Tailwind classes merged with
//   cn(), and animation with Tailwind transitions plus tw-animate-css
//   utilities (animate-in, fade-in, zoom-in, slide-in-from-*) rather than a new
//   animation library. Canvas/requestAnimationFrame is what the visual pages
//   use if reel spinning needs more than CSS.

import { FormEvent, useState } from 'react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { cn } from '../utils/shared.utils';

const SlotsPage = () => {
  const [pin, setPin] = useState('');
  const [isUnlocked, setIsUnlocked] = useState(false);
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
      if (result.ok) {
        setIsUnlocked(true);
        return;
      }
      setError('Wrong PIN');
      setPin('');
    } catch {
      setError('Something went wrong. Try again.');
    } finally {
      setIsChecking(false);
    }
  };

  if (isUnlocked) {
    return (
      <div className="animate-in fade-in zoom-in-95 flex min-h-screen flex-col items-center justify-center gap-3 duration-500">
        <p className="font-display text-[2.125rem] leading-none font-bold tracking-[-0.02em] md:text-[3rem]">
          Slots
        </p>
        <p className="text-muted-foreground font-mono text-sm tracking-[0.28em] uppercase">
          Coming soon
        </p>
      </div>
    );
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
