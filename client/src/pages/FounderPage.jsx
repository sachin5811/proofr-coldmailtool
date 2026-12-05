import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchFounder } from '../api';
import { useUser } from '../context/UserContext';
import Stepper from '../components/Stepper';

// Step 3: Displays full details for one founder, match breakdown, and unverified email guesses
export default function FounderPage() {
  const { id } = useParams();
  const { userId, selectFounder } = useUser();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Loads founder profile, match reasons, and MX-checked pattern guesses
  useEffect(() => {
    document.title = 'Step 3: Founder Profile | ReachOut';
  }, []);

  useEffect(() => {
    if (!id) return;
    selectFounder(id);

    let active = true;
    setLoading(true);
    setErrorMsg('');

    fetchFounder(id, userId)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setErrorMsg(err.response?.data?.error || 'Could not load founder profile.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, userId]);

  const founder = data?.founder;
  const match = data?.match;
  const emailFinder = data?.emailFinder;

  return (
    <div className="page-shell">
      <Stepper currentStep={3} />

      <div className="page-header">
        <div>
          <h1>{founder ? founder.name : 'Founder Profile'}</h1>
          {founder && (
            <p className="subtitle">
              {founder.role} at <strong>{founder.company}</strong> · {founder.city}
            </p>
          )}
        </div>
        <Link to="/matches" className="btn btn-secondary">
          ← Back to Matches
        </Link>
      </div>

      {loading && <div className="card loading-state">Loading founder details and MX check…</div>}
      {errorMsg && (
        <div className="alert alert-error" role="alert">
          {errorMsg}
        </div>
      )}

      {!loading && founder && (
        <div className="detail-stack">
          <section className="card detail-card" aria-labelledby="company-overview">
            <div className="detail-top">
              <div>
                <span className="sector-tag">{founder.sector}</span>
                <span className="domain-tag">{founder.domain}</span>
              </div>
              {match && (
                <span className="score-pill score-high">Match Score: {match.score}/100</span>
              )}
            </div>

            <h2 id="company-overview">About {founder.company}</h2>
            <p>{founder.description}</p>

            <h3>Background Note</h3>
            <p>{founder.backgroundNote}</p>

            <h3>Tech & Focus Tags</h3>
            <ul className="chip-list" aria-label="Founder tags">
              {(founder.tags || []).map((tag) => (
                <li key={tag} className="chip chip-readonly">
                  {tag}
                </li>
              ))}
            </ul>
          </section>

          {match && (
            <section className="card detail-card" aria-labelledby="match-reasons-heading">
              <h2 id="match-reasons-heading">Why You Match</h2>
              <ul className="reason-list">
                {match.reasons.map((reason, idx) => (
                  <li key={idx}>{reason}</li>
                ))}
              </ul>
            </section>
          )}

          {emailFinder && (
            <section className="card detail-card" aria-labelledby="email-finder-heading">
              <h2 id="email-finder-heading">Email Pattern Guesses (Practice Only)</h2>
              <p className="hint">{emailFinder.mxStatusNote}</p>
              <ul className="guess-list">
                {emailFinder.candidates.map((item) => (
                  <li key={item.email} className="guess-item">
                    <code>{item.email}</code>
                    <span className="guess-badge">{item.label}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="form-actions">
            <Link to={`/email/${founder._id}`} className="btn btn-primary">
              Generate & Review Cold Email →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
