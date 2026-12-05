// Normalizes a string array to trimmed lowercase values for reliable comparison
function normalizeList(items = []) {
  return (items || [])
    .map((item) => String(item || '').trim())
    .filter(Boolean);
}

// Computes weighted overlap (max 40) between user skills and founder tech tags/description
function scoreSkillsOverlap(userSkills, founder) {
  const cleanUserSkills = normalizeList(userSkills);
  const founderTags = normalizeList(founder.tags);
  const founderText = `${founderTags.join(' ')} ${founder.description || ''}`.toLowerCase();

  const sharedSkills = cleanUserSkills.filter((skill) => {
    const lowerSkill = skill.toLowerCase();
    return (
      founderTags.some((tag) => tag.toLowerCase() === lowerSkill) ||
      founderText.includes(lowerSkill)
    );
  });

  if (sharedSkills.length === 0) {
    return { score: 0, sharedSkills: [], reason: null };
  }

  // 3 or more overlapping skills earn the full 40 points
  const denominator = Math.max(1, Math.min(cleanUserSkills.length, 3));
  const score = Math.min(40, Math.round((sharedSkills.length / denominator) * 40));

  const reason = `Both work with ${sharedSkills.slice(0, 3).join(', ')}`;
  return { score, sharedSkills, reason };
}

// Computes weighted overlap (max 25) between user interests and founder sector/tags
function scoreInterestOverlap(userInterests, founder) {
  const cleanInterests = normalizeList(userInterests);
  const sector = (founder.sector || '').trim();
  const sectorLower = sector.toLowerCase();
  const searchable = `${sector} ${(founder.tags || []).join(' ')} ${
    founder.description || ''
  }`.toLowerCase();

  const matchedInterests = cleanInterests.filter((interest) => {
    const lower = interest.toLowerCase();
    return sectorLower === lower || searchable.includes(lower);
  });

  if (matchedInterests.length === 0) {
    return { score: 0, sharedInterest: null, reason: null };
  }

  const sectorMatch = matchedInterests.some(
    (interest) => interest.toLowerCase() === sectorLower
  );
  const score = sectorMatch ? 25 : Math.min(25, matchedInterests.length * 15);
  const primaryInterest = matchedInterests[0];

  const reason = sectorMatch
    ? `Company is in ${sector}, matching your interest in ${primaryInterest}`
    : `Startup focus aligns with your interest in ${primaryInterest}`;

  return { score, sharedInterest: primaryInterest, reason };
}

// Computes weighted overlap (max 15) for shared college in background notes or shared city
function scoreCollegeAndCity(user, founder) {
  const userCollege = (user.college || '').trim();
  const userCity = (user.city || '').trim();
  const founderCity = (founder.city || '').trim();
  const background = (founder.backgroundNote || '').toLowerCase();

  let score = 0;
  let sharedCollege = null;
  let sharedCity = null;
  const reasons = [];

  if (userCollege.length >= 2 && background.includes(userCollege.toLowerCase())) {
    score += 15;
    sharedCollege = userCollege;
    reasons.push(`Both share a ${userCollege} connection`);
  }

  if (userCity && founderCity && userCity.toLowerCase() === founderCity.toLowerCase()) {
    score += score === 0 ? 12 : 0;
    sharedCity = founderCity;
    reasons.push(`Both are based in ${founderCity}`);
  }

  return {
    score: Math.min(15, score),
    sharedCollege,
    sharedCity,
    reasons,
  };
}

// Computes weighted role fit (max 20) between the student's target role and founder role/company
function scoreRoleFit(targetRole, founder) {
  const roleText = (targetRole || '').trim();
  if (!roleText) {
    return { score: 0, roleFitNote: null, reason: null };
  }

  const lowerTarget = roleText.toLowerCase();
  const founderRole = (founder.role || '').toLowerCase();
  const founderTags = (founder.tags || []).join(' ').toLowerCase();
  const sector = (founder.sector || '').toLowerCase();

  const isTechTarget = /(engineer|developer|sde|backend|frontend|full|stack|software|devops|mobile)/.test(
    lowerTarget
  );
  const isAiTarget = /(ai|ml|machine learning|data|nlp|research)/.test(lowerTarget);
  const isProductTarget = /(product|pm|design|ui|ux)/.test(lowerTarget);
  const isGrowthTarget = /(growth|marketing|sales|ops|operations|business|analyst)/.test(
    lowerTarget
  );

  const isTechFounder = /(cto|tech|engineering|architect)/.test(founderRole);
  const isProductFounder = /(product|cpo|design)/.test(founderRole);
  const isCeoOrCoFounder = /(ceo|founder|co-founder)/.test(founderRole);

  let score = 0;
  let roleFitNote = null;

  if (isAiTarget && (sector === 'ai' || founderTags.includes('ai') || founderTags.includes('ml'))) {
    score = 20;
    roleFitNote = `${roleText} aligns with ${founder.company}'s AI/ML focus`;
  } else if (isTechTarget && isTechFounder) {
    score = 20;
    roleFitNote = `${roleText} fits ${founder.name}'s ${founder.role} background`;
  } else if (isProductTarget && (isProductFounder || isCeoOrCoFounder)) {
    score = 18;
    roleFitNote = `${roleText} aligns with ${founder.role} leadership`;
  } else if (isGrowthTarget && isCeoOrCoFounder) {
    score = 16;
    roleFitNote = `${roleText} fits early/growth-stage founder priorities`;
  } else if (isTechTarget && isCeoOrCoFounder) {
    score = 12;
    roleFitNote = `${roleText} matches a tech-led ${founder.sector} startup`;
  }

  return {
    score,
    roleFitNote,
    reason: roleFitNote,
  };
}

// Scores a single founder from 0 to 100 against a student profile and returns human-readable reasons
function scoreFounderForUser(user, founder) {
  const skillsPart = scoreSkillsOverlap(user.skills, founder);
  const interestPart = scoreInterestOverlap(user.interests, founder);
  const locationPart = scoreCollegeAndCity(user, founder);
  const rolePart = scoreRoleFit(user.targetRole, founder);

  const totalScore = Math.min(
    100,
    skillsPart.score + interestPart.score + locationPart.score + rolePart.score
  );

  const reasons = [
    skillsPart.reason,
    interestPart.reason,
    ...locationPart.reasons,
    rolePart.reason,
  ].filter(Boolean);

  if (reasons.length === 0) {
    reasons.push(`Active ${founder.sector} startup based in ${founder.city}`);
  }

  return {
    founder,
    score: totalScore,
    reasons,
    summaryReason: reasons.slice(0, 2).join('; '),
    overlaps: {
      sharedSkills: skillsPart.sharedSkills,
      sharedInterest: interestPart.sharedInterest,
      sharedCollege: locationPart.sharedCollege,
      sharedCity: locationPart.sharedCity,
      roleFitNote: rolePart.roleFitNote,
    },
  };
}

// Scores all founders for a user, sorts descending by score, and returns the top 20 matches
function rankFoundersForUser(user, founders) {
  return founders
    .map((founder) => scoreFounderForUser(user, founder))
    .sort((a, b) => b.score - a.score)
    .slice(0, 20);
}

module.exports = {
  scoreFounderForUser,
  rankFoundersForUser,
};
