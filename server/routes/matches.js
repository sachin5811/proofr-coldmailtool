const express = require('express');
const User = require('../models/User');
const Founder = require('../models/Founder');
const { rankFoundersForUser } = require('../utils/matcher');

const router = express.Router();

// Scores and returns the top 20 matching startup founders for a given student userId
router.get('/:userId', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) {
      return res.status(404).json({ error: 'User profile not found.' });
    }

    const founders = await Founder.find().lean();
    const matches = rankFoundersForUser(user, founders);

    return res.json({ user, matches });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
