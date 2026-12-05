import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchMatches } from '../api';
import { useUser } from '../context/UserContext';
import Stepper from '../components/Stepper';
import FounderCard from '../components/FounderCard';

const SECTOR_FILTERS = ['All', 'fintech', 'AI', 'devtools', 'SaaS', 'edtech', 'healthtech'];

// Step 2: Displays the top 20 startup founders ranked by weighted overlap score
export default function MatchesPage() {
  const { userId, selectFounder } = useUser();
  const [matches, setMatches] = useState([]);
  const [sectorFilter, setSectorFilter] = useState('All');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Sets page title and loads ranked matches for the saved userId
  useEffect(() => {
    document.title = 'Step 2: Find Founders | ReachOut';
  }, []);

  useEffect(() => {
    if (!userId) return;

    let active = true;
    setLoading(true);
    setErrorMsg('');

    fetchMatches(userId)
      .then((data) => {
        if (active) setMatches(data.matches || []);
      })
      .catch((err) => {
        if (active) setErrorMsg(err.response?.data?.error || 'Could not load founder matches.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const visibleMatches =
    sectorFilter === 'All'
      ? matches
      : matches.filter((m) => m.founder.sector.toLowerCase() === sectorFilter.toLowerCase());

  return (
    <div className="page-shell">
      <Stepper currentStep={2} />

      <div className="page-header">
        <div>
          <h1>Find the Right People</h1>
          <p className="subtitle">
            Top 20 founders ranked by skill overlap (40), sector interest (25), role fit (20), and
            college/city (15).
          </p>
        </div>
        <Link to="/" className="btn btn-secondary">
          Edit Background
        </Link>
      </div>

      {!userId ? (
        <div className="card empty-state">
          <h2>Complete Step 1 first</h2>
          <p>Add your student background so ReachOut can score and rank startup founders.</p>
          <Link to="/" className="btn btn-primary">
            Go to Step 1
          </Link>
        </div>
      ) : (
        <>
          <div className="filter-bar" role="group" aria-label="Filter by sector">
            {SECTOR_FILTERS.map((sector) => (
              <button
                key={sector}
                type="button"
                className={`filter-pill ${sectorFilter === sector ? 'is-selected' : ''}`}
                aria-pressed={sectorFilter === sector}
                onClick={() => setSectorFilter(sector)}
              >
                {sector}
              </button>
            ))}
          </div>

          {loading && <div className="card loading-state">Scoring founders against your profile…</div>}
          {errorMsg && (
            <div className="alert alert-error" role="alert">
              {errorMsg}
            </div>
          )}

          {!loading && !errorMsg && visibleMatches.length === 0 && (
            <div className="card empty-state">
              <h2>No founders in this filter</h2>
              <p>Try selecting "All" sectors or adding more skills on Step 1.</p>
            </div>
          )}

          {!loading && visibleMatches.length > 0 && (
            <div className="founder-grid">
              {visibleMatches.map((match) => (
                <FounderCard
                  key={match.founder._id}
                  match={match}
                  onSelect={(id) => selectFounder(id)}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
