import { useCallback, useState } from 'react';
import { Button } from '../ui/button';
import SlotReel from './slot-reel';

export interface SlotGameConfig {
  title: string;
  reels: { label: string; options: string[] }[];
}

interface Spin {
  previous: number[] | null;
  result: number[];
  pending: number[];
}

const SlotsGame = ({ title, reels }: SlotGameConfig) => {
  const [spin, setSpin] = useState<Spin | null>(null);
  const isSpinning = !!spin?.pending.length;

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
      previous: spin?.result ?? null,
      result,
      pending: reduceMotion.matches ? [] : reels.map((_, index) => index),
    });
  };

  return (
    <section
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
        {spin && !isSpinning
          ? reels
              .map(({ options }, index) => options[spin.result[index]])
              .join(', ')
          : ''}
      </p>
    </section>
  );
};

export default SlotsGame;
