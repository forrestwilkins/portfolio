import { createHash, timingSafeEqual } from 'crypto';
import contentService from '../content/content.service';

type SlotReel = { label: string; options: string[] };

const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim() !== '';

const isReel = (value: unknown): value is SlotReel => {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const { label, options } = value as Record<string, unknown>;
  return (
    isText(label) &&
    Array.isArray(options) &&
    options.length > 0 &&
    options.every(isText)
  );
};

class SlotsService {
  /**
   * Checks a PIN against SLOTS_PIN from .env. The PIN only ever lives on the
   * server, so it never ends up in the client bundle.
   */
  isPinValid(pin: unknown) {
    const expected = process.env.SLOTS_PIN;
    if (!expected || typeof pin !== 'string') {
      return false;
    }
    // Hash both sides so timingSafeEqual gets equal-length buffers
    const hash = (value: string) => createHash('sha256').update(value).digest();
    return timingSafeEqual(hash(pin), hash(expected));
  }

  async loadReels() {
    const slots = await contentService.getSection('slots');
    const config =
      slots && typeof slots === 'object'
        ? (slots as Record<string, unknown>).reels
        : undefined;

    if (
      !Array.isArray(config) ||
      config.length !== 3 ||
      !config.every(isReel)
    ) {
      throw new Error('Invalid slot reels');
    }

    return config.map(({ label, options }) => ({ label, options }));
  }
}

const slotsService = new SlotsService();
export default slotsService;
