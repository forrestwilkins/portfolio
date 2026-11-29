import express from 'express';
import { getBearerToken } from '../auth/auth.service';
import slotsService from './slots.service';

const slotsRouter = express.Router();

slotsRouter.use((_, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

slotsRouter.post('/unlock', express.json(), async (req, res) => {
  if (!slotsService.isPinValid(req.body?.pin)) {
    res.status(401).json({ unlocked: false });
    return;
  }

  try {
    const reels = await slotsService.loadReels();
    const token = await slotsService.issueAccessToken();
    res.json({ unlocked: true, reels, token });
  } catch {
    res.status(503).json({ unlocked: false });
  }
});

slotsRouter.get('/reels', async (req, res) => {
  const token = getBearerToken(req.headers.authorization);
  try {
    if (!(await slotsService.hasAccess(token))) {
      res.status(401).json({ unlocked: false });
      return;
    }

    const reels = await slotsService.loadReels();
    res.json({ unlocked: true, reels });
  } catch {
    res.status(503).json({ unlocked: false });
  }
});

export default slotsRouter;
