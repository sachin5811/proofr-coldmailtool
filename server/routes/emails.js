const express = require('express');
const nodemailer = require('nodemailer');
const User = require('../models/User');
const Founder = require('../models/Founder');
const Outreach = require('../models/Outreach');
const { generateColdEmail } = require('../utils/emailTemplates');
const { findFounderEmails } = require('../utils/emailFinder');

const router = express.Router();

// Resolves the safe test destination email, guaranteeing real founders are never emailed
function resolveSafeRecipient(user, founderDomain, fallbackEtherealUser) {
  const envAddress = (process.env.MY_TEST_EMAIL || '').trim();
  const isPlaceholder =
    !envAddress || envAddress === 'your_own_email@example.com';

  const candidate = (user.email || '').trim() || (!isPlaceholder ? envAddress : '') || fallbackEtherealUser;

  if (!candidate) {
    throw new Error('Add your own email address in Step 1 or MY_TEST_EMAIL in .env before sending.');
  }

  // Extra safety guard: refuse to send to any founder's company domain
  if (founderDomain && candidate.toLowerCase().endsWith(`@${founderDomain.toLowerCase()}`)) {
    throw new Error('Safety rule: emails can only be sent to your own address, never to a founder domain.');
  }

  return candidate;
}

const SMTP_TIMEOUTS = {
  connectionTimeout: 8000,
  greetingTimeout: 8000,
  socketTimeout: 10000,
};

// Creates a Nodemailer transporter using Ethereal by default or Gmail App Password when configured
async function createMailTransport() {
  const mode = (process.env.SMTP_MODE || 'ethereal').trim().toLowerCase();

  if (mode === 'gmail' && process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      ...SMTP_TIMEOUTS,
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });
    return { transporter, mode: 'gmail', fromAddress: process.env.GMAIL_USER };
  }

  const testAccount = await nodemailer.createTestAccount();
  const transporter = nodemailer.createTransport({
    host: testAccount.smtp.host,
    port: testAccount.smtp.port,
    secure: testAccount.smtp.secure,
    ...SMTP_TIMEOUTS,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });

  return { transporter, mode: 'ethereal', fromAddress: testAccount.user };
}

