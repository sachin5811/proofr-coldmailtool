import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchOutreach, updateOutreachStatus } from '../api';
import { useUser } from '../context/UserContext';
import Stepper from '../components/Stepper';
import StatusBadge from '../components/StatusBadge';

const DEFAULT_STATUSES = ['Drafted', 'Sent', 'Replied', 'Follow-up', 'No response'];

// Formats an ISO date string into a concise readable Indian/local date
function formatDate(dateString) {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

// Step 5: Displays every drafted/sent outreach entry with an interactive status dropdown
export default function TrackerPage() {
  const { userId } = useUser();
  const [items, setItems] = useState([]);
  const [statuses, setStatuses] = useState(DEFAULT_STATUSES);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [updatingId, setUpdatingId] = useState('');

  // Sets page title and fetches outreach history for the active student
  useEffect(() => {
    document.title = 'Step 5: Track Outreach | ReachOut';
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorMsg('');

    fetchOutreach(userId)
      .then((data) => {
        if (!active) return;
        setItems(data.outreach || []);
        if (Array.isArray(data.statuses) && data.statuses.length > 0) {
          setStatuses(data.statuses);
        }
      })
      .catch((err) => {
        if (active) setErrorMsg(err.response?.data?.error || 'Could not load outreach history.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  // Updates an outreach row's status in MongoDB and refreshes local table state
  async function handleStatusChange(outreachId, nextStatus) {
    setUpdatingId(outreachId);
    setErrorMsg('');

    try {
      const updated = await updateOutreachStatus(outreachId, nextStatus);
      setItems((prev) => prev.map((row) => (row._id === outreachId ? updated : row)));
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Could not update status.');
    } finally {
      setUpdatingId('');
    }
  }

  return (
    <div className="page-shell">
      <Stepper currentStep={5} />

      <div className="page-header">
        <div>
          <h1>Track Outreach</h1>
          <p className="subtitle">
            Keep track of every founder you drafted or test-sent an email to.
          </p>
        </div>
        <Link to="/matches" className="btn btn-secondary">
          Find More Founders
        </Link>
      </div>

      {errorMsg && (
        <div className="alert alert-error" role="alert">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="card loading-state">Loading your outreach tracker…</div>
      ) : items.length === 0 ? (
        <div className="card empty-state">
          <h2>No outreach logged yet</h2>
          <p>Pick a founder from Step 2 and generate or send a test email first.</p>
          <Link to={userId ? '/matches' : '/'} className="btn btn-primary">
            {userId ? 'Browse Matches' : 'Start at Step 1'}
          </Link>
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="outreach-table-caption"
          className="card table-wrapper"
        >
          <table className="outreach-table">
            <caption id="outreach-table-caption">
              Outreach emails drafted and test-sent ({items.length})
            </caption>
            <thead>
              <tr>
                <th scope="col">Founder &amp; Company</th>
                <th scope="col">Subject</th>
                <th scope="col">Target Guess</th>
                <th scope="col">Date</th>
                <th scope="col">Status</th>
                <th scope="col">Update Status</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => {
                const founder = row.founderId || {};
                const displayDate = formatDate(row.sentAt || row.updatedAt);

                return (
                  <tr key={row._id}>
                    <th scope="row">
                      <Link to={`/founder/${founder._id || ''}`} className="table-founder-link">
                        {founder.name || 'Founder'}
                      </Link>
                      <div className="table-sub">
                        {founder.company || 'Startup'} · {founder.sector || ''}
                      </div>
                    </th>
                    <td>
                      <div className="table-subject">{row.subject}</div>
                      {row.previewUrl && (
                        <a
                          href={row.previewUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="preview-link"
                        >
                          Ethereal preview ↗
                        </a>
                      )}
                    </td>
                    <td>
                      {row.guessedFounderEmail ? (
                        <div>
                          <code>{row.guessedFounderEmail}</code>
                          <div className="table-sub">unverified pattern guess</div>
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>{displayDate}</td>
                    <td>
                      <StatusBadge status={row.status} />
                    </td>
                    <td>
                      <select
                        aria-label={`Update status for ${founder.name || 'founder'}`}
                        value={row.status}
                        disabled={updatingId === row._id}
                        onChange={(e) => handleStatusChange(row._id, e.target.value)}
                      >
                        {statuses.map((statusOption) => (
                          <option key={statusOption} value={statusOption}>
                            {statusOption}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
