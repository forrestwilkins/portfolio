type AudioSessionNavigator = Navigator & {
  audioSession?: { type: string };
};

const chimeFrequencies = [523.25, 659.25, 783.99];

const playChimeNotes = (audio: AudioContext) => {
  const start = audio.currentTime;

  chimeFrequencies.forEach((frequency, index) => {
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

const playSilence = (audio: AudioContext) => {
  const source = audio.createBufferSource();
  source.buffer = audio.createBuffer(1, 1, audio.sampleRate);
  source.connect(audio.destination);
  source.start();
};

export const unlockAudio = (current: AudioContext | null) => {
  const { audioSession } = navigator as AudioSessionNavigator;
  if (audioSession) {
    audioSession.type = 'playback';
  }

  const audio = current ?? new AudioContext();
  playSilence(audio);
  void audio.resume().catch(() => undefined);
  return audio;
};

export const playChime = (audio: AudioContext) => {
  if (audio.state === 'running') {
    playChimeNotes(audio);
    return;
  }

  void audio
    .resume()
    .then(() => playChimeNotes(audio))
    .catch(() => undefined);
};
