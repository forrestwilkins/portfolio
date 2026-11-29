import { useEffect, useState } from 'react';
import { cn } from '../../utils/shared.utils';
import { Button } from '../ui/button';

const finalFrame = 9;
const frameInterval = 100;

const reelStopFrames = [5, 7, finalFrame];

export type SlotReels = { label: string; options: string[] }[];

const SlotsGame = ({ reels }: { reels: SlotReels }) => {
  const [spin, setSpin] = useState<{ frame: number; result: string[] } | null>(
    null,
  );
  const isSpinning = spin !== null && spin.frame < finalFrame;

  useEffect(() => {
    if (!isSpinning) {
      return;
    }

    const timer = window.setInterval(() => {
      setSpin(
        (current) =>
          current && {
            ...current,
            frame: Math.min(current.frame + 1, finalFrame),
          },
      );
    }, frameInterval);

    return () => window.clearInterval(timer);
  }, [isSpinning]);

  const startSpin = () => {
    const result = reels.map(
      ({ options }) => options[Math.floor(Math.random() * options.length)],
    );
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    setSpin({ frame: reduceMotion.matches ? finalFrame : 0, result });
  };

  return (
    <div className="motion-safe:animate-in motion-safe:fade-in flex min-h-screen flex-col items-center justify-center gap-6 px-4 duration-500">
      <h1 className="font-display text-[2.125rem] leading-none font-bold tracking-[-0.02em] md:text-5xl">
        Slots
      </h1>
      <div className="border-border bg-border dark:bg-foreground/20 grid w-full max-w-md grid-cols-3 gap-px overflow-hidden rounded-lg border">
        {reels.map(({ label, options }, index) => {
          const rolling = spin !== null && spin.frame < reelStopFrames[index];
          const value = rolling
            ? options[(spin.frame + index) % options.length]
            : (spin?.result[index] ?? '—');

          return (
            <div
              key={index}
              role="group"
              aria-label={label}
              className="flex min-w-0 flex-col"
            >
              <div className="bg-background text-foreground/70 flex-1 px-1 py-2 text-center font-mono text-xs wrap-anywhere">
                {label}
              </div>
              <div className="bg-muted flex h-24 items-center justify-center overflow-hidden px-2 text-center">
                <span
                  key={rolling ? spin.frame : 'resting'}
                  aria-hidden={rolling}
                  className={cn(
                    'text-sm font-semibold wrap-anywhere sm:text-base',
                    rolling && 'animate-in slide-in-from-top-2 duration-100',
                  )}
                >
                  {value}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <Button
        autoFocus
        className="w-28"
        onClick={startSpin}
        disabled={isSpinning}
      >
        {isSpinning ? 'Spinning…' : 'Spin'}
      </Button>
      <p role="status" className="sr-only">
        {spin && !isSpinning ? spin.result.join(', ') : ''}
      </p>
    </div>
  );
};

export default SlotsGame;
