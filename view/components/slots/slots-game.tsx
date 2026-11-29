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
    <section className="slots-cabinet w-full" aria-labelledby="slots-title">
      <header className="slots-marquee">
        <h1 id="slots-title" className="slots-title">
          Jackpot
        </h1>
      </header>
      <div className="slots-reel-window grid grid-cols-3 overflow-hidden">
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
              className="slots-reel row-span-2 grid min-w-0 grid-rows-subgrid"
            >
              <div className="slots-reel-label grid place-items-center px-1 py-2 text-center font-mono text-xs wrap-anywhere">
                {label}
              </div>
              <div className="slots-reel-cell grid place-items-center overflow-hidden px-1 text-center">
                <span
                  key={rolling ? spin.frame : spin ? 'landed' : 'idle'}
                  aria-hidden={rolling}
                  className={cn(
                    'min-w-0 font-semibold wrap-anywhere',
                    rolling && 'slots-value-rolling',
                    spin && !rolling && 'slots-value-landed',
                  )}
                >
                  {value}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <div className="slots-control-panel grid place-items-center">
        <Button
          autoFocus
          className="slots-spin"
          onClick={startSpin}
          disabled={isSpinning}
        >
          {isSpinning ? 'Spinning…' : 'Spin'}
        </Button>
      </div>
      <p role="status" className="sr-only">
        {spin && !isSpinning ? spin.result.join(', ') : ''}
      </p>
    </section>
  );
};

export default SlotsGame;
