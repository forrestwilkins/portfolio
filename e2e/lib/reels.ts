import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

type SlotReel = { label: string; options: string[] };

const fixturePath = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  'fixtures/content.yaml',
);

export const {
  title: fixtureTitle,
  reels: fixtureReels,
}: { title: string; reels: SlotReel[] } = parse(
  readFileSync(fixturePath, 'utf8'),
).slots;

export const STUBBED_RANDOM = 0.75;

export const stubbedSpinResult = fixtureReels.map(
  ({ options }) => options[Math.floor(STUBBED_RANDOM * options.length)],
);
