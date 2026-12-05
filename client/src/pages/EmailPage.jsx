import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchFounder, generateEmailDraft, sendTestEmail } from '../api';
import { useUser } from '../context/UserContext';
import Stepper from '../components/Stepper';
import EmailEditor from '../components/EmailEditor';

// Step 4: Generates a template-based cold email from real overlaps and sends safely to user's own email
export default function EmailPage() {
  const { id } = useParams();
  const { userId, user, selectFounder } = useUser();

  const [founder, setFounder] = useState(null);
  const [outreachId, setOutreachId] = useState('');
  const [templateUsed, setTemplateUsed] = useState('');
  const [reasons, setReasons] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [guessedFounderEmail, setGuessedFounderEmail] = useState('');

  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [sendResult, setSendResult] = useState(null);

  // Loads founder details and generates a fresh overlap-driven draft
  useEffect(() => {
    document.title = 'Step 4: Review & Send | ReachOut';
  }, []);

  useEffect(() => {
    if (!id || !userId) {
      setLoading(false);
      return;
    }

    selectFounder(id);
    let active = true;
    setLoading(true);
    setErrorMsg('');
    setSendResult(null);

    Promise.all([fetchFounder(id, userId), generateEmailDraft(userId, id)])
      .then(([founderRes, draftRes]) => {
        if (!active) return;
        setFounder(founderRes.founder);
        setOutreachId(draftRes.outreachId || '');
        setSubject(draftRes.draft.subject);
        setBody(draftRes.draft.body);
        setTemplateUsed(draftRes.draft.templateUsed);
        setReasons(draftRes.draft.reasons || []);
        const list = draftRes.emailFinder?.candidates || [];
        setCandidates(list);
        setGuessedFounderEmail(list[0]?.email || '');
      })
      .catch((err) => {
        if (active) setErrorMsg(err.response?.data?.error || 'Could not generate email draft.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, userId]);

  // Sends the edited email strictly to the student's own test address
  async function handleSend() {
    setSending(true);
    setErrorMsg('');

    try {
      const result = await sendTestEmail({
        userId,
        founderId: id,
        outreachId,
        subject,
        body,
        guessedFounderEmail,
      });
      setSendResult(result);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Failed to send test email.');
    } finally {
      setSending(false);
    }
  }

  const recipientNotice = user?.email
    ? `Emails are never sent to founders. Clicking Send delivers a test copy ONLY to your own email (${user.email}) via Ethereal/configured SMTP.`
    : 'Emails are never sent to founders. Clicking Send delivers ONLY to an Ethereal test inbox (or MY_TEST_EMAIL in server .env).';

  return (
    <div className="page-shell">
      <Stepper currentStep={4} />

      <div className="page-header">
        <div>
          <h1>Review & Send</h1>
          {founder && (
            <p className="subtitle">
              Draft for <strong>{founder.name}</strong> ({founder.role} at {founder.company})
            </p>
          )}
        </div>
        <Link to={`/founder/${id}`} className="btn btn-secondary">
          ← Back to Profile
        </Link>
      </div>

      {!userId ? (
        <div className="card empty-state">
          <h2>Profile needed</h2>
          <p>Complete Step 1 first so we can personalize your email draft.</p>
          <Link to="/" className="btn btn-primary">
            Go to Step 1
          </Link>
        </div>
      ) : loading ? (
        <div className="card loading-state">Drafting personalized email from verified overlaps…</div>
      ) : (
        <div className="detail-stack">
          {errorMsg && (
            <div className="alert alert-error" role="alert">
              {errorMsg}
            </div>
          )}

          {sendResult && (
            <div className="alert alert-success" role="status">
              <p>
                <strong>{sendResult.message}</strong>
              </p>
              {sendResult.previewUrl && (
                <p>
                  View your Ethereal test message:{' '}
                  <a href={sendResult.previewUrl} target="_blank" rel="noreferrer">
                    Open Ethereal Preview ↗
                  </a>
                </p>
              )}
              <div className="inline-actions">
                <Link to="/tracker" className="btn btn-primary">
                  Go to Step 5: Track Outreach →
                </Link>
              </div>
            </div>
          )}

          <section className="card meta-card" aria-label="Template and pattern metadata">
            <p>
              <strong>Template picked:</strong> <code>{templateUsed}</code>
            </p>
            {reasons.length > 0 && (
              <p>
                <strong>Facts used:</strong> {reasons.join(' · ')}
              </p>
            )}
            {candidates.length > 0 && (
              <div className="field">
                <label htmlFor="guess-select">
                  Target Pattern Guess (for tracker reference only — unverified pattern guess)
                </label>
                <select
                  id="guess-select"
                  value={guessedFounderEmail}
                  onChange={(e) => setGuessedFounderEmail(e.target.value)}
                >
                  {candidates.map((c) => (
                    <option key={c.email} value={c.email}>
                      {c.email} ({c.label})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </section>

          <EmailEditor
            subject={subject}
            body={body}
            onSubjectChange={setSubject}
            onBodyChange={setBody}
            onSend={handleSend}
            sending={sending}
            recipientNotice={recipientNotice}
          />
        </div>
      )}
    </div>
  );
}
