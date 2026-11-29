import { createHash, createHmac, timingSafeEqual } from 'crypto';
import authService from '../auth/auth.service';
import cacheService from '../cache/cache.service';
import contentService from '../content/content.service';

type SlotReel = { label: string; options: string[] };

const tokenLifetimeSeconds = 30 * 24 * 60 * 60;

const accessKey = (token: string, pin: string) =>
  `slots:access:${createHmac('sha256', pin).update(token).digest('hex')}`;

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

  async issueAccessToken() {
    const pin = process.env.SLOTS_PIN;
    if (!pin) {
      throw new Error('Slots PIN is unavailable');
    }

    const token = authService.generateToken();
    await cacheService.setExpiringValue(
      accessKey(token, pin),
      '1',
      tokenLifetimeSeconds,
    );
    return token;
  }

  async loadAuthorizedGame(token: string | undefined) {
    const pin = process.env.SLOTS_PIN;
    if (!token || !pin || !(await cacheService.hasKey(accessKey(token, pin)))) {
      return null;
    }

    const slots = await contentService.getSection('slots');
    const { title = 'Jackpot', reels } =
      slots && typeof slots === 'object'
        ? (slots as Record<string, unknown>)
        : {};

    if (
      !isText(title) ||
      !Array.isArray(reels) ||
      reels.length !== 3 ||
      !reels.every(isReel)
    ) {
      throw new Error('Invalid slots configuration');
    }

    return {
      title: title.trim(),
      reels: reels.map(({ label, options }) => ({ label, options })),
    };
  }
}

const slotsService = new SlotsService();
export default slotsService;
