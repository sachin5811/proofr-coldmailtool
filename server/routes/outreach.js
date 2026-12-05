const express = require('express');
const Outreach = require('../models/Outreach');
const { OUTREACH_STATUSES } = require('../models/Outreach');

const router = express.Router();

// Lists all outreach items for a user (or all items if no userId query is given), newest first
router.get('/', async (req, res, next) => {
  try {
    const filter = req.query.userId ? { userId: req.query.userId } : {};
    const items = await Outreach.find(filter)
      .populate('founderId', 'name role company sector city domain')
      .sort({ updatedAt: -1 })
      .lean();

    return res.json({ outreach: items, statuses: OUTREACH_STATUSES });
  } catch (err) {
    return next(err);
  }
});

// Updates the status of one outreach record from the tracker dropdown
router.patch('/:id', async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!OUTREACH_STATUSES.includes(status)) {
      return res.status(400).json({
        error: `Invalid status. Allowed values: ${OUTREACH_STATUSES.join(', ')}`,
      });
    }

    const updated = await Outreach.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    ).populate('founderId', 'name role company sector city domain');

    if (!updated) {
      return res.status(404).json({ error: 'Outreach record not found.' });
    }

    return res.json({ outreach: updated });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
