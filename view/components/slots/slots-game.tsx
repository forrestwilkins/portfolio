import { useCallback, useState } from 'react';
import { Button } from '../ui/button';
import SlotReel from './slot-reel';
import SlotTimer from './slot-timer';
import SlotsCard from './slots-card';

export interface SlotGameConfig {
  title: string;
  reels: { label: string; options: string[] }[];
}

interface Spin {
  sequence: number;
  previous: number[] | null;
  result: number[];
  pending: number[];
}

const timerDurations = new Map([
  ['15 seconds', 15],
  ['30 seconds', 30],
  ['45 seconds', 45],
  ['1 minute', 60],
]);

const SlotsGame = ({ title, reels }: SlotGameConfig) => {
  const [spin, setSpin] = useState<Spin | null>(null);
  const isSpinning = !!spin?.pending.length;
  const results =
    spin && !isSpinning
      ? reels.map(({ options }, index) => options[spin.result[index]])
      : [];
  const duration = results
    .map((result) => timerDurations.get(result))
    .find((seconds) => seconds !== undefined);

  const stopReel = useCallback((index: number) => {
    setSpin(
      (current) =>
        current && {
          ...current,
          pending: current.pending.filter((reel) => reel !== index),
        },
    );
  }, []);

  const startSpin = () => {
    if (isSpinning) {
      return;
    }
    const result = reels.map(({ options }) =>
      Math.floor(Math.random() * options.length),
    );
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    setSpin({
      sequence: (spin?.sequence ?? 0) + 1,
      previous: spin?.result ?? null,
      result,
      pending: reduceMotion.matches ? [] : reels.map((_, index) => index),
    });
  };

  return (
    <div className="slots-game w-full">
      <SlotsCard
        className="slots-cabinet w-full"
        aria-labelledby="slots-title"
        data-spinning={isSpinning}
      >
        <header className="slots-marquee">
          <h1 id="slots-title" className="slots-title wrap-anywhere">
            {title}
          </h1>
        </header>
        <div className="slots-reel-bezel">
          <div className="slots-reel-window grid grid-cols-3 overflow-hidden">
            {reels.map(({ label, options }, index) => (
              <SlotReel
                key={index}
                index={index}
                label={label}
                options={options}
                previousIndex={spin?.previous?.[index] ?? null}
                resultIndex={spin?.result[index] ?? null}
                rolling={spin?.pending.includes(index) ?? false}
                onStop={stopReel}
              />
            ))}
          </div>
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
          {results.join(', ')}
        </p>
      </SlotsCard>
      {spin && duration !== undefined && (
        <div key={spin.sequence} className="slots-timer-reveal">
          <div className="min-h-0">
            <SlotTimer duration={duration} />
          </div>
        </div>
      )}
    </div>
  );
};

export default SlotsGame;
