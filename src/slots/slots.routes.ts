import express from 'express';
import slotsService from './slots.service';

const slotsRouter = express.Router();

slotsRouter.post('/unlock', express.json(), async (req, res) => {
  res.set('Cache-Control', 'no-store');
  if (!slotsService.isPinValid(req.body?.pin)) {
    res.status(401).json({ unlocked: false });
    return;
  }

  try {
    const reels = await slotsService.loadReels();
    res.json({ unlocked: true, reels });
  } catch {
    res.status(503).json({ unlocked: false });
  }
});

export default slotsRouter;
