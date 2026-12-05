const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Founder = require('../models/Founder');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/reachout';

// Reads seed/startups.json and replaces the Founders collection cleanly so repeated runs are idempotent
async function runSeed() {
  const seedFilePath = path.join(__dirname, 'startups.json');
  const rawJson = fs.readFileSync(seedFilePath, 'utf-8');
  const parsed = JSON.parse(rawJson);
  const startups = Array.isArray(parsed.startups) ? parsed.startups : [];

  if (startups.length === 0) {
    throw new Error('No startups found in seed/startups.json');
  }

  await mongoose.connect(MONGODB_URI);
  console.log(`Connected to MongoDB at ${MONGODB_URI}`);

  await Founder.deleteMany({});
  const inserted = await Founder.insertMany(startups);
  console.log(`Seeded ${inserted.length} startup founders into ReachOut database.`);

  await mongoose.disconnect();
}

runSeed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exit(1);
  });
