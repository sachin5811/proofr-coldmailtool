const { scoreFounderForUser } = require('./matcher');

// Extracts a founder's first name cleanly for polite email greetings
function getFirstName(fullName) {
  return String(fullName || 'there').trim().split(/\s+/)[0];
}

// Counts words in an email body so we can confirm templates stay under 120 words
function countWords(text) {
  return String(text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

// Builds a short verified student background clause without inventing missing fields
function buildStudentIntro(user) {
  const parts = [`I'm ${user.name}`];
  if (user.college) {
    parts.push(`a student at ${user.college}`);
  }
  const rolePart = user.targetRole
    ? `looking for ${user.targetRole} opportunities`
    : 'exploring early-career startup roles';
  return `${parts.join(', ')}, ${rolePart}.`;
}

// Generates a personalized cold email (<120 words) from the strongest verified overlap template
function generateColdEmail(user, founder) {
  const match = scoreFounderForUser(user, founder);
  const { overlaps } = match;
  const firstName = getFirstName(founder.name);
  const intro = buildStudentIntro(user);
  const experienceLine = user.pastExperience
    ? `Previously, I worked on ${user.pastExperience}.`
    : '';

  let templateUsed = 'generic';
  let subject = '';
  let bodyLines = [];

  if (overlaps.sharedCollege) {
    templateUsed = 'shared_college';
    subject = `Fellow ${overlaps.sharedCollege} student — ${founder.company}`;
    const commonTech =
      overlaps.sharedSkills.length > 0
        ? `I've also been building with ${overlaps.sharedSkills.slice(0, 2).join(' and ')}.`
        : '';

    bodyLines = [
      `Hi ${firstName},`,
      '',
      `${intro} Noticed we share a ${overlaps.sharedCollege} connection and have been following ${founder.company}'s work in ${founder.sector}.`,
      [commonTech, experienceLine].filter(Boolean).join(' '),
      `Could I steal 10 minutes this week for a quick chat about how your team approaches ${founder.sector} engineering?`,
      '',
      `Best,\n${user.name}`,
    ];
  } else if (overlaps.sharedSkills.length > 0) {
    templateUsed = 'shared_skill';
    const techList = overlaps.sharedSkills.slice(0, 2).join(' & ');
    subject = `${techList} student interested in ${founder.company}`;

    bodyLines = [
      `Hi ${firstName},`,
      '',
      `${intro} I saw that ${founder.company} builds in ${founder.sector} using ${techList}, which are core tools I work with.`,
      experienceLine,
      `If you're open to it, could I share my work or grab a 10-minute chat about ${user.targetRole || 'joining your team'}?`,
      '',
      `Best,\n${user.name}`,
    ];
  } else if (overlaps.sharedInterest) {
    templateUsed = 'shared_interest';
    subject = `Quick question on ${founder.sector} at ${founder.company}`;

    bodyLines = [
      `Hi ${firstName},`,
      '',
      `${intro} I have a strong interest in ${overlaps.sharedInterest} and really admire what ${founder.company} is building in ${founder.city}.`,
      experienceLine,
      `Would you be open to a brief 10-minute chat on how a student with my background could add value to your team?`,
      '',
      `Best,\n${user.name}`,
    ];
  } else {
    templateUsed = 'generic';
    subject = `Student inquiry — ${founder.company}`;

    bodyLines = [
      `Hi ${firstName},`,
      '',
      `${intro} I have been following ${founder.company}'s work in ${founder.sector} (${founder.city}).`,
      experienceLine,
      `Could I have 10 minutes of your time this week to learn about your team and any upcoming opportunities?`,
      '',
      `Best,\n${user.name}`,
    ];
  }

  const body = bodyLines
    .filter((line, index, arr) => {
      // Collapse consecutive blank lines caused by optional empty experienceLine
      if (line === '' && arr[index - 1] === '') return false;
      return line !== '' || index === 1 || index === arr.length - 2;
    })
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return {
    subject,
    body,
    templateUsed,
    wordCount: countWords(body),
    reasons: match.reasons,
  };
}

module.exports = { generateColdEmail, countWords };