// Sends via Resend's HTTPS API (port 443) for hosts like Render Free Tier that block outbound SMTP
async function sendViaResend({ to, subject, text }) {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('RESEND_API_KEY is required when SMTP_MODE=resend.');
  }

  const from = (process.env.RESEND_FROM || 'ReachOut <onboarding@resend.dev>').trim();
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from, to: [to], subject, text }),
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Resend API error (${response.status}): ${details}`);
  }
}

// Generates a personalized email draft from verified overlaps and saves/updates a Drafted outreach entry
router.post('/draft', async (req, res, next) => {
  try {
    const { userId, founderId } = req.body;
    if (!userId || !founderId) {
      return res.status(400).json({ error: 'userId and founderId are required.' });
    }

    const [user, founder] = await Promise.all([
      User.findById(userId).lean(),
      Founder.findById(founderId).lean(),
    ]);

    if (!user || !founder) {
      return res.status(404).json({ error: 'User or founder not found.' });
    }

    const draft = generateColdEmail(user, founder);
    const emailFinder = await findFounderEmails(founder.name, founder.domain);
    const topGuess = emailFinder.candidates[0]?.email || '';

    // Save or refresh a Drafted record so unfinished outreach also appears in the tracker
    const existingDraft = await Outreach.findOne({
      userId,
      founderId,
      status: 'Drafted',
    });

    let outreach;
    if (existingDraft) {
      existingDraft.subject = draft.subject;
      existingDraft.body = draft.body;
      existingDraft.guessedFounderEmail = topGuess;
      outreach = await existingDraft.save();
    } else {
      outreach = await Outreach.create({
        userId,
        founderId,
        subject: draft.subject,
        body: draft.body,
        guessedFounderEmail: topGuess,
        status: 'Drafted',
      });
    }

    return res.json({
      outreachId: outreach._id,
      draft,
      emailFinder,
    });
  } catch (err) {
    return next(err);
  }
});

// Sends the edited email strictly to the student's own address and marks the Outreach record as Sent
router.post('/send', async (req, res, next) => {
  try {
    const { userId, founderId, subject, body, guessedFounderEmail, outreachId } = req.body;

    if (!userId || !founderId || !subject || !body) {
      return res.status(400).json({
        error: 'userId, founderId, subject, and body are required.',
      });
    }

    const [user, founder] = await Promise.all([
      User.findById(userId).lean(),
      Founder.findById(founderId).lean(),
    ]);

    if (!user || !founder) {
      return res.status(404).json({ error: 'User or founder not found.' });
    }

    const requestedMode = (process.env.SMTP_MODE || 'ethereal').trim().toLowerCase();
    const mailSubject = `[ReachOut Test -> ${founder.name} @ ${founder.company}] ${subject}`;
    const formatMailText = (recipient) =>
      `${body}\n\n---\nReachOut Safety Notice: Sent only to your own address (${recipient}).\nTarget founder (unverified guess): ${guessedFounderEmail || 'N/A'}`;

    let mode = requestedMode;
    let safeRecipient;
    let previewUrl = '';
    let message;

    if (requestedMode === 'demo') {
      safeRecipient = resolveSafeRecipient(user, founder.domain, 'demo@reachout.local');
      message = `Practice send logged in demo mode for ${safeRecipient} (no SMTP email dispatched).`;
    } else if (requestedMode === 'resend') {
      safeRecipient = resolveSafeRecipient(user, founder.domain, '');
      await sendViaResend({ to: safeRecipient, subject: mailSubject, text: formatMailText(safeRecipient) });
      message = `Test email sent safely to your own inbox (${safeRecipient}) via Resend.`;
    } else {
      const transport = await createMailTransport();
      mode = transport.mode;
      safeRecipient = resolveSafeRecipient(user, founder.domain, transport.fromAddress);

      try {
        const info = await transport.transporter.sendMail({
          from: `"ReachOut Student Practice" <${transport.fromAddress}>`,
          to: safeRecipient,
          subject: mailSubject,
          text: formatMailText(safeRecipient),
        });
        previewUrl = mode === 'ethereal' ? nodemailer.getTestMessageUrl(info) || '' : '';
        message = `Test email sent safely to your own inbox (${safeRecipient}).`;
      } catch (smtpErr) {
        const msg = smtpErr.message || '';
        if (/timeout|ETIMEDOUT|ECONNREFUSED|ESOCKET/i.test(msg)) {
          const err = new Error(
            'SMTP connection timed out. Render free tier blocks outbound SMTP ports (25/465/587); set SMTP_MODE=resend with RESEND_API_KEY (HTTPS) or SMTP_MODE=demo in Render Environment.'
          );
          err.status = 504;
          throw err;
        }
        throw smtpErr;
      }
    }

    let outreach = outreachId ? await Outreach.findById(outreachId) : null;
    if (!outreach) {
      outreach = await Outreach.findOne({ userId, founderId, status: 'Drafted' });
    }

    if (outreach) {
      outreach.subject = subject;
      outreach.body = body;
      outreach.guessedFounderEmail = guessedFounderEmail || outreach.guessedFounderEmail;
      outreach.sentToEmail = safeRecipient;
      outreach.status = 'Sent';
      outreach.sentAt = new Date();
      outreach.previewUrl = previewUrl;
      await outreach.save();
    } else {
      outreach = await Outreach.create({
        userId,
        founderId,
        subject,
        body,
        guessedFounderEmail: guessedFounderEmail || '',
        sentToEmail: safeRecipient,
        status: 'Sent',
        sentAt: new Date(),
        previewUrl,
      });
    }

    return res.json({
      message,
      mode,
      sentToEmail: safeRecipient,
      previewUrl,
      outreach,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
