const durationPattern = /^\s*(\d+)\s*(second|minute)s?\b/i;

export const parseTimerDuration = (option: string) => {
  const match = durationPattern.exec(option);
  if (!match) {
    return undefined;
  }
  const amount = Number(match[1]);
  const seconds = match[2].toLowerCase() === 'minute' ? amount * 60 : amount;
  return seconds > 0 ? seconds : undefined;
};
