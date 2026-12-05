const express = require('express');
const multer = require('multer');
const User = require('../models/User');
const { parseCvBuffer } = require('../utils/parseCv');
const { extractSkillsAndInterests } = require('../utils/extractSkills');

const router = express.Router();

// Store uploaded PDFs in memory (no disk clutter) with a 5 MB size cap
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== 'application/pdf') {
      return cb(new Error('Only PDF files are supported for CV upload.'));
    }
    cb(null, true);
  },
});

// Parses an uploaded PDF CV and returns extracted skill/interest chips for review
router.post('/upload-cv', upload.single('cv'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please attach a PDF file.' });
    }

    const rawText = await parseCvBuffer(req.file.buffer);
    const extracted = extractSkillsAndInterests(rawText);

    return res.json({
      cvTextPreview: rawText.slice(0, 600),
      skills: extracted.skills,
      interests: extracted.interests,
    });
  } catch (err) {
    return next(err);
  }
});

// Creates or updates a student User profile in MongoDB so Step 2-5 can reference userId
router.post('/', async (req, res, next) => {
  try {
    const {
      userId,
      name,
      email,
      college,
      city,
      skills,
      interests,
      pastExperience,
      targetRole,
      cvTextPreview,
    } = req.body;

    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Name is required.' });
    }

    const payload = {
      name: String(name).trim(),
      email: String(email || '').trim(),
      college: String(college || '').trim(),
      city: String(city || '').trim(),
      skills: Array.isArray(skills) ? skills.map((s) => String(s).trim()).filter(Boolean) : [],
      interests: Array.isArray(interests)
        ? interests.map((i) => String(i).trim()).filter(Boolean)
        : [],
      pastExperience: String(pastExperience || '').trim(),
      targetRole: String(targetRole || '').trim(),
      cvTextPreview: String(cvTextPreview || ''),
    };

    let user;
    if (userId) {
      user = await User.findByIdAndUpdate(userId, payload, {
        new: true,
        runValidators: true,
      });
    }

    if (!user) {
      user = await User.create(payload);
    }

    return res.status(200).json({ user });
  } catch (err) {
    return next(err);
  }
});

// Fetches a saved student profile by ID so returning users keep their session
router.get('/:userId', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) {
      return res.status(404).json({ error: 'User profile not found.' });
    }
    return res.json({ user });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
