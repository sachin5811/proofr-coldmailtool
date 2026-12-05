import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { saveProfile, uploadCv } from '../api';
import { useUser } from '../context/UserContext';
import Stepper from '../components/Stepper';
import SkillChips from '../components/SkillChips';

// Step 1: Lets the student upload a PDF CV for keyword extraction or fill/edit their profile
export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, userId, saveSessionUser, clearSession } = useUser();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [college, setCollege] = useState('');
  const [city, setCity] = useState('');
  const [targetRole, setTargetRole] = useState('');
  const [pastExperience, setPastExperience] = useState('');
  const [skills, setSkills] = useState([]);
  const [interests, setInterests] = useState([]);
  const [cvTextPreview, setCvTextPreview] = useState('');

  const [uploadingCv, setUploadingCv] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Sets page title for SPA accessibility and loads saved user values when returning to Step 1
  useEffect(() => {
    document.title = 'Step 1: Add Background | ReachOut';
  }, []);

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setEmail(user.email || '');
    setCollege(user.college || '');
    setCity(user.city || '');
    setTargetRole(user.targetRole || '');
    setPastExperience(user.pastExperience || '');
    setSkills(Array.isArray(user.skills) ? user.skills : []);
    setInterests(Array.isArray(user.interests) ? user.interests : []);
    setCvTextPreview(user.cvTextPreview || '');
  }, [user]);

  // Uploads a PDF CV and merges extracted skills/interests into editable chips
  async function handleCvChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingCv(true);
    setErrorMsg('');
    setStatusMsg('');

    try {
      const result = await uploadCv(file);
      setCvTextPreview(result.cvTextPreview || '');
      setSkills((prev) => Array.from(new Set([...prev, ...(result.skills || [])])));
      setInterests((prev) => Array.from(new Set([...prev, ...(result.interests || [])])));
      setStatusMsg(
        `Extracted ${result.skills.length} skills and ${result.interests.length} interests from your CV. Review or edit the chips below.`
      );
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Could not read that PDF file.');
    } finally {
      setUploadingCv(false);
    }
  }

  // Validates and saves the student profile to MongoDB, then advances to Step 2
  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');

    try {
      const saved = await saveProfile({
        userId: userId || undefined,
        name,
        email,
        college,
        city,
        targetRole,
        pastExperience,
        skills,
        interests,
        cvTextPreview,
      });
      saveSessionUser(saved);
      navigate('/matches');
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Failed to save your profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page-shell">
      <Stepper currentStep={1} />

      <div className="page-header">
        <div>
          <h1>Add Your Background</h1>
          <p className="subtitle">
            Upload a PDF CV to extract skills locally, or fill in your details directly.
          </p>
        </div>
        {userId && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => {
              clearSession();
              setName('');
              setEmail('');
              setCollege('');
              setCity('');
              setTargetRole('');
              setPastExperience('');
              setSkills([]);
              setInterests([]);
              setCvTextPreview('');
              setStatusMsg('Started a fresh student profile.');
            }}
          >
            Start Fresh
          </button>
        )}
      </div>

      <section className="card upload-box" aria-labelledby="cv-upload-heading">
        <h2 id="cv-upload-heading">Optional: Extract from PDF CV</h2>
        <p className="hint">
          Uses local keyword matching (no AI API). Extracted skills appear as editable chips below.
        </p>
        <div className="field">
          <label htmlFor="cv-file">Upload CV (PDF, max 5 MB)</label>
          <input
            id="cv-file"
            name="cv"
            type="file"
            accept="application/pdf"
            onChange={handleCvChange}
            disabled={uploadingCv}
          />
        </div>
        {uploadingCv && <p className="status-note">Parsing PDF and matching keywords…</p>}
        {cvTextPreview && (
          <details className="cv-preview">
            <summary>Preview extracted CV text</summary>
            <p>{cvTextPreview}</p>
          </details>
        )}
      </section>

      {statusMsg && (
        <div className="alert alert-success" role="status">
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="alert alert-error" role="alert">
          {errorMsg}
        </div>
      )}

      <form className="card profile-form" onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="student-name">
              Full Name <span aria-hidden="true">*</span>
            </label>
            <input
              id="student-name"
              name="name"
              type="text"
              required
              autoComplete="name"
              placeholder="e.g., Sachin Kumar"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="student-email">Your Own Email (for safe test sends)</label>
            <span id="email-hint" className="hint">
              Test emails only go to this address or Ethereal, never to real founders.
            </span>
            <input
              id="student-email"
              name="email"
              type="email"
              autoComplete="email"
              aria-describedby="email-hint"
              placeholder="you@college.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="student-college">College / University</label>
            <input
              id="student-college"
              name="college"
              type="text"
              placeholder="e.g., IIT Delhi, BITS Pilani"
              value={college}
              onChange={(e) => setCollege(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="student-city">City</label>
            <input
              id="student-city"
              name="city"
              type="text"
              placeholder="e.g., Bengaluru, Mumbai, Delhi"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </div>
        </div>

        <div className="field">
          <label htmlFor="student-role">Target Role</label>
          <input
            id="student-role"
            name="targetRole"
            type="text"
            placeholder="e.g., Backend Engineer Intern, Product Analyst, AI Engineer"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="student-exp">Past Experience / Projects (1 short line)</label>
          <textarea
            id="student-exp"
            name="pastExperience"
            rows={2}
            placeholder="e.g., Built a payment webhook service in Node.js during a summer internship"
            value={pastExperience}
            onChange={(e) => setPastExperience(e.target.value)}
          />
        </div>

        <SkillChips
          id="skills-input"
          label="Skills & Tech Stack"
          hint="Add technologies you build with (e.g., React, Node.js, Python, FastAPI)."
          items={skills}
          onChange={setSkills}
          placeholder="Type a skill and press Enter"
        />

        <SkillChips
          id="interests-input"
          label="Sector & Domain Interests"
          hint="Add startup areas you care about (e.g., fintech, AI, devtools, edtech, SaaS)."
          items={interests}
          onChange={setInterests}
          placeholder="Type an interest and press Enter"
        />

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving profile…' : 'Save & Find Matching Founders →'}
          </button>
        </div>
      </form>
    </div>
  );
}
