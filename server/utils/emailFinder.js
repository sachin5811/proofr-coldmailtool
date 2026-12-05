const dns = require('dns').promises;

// Generates common corporate email pattern guesses from a founder's name and company domain
function generateEmailCandidates(founderName, domain) {
  const cleanDomain = String(domain || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0];

  const parts = String(founderName || '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (!cleanDomain || parts.length === 0) {
    return [];
  }

  const first = parts[0];
  const last = parts.length > 1 ? parts[parts.length - 1] : '';
  const firstInitial = first[0];

  const rawPatterns = [{ email: `${first}@${cleanDomain}`, pattern: 'first@domain' }];

  if (last) {
    rawPatterns.push(
      { email: `${first}.${last}@${cleanDomain}`, pattern: 'first.last@domain' },
      { email: `${firstInitial}.${last}@${cleanDomain}`, pattern: 'f.last@domain' }
    );
  }

  return rawPatterns.map((item) => ({
    ...item,
    label: 'unverified pattern guess',
  }));
}

// Checks whether a domain has valid MX mail-server records using Node's built-in dns.resolveMx
async function checkDomainMx(domain) {
  const cleanDomain = String(domain || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0];

  if (!cleanDomain) {
    return { hasMx: false, mxRecords: [], mxStatusNote: 'No domain provided' };
  }

  // Timeout guard keeps DNS lookup snappy if the machine is offline
  const timeoutPromise = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('DNS lookup timed out')), 2500)
  );

  try {
    const records = await Promise.race([dns.resolveMx(cleanDomain), timeoutPromise]);
    const sorted = (records || [])
      .sort((a, b) => a.priority - b.priority)
      .map((r) => r.exchange);

    return {
      hasMx: sorted.length > 0,
      mxRecords: sorted,
      mxStatusNote:
        sorted.length > 0
          ? `Domain accepts mail (MX found: ${sorted[0]})`
          : 'No MX records found for domain',
    };
  } catch (err) {
    return {
      hasMx: false,
      mxRecords: [],
      mxStatusNote: `MX check unavailable (${err.code || err.message})`,
    };
  }
}

// Combines email pattern guesses and domain MX validation, clearly labeled as unverified guesses
async function findFounderEmails(founderName, domain) {
  const candidates = generateEmailCandidates(founderName, domain);
  const mxCheck = await checkDomainMx(domain);

  return {
    domain,
    ...mxCheck,
    candidates,
  };
}

module.exports = {
  generateEmailCandidates,
  checkDomainMx,
  findFounderEmails,
};
