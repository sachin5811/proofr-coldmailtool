const pdfParse = require('pdf-parse');

// Extracts plain text from an uploaded PDF buffer using pdf-parse so skills can be matched locally
async function parseCvBuffer(buffer) {
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new Error('Uploaded CV file is empty or invalid.');
  }

  const result = await pdfParse(buffer);
  const cleanText = (result.text || '').replace(/\s+/g, ' ').trim();

  if (!cleanText) {
    throw new Error('Could not extract readable text from this PDF.');
  }

  return cleanText;
}

module.exports = { parseCvBuffer };
