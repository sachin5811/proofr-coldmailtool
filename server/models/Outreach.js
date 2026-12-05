const mongoose = require('mongoose');

// Allowed outreach lifecycle statuses shown in the tracker table
const OUTREACH_STATUSES = ['Drafted', 'Sent', 'Replied', 'Follow-up', 'No response'];

// Schema representing one cold-email outreach record for a user and founder
const outreachSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    founderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Founder', required: true },
    subject: { type: String, required: true, trim: true },
    body: { type: String, required: true },
    guessedFounderEmail: { type: String, trim: true, default: '' },
    sentToEmail: { type: String, trim: true, default: '' },
    status: {
      type: String,
      enum: OUTREACH_STATUSES,
      default: 'Drafted',
    },
    sentAt: { type: Date, default: null },
    previewUrl: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Outreach', outreachSchema);
module.exports.OUTREACH_STATUSES = OUTREACH_STATUSES;
