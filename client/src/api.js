import axios from 'axios';

// Normalizes VITE_API_URL so both https://host and https://host/api work cleanly
function resolveApiBaseUrl() {
  const raw = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (!raw) return '/api';
  return raw.endsWith('/api') ? raw : `${raw}/api`;
}

// Shared Axios instance pointing to the backend API (proxied by Vite in dev)
const api = axios.create({
  baseURL: resolveApiBaseUrl(),
});

// Uploads a PDF CV file and returns extracted skills, interests, and text preview
export async function uploadCv(file) {
  const formData = new FormData();
  formData.append('cv', file);
  const { data } = await api.post('/profile/upload-cv', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

// Saves or updates the student profile in MongoDB
export async function saveProfile(profileData) {
  const { data } = await api.post('/profile', profileData);
  return data.user;
}

// Loads an existing student profile by userId
export async function fetchProfile(userId) {
  const { data } = await api.get(`/profile/${userId}`);
  return data.user;
}

// Fetches the top 20 ranked startup founder matches for a student
export async function fetchMatches(userId) {
  const { data } = await api.get(`/matches/${userId}`);
  return data;
}

// Fetches full details, match reasons, and unverified email guesses for one founder
export async function fetchFounder(founderId, userId) {
  const { data } = await api.get(`/founders/${founderId}`, {
    params: userId ? { userId } : {},
  });
  return data;
}

// Generates a personalized email draft from verified student-founder overlaps
export async function generateEmailDraft(userId, founderId) {
  const { data } = await api.post('/emails/draft', { userId, founderId });
  return data;
}

// Sends the edited email strictly to the student's own test address
export async function sendTestEmail(payload) {
  const { data } = await api.post('/emails/send', payload);
  return data;
}

// Lists all outreach records for the tracker table
export async function fetchOutreach(userId) {
  const { data } = await api.get('/outreach', {
    params: userId ? { userId } : {},
  });
  return data;
}

// Updates the status of a tracked outreach item
export async function updateOutreachStatus(outreachId, status) {
  const { data } = await api.patch(`/outreach/${outreachId}`, { status });
  return data.outreach;
}

export default api;
