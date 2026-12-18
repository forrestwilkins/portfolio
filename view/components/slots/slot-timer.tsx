import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '../ui/button';
import SlotsCard from './slots-card';
import { playChime, unlockAudio } from './timer-audio';
import TimerBurst from './timer-burst';

const SlotTimer = ({ duration }: { duration: number }) => {
  const [deadline, setDeadline] = useState<number | null>(null);
  const [remaining, setRemaining] = useState(duration);
  const [celebrating, setCelebrating] = useState(false);
  const audioRef = useRef<AudioContext | null>(null);
  const readoutRef = useRef<HTMLParagraphElement>(null);
  const finishCelebration = useCallback(() => setCelebrating(false), []);
  const running = deadline !== null;

  useEffect(() => {
    return () => {
      void audioRef.current?.close().catch(() => undefined);
    };
  }, []);

  useEffect(() => {
    if (deadline === null) {
      return;
    }
    let timeout: number;

    const update = () => {
      window.clearTimeout(timeout);
      const timeLeft = deadline - Date.now();
      const secondsLeft = Math.max(0, Math.ceil(timeLeft / 1000));
      setRemaining(secondsLeft);

      if (secondsLeft === 0) {
        document.removeEventListener('visibilitychange', update);
        setDeadline(null);
        setCelebrating(
          !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
        );
        if (audioRef.current) {
          playChime(audioRef.current);
        }
        return;
      }

      timeout = window.setTimeout(update, timeLeft - (secondsLeft - 1) * 1000);
    };

    timeout = window.setTimeout(update, 0);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearTimeout(timeout);
      document.removeEventListener('visibilitychange', update);
    };
  }, [deadline]);

  const startTimer = () => {
    setRemaining(duration);
    setCelebrating(false);
    setDeadline(Date.now() + duration * 1000);

    try {
      audioRef.current = unlockAudio(audioRef.current);
    } catch {
      return;
    }
  };

  const minutes = Math.floor(remaining / 60);
  const seconds = String(remaining % 60).padStart(2, '0');

  return (
    <SlotsCard
      className="slots-timer relative isolate flex items-center justify-between gap-3"
      aria-labelledby="slots-timer-title"
    >
      {celebrating && (
        <TimerBurst originRef={readoutRef} onDone={finishCelebration} />
      )}
      <div>
        <div className="flex flex-wrap items-baseline gap-x-2">
          <h2 id="slots-timer-title" className="slots-timer-title">
            Timer
          </h2>
          <p role="status" className="slots-timer-status text-xs">
            {remaining === 0 ? 'Time’s up' : ''}
          </p>
        </div>
        <p
          ref={readoutRef}
          role="timer"
          aria-label="Time remaining"
          className="slots-timer-time"
        >
          {minutes}:{seconds}
        </p>
      </div>
      <Button
        className="slots-timer-start min-h-11 rounded-full enabled:cursor-pointer"
        disabled={running}
        onClick={startTimer}
      >
        {running ? 'Running…' : 'Start timer'}
      </Button>
    </SlotsCard>
  );
};

export default SlotTimer;
