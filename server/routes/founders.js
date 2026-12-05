const express = require('express');
const Founder = require('../models/Founder');
const User = require('../models/User');
const { scoreFounderForUser } = require('../utils/matcher');
const { findFounderEmails } = require('../utils/emailFinder');

const router = express.Router();

// Returns one founder's full profile, optional match breakdown, and unverified email guesses
router.get('/:id', async (req, res, next) => {
  try {
    const founder = await Founder.findById(req.params.id).lean();
    if (!founder) {
      return res.status(404).json({ error: 'Founder not found.' });
    }

    let match = null;
    if (req.query.userId) {
      const user = await User.findById(req.query.userId).lean();
      if (user) {
        const scored = scoreFounderForUser(user, founder);
        match = {
          score: scored.score,
          reasons: scored.reasons,
          overlaps: scored.overlaps,
        };
      }
    }

    const emailFinder = await findFounderEmails(founder.name, founder.domain);

    return res.json({
      founder,
      match,
      emailFinder,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
