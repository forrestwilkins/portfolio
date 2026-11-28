import { createHash, timingSafeEqual } from 'crypto';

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
}

const slotsService = new SlotsService();
export default slotsService;
