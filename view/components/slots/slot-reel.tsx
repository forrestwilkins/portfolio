import { useLayoutEffect, useMemo, useRef } from 'react';
import { buildReelSpin, reelOption, reelStopTimes } from './reel-spin';

interface Props {
  index: number;
  label: string;
  options: string[];
  previousIndex: number | null;
  resultIndex: number | null;
  rolling: boolean;
  onStop: (index: number) => void;
}

const SlotReel = ({
  index,
  label,
  options,
  previousIndex,
  resultIndex,
  rolling,
  onStop,
}: Props) => {
  const stripRef = useRef<HTMLDivElement>(null);
  const duration = reelStopTimes[index];
  const motion = useMemo(
    () =>
      rolling && resultIndex !== null
        ? buildReelSpin(options, previousIndex, resultIndex, duration)
        : null,
    [duration, options, previousIndex, resultIndex, rolling],
  );

  useLayoutEffect(() => {
    if (!motion || !stripRef.current) {
      return;
    }

    const animation = stripRef.current.animate(motion.keyframes, {
      duration,
      fill: 'both',
    });
    animation.onfinish = () => onStop(index);
    return () => animation.cancel();
  }, [duration, index, motion, onStop]);

  const center = resultIndex ?? -1;

  return (
    <div
      role="group"
      aria-label={label}
      className="slots-reel row-span-2 grid min-w-0 grid-rows-subgrid"
    >
      <div className="slots-reel-label grid place-items-center px-1 py-2 text-center font-mono text-xs wrap-anywhere">
        {label}
      </div>
      <div
        className="slots-reel-viewport"
        data-settled={!rolling && resultIndex !== null}
      >
        {motion ? (
          <div ref={stripRef} className="slots-reel-strip" aria-hidden="true">
            {motion.rows.map((value, row) => (
              <span className="slots-reel-symbol" key={row}>
                {value}
              </span>
            ))}
          </div>
        ) : (
          <div className="slots-reel-strip">
            <span
              className="slots-reel-symbol slots-reel-adjacent"
              aria-hidden="true"
            >
              {reelOption(options, center - 1)}
            </span>
            <span className="slots-reel-symbol" data-reel-result>
              {resultIndex === null ? '—' : options[resultIndex]}
            </span>
            <span
              className="slots-reel-symbol slots-reel-adjacent"
              aria-hidden="true"
            >
              {reelOption(options, center + 1)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};

export default SlotReel;
