const mongoose = require('mongoose');

// Schema representing a student user and their background profile
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, default: '' },
    college: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    skills: { type: [String], default: [] },
    interests: { type: [String], default: [] },
    pastExperience: { type: String, trim: true, default: '' },
    targetRole: { type: String, trim: true, default: '' },
    cvTextPreview: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
