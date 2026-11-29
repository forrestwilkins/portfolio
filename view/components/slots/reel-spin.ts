export const reelStopTimes = [1200, 1500, 1800];

export const reelOption = (options: string[], index: number) =>
  options[((index % options.length) + options.length) % options.length];

export const buildReelSpin = (
  options: string[],
  previousIndex: number | null,
  resultIndex: number,
  duration: number,
) => {
  const steps = Math.round((duration / 1000) * 24) - 5;
  const startRow = steps + 1;
  const landingRow = 1;
  const brakingRow = landingRow + 6;
  const rows = Array.from({ length: steps + 3 }, (_, row) => {
    if (row === startRow && previousIndex === null) {
      return '—';
    }
    const optionIndex =
      row <= brakingRow
        ? resultIndex + row - landingRow
        : (previousIndex ?? -1) + row - startRow;
    return reelOption(options, optionIndex);
  });

  const position = (row: number) => `translateY(${-row * 100}%)`;
  const keyframes = [
    {
      offset: 0,
      transform: position(startRow),
      filter: 'blur(0)',
      easing: 'ease-out',
    },
    {
      offset: 105 / duration,
      transform: position(startRow + 0.1),
      filter: 'blur(0)',
      easing: 'cubic-bezier(0.4, 0, 0.72, 0.45)',
    },
    {
      offset: 345 / duration,
      transform: position(startRow - 4),
      filter: 'blur(1.4px)',
    },
    {
      offset: (duration - 380) / duration,
      transform: position(brakingRow),
      filter: 'blur(1.4px)',
      easing: 'cubic-bezier(0.17, 0.57, 0.46, 1)',
    },
    {
      offset: (duration - 85) / duration,
      transform: position(landingRow - 0.06),
      filter: 'blur(0)',
      easing: 'ease-out',
    },
    { offset: 1, transform: position(landingRow), filter: 'blur(0)' },
  ];

  return { rows, keyframes };
};
