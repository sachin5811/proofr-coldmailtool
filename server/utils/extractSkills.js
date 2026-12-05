// Built-in keyword lists so CV skill and interest extraction works offline without an LLM
const SKILL_KEYWORDS = [
  'JavaScript',
  'TypeScript',
  'React',
  'Next.js',
  'Node.js',
  'Express',
  'MongoDB',
  'PostgreSQL',
  'MySQL',
  'SQL',
  'Python',
  'FastAPI',
  'Django',
  'Flask',
  'Java',
  'Spring Boot',
  'Go',
  'Rust',
  'C++',
  'HTML',
  'CSS',
  'Tailwind CSS',
  'Docker',
  'Kubernetes',
  'AWS',
  'GCP',
  'Azure',
  'GraphQL',
  'REST API',
  'Redis',
  'Kafka',
  'PyTorch',
  'TensorFlow',
  'Machine Learning',
  'Data Science',
  'NLP',
  'LLM',
  'Flutter',
  'React Native',
  'Git',
  'CI/CD',
  'Microservices',
  'Figma',
  'Product Management',
  'System Design',
];

const INTEREST_KEYWORDS = [
  'fintech',
  'edtech',
  'devtools',
  'healthtech',
  'AI',
  'SaaS',
  'payments',
  'lending',
  'wealth',
  'banking',
  'developer tools',
  'API',
  'cloud',
  'cybersecurity',
  'analytics',
  'automation',
  'healthcare',
  'diagnostics',
  'education',
  'upskilling',
  'B2B',
  'open source',
  'e-commerce',
  'logistics',
];

// Escapes regex special characters so symbols like C++ and Node.js match accurately
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Checks whether a keyword appears as a standalone term in the input text
function matchesKeyword(lowerText, keyword) {
  const escaped = escapeRegex(keyword.toLowerCase());
  const pattern = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
  return pattern.test(lowerText);
}

// Scans raw CV text against built-in keyword lists and returns deduplicated skills and interests
function extractSkillsAndInterests(rawText) {
  const text = (rawText || '').trim();
  if (!text) {
    return { skills: [], interests: [] };
  }

  const lowerText = text.toLowerCase();

  const skills = SKILL_KEYWORDS.filter((skill) => matchesKeyword(lowerText, skill));
  const interests = INTEREST_KEYWORDS.filter((interest) =>
    matchesKeyword(lowerText, interest)
  );

  return {
    skills: Array.from(new Set(skills)),
    interests: Array.from(new Set(interests)),
  };
}

module.exports = {
  SKILL_KEYWORDS,
  INTEREST_KEYWORDS,
  extractSkillsAndInterests,
};
