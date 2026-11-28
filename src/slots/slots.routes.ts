import express from 'express';
import slotsService from './slots.service';

const slotsRouter = express.Router();

slotsRouter.post('/unlock', express.json(), (req, res) => {
  if (!slotsService.isPinValid(req.body?.pin)) {
    res.status(401).json({ unlocked: false });
    return;
  }
  res.json({ unlocked: true });
});

export default slotsRouter;
