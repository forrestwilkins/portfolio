import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '../ui/button';
import SlotsCard from './slots-card';
import TimerBurst from './timer-burst';

const playChime = (audio: AudioContext) => {
  const start = audio.currentTime;
  const frequencies = [523.25, 659.25, 783.99];

  frequencies.forEach((frequency, index) => {
    const time = start + index * 0.12;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.12, time + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.35);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(time);
    oscillator.stop(time + 0.35);
  });
};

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
      const audio = (audioRef.current ??= new AudioContext());
      void audio.resume().catch(() => undefined);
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
