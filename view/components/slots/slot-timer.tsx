import { useEffect, useRef, useState } from 'react';
import { Button } from '../ui/button';
import SlotsCard from './slots-card';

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
  const audioRef = useRef<AudioContext | null>(null);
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
      className="slots-timer flex items-center justify-between gap-3"
      aria-labelledby="slots-timer-title"
    >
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
