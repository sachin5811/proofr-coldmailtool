import { Link } from 'react-router-dom';

// Displays a single ranked founder match card with score, role, company, and one-line reason
export default function FounderCard({ match, onSelect }) {
  const { founder, score, summaryReason } = match;

  // Picks a readable score tier badge class based on numeric score
  function getScoreClass(value) {
    if (value >= 65) return 'score-high';
    if (value >= 35) return 'score-mid';
    return 'score-low';
  }

  return (
    <article className="card founder-card">
      <div className="founder-card-top">
        <div>
          <h2 className="founder-name">{founder.name}</h2>
          <p className="founder-role">
            {founder.role} at <strong>{founder.company}</strong>
          </p>
        </div>
        <span className={`score-pill ${getScoreClass(score)}`} aria-label={`Match score ${score} out of 100`}>
          {score}/100
        </span>
      </div>

      <p className="founder-meta">
        <span className="sector-tag">{founder.sector}</span>
        <span>{founder.city}</span>
      </p>

      <p className="founder-reason">{summaryReason}</p>

      <div className="founder-card-footer">
        <Link
          to={`/founder/${founder._id}`}
          className="btn btn-primary"
          onClick={() => onSelect && onSelect(founder._id)}
        >
          View Profile
        </Link>
      </div>
    </article>
  );
}
