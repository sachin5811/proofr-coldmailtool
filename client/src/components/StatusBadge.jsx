// Maps each outreach status to a distinct accessible CSS tone and icon prefix
const STATUS_STYLES = {
  Drafted: { className: 'badge-drafted', icon: '○' },
  Sent: { className: 'badge-sent', icon: '↗' },
  Replied: { className: 'badge-replied', icon: '✓' },
  'Follow-up': { className: 'badge-followup', icon: '↻' },
  'No response': { className: 'badge-noresponse', icon: '–' },
};

// Renders an accessible color + symbol status badge for the outreach tracker
export default function StatusBadge({ status }) {
  const config = STATUS_STYLES[status] || STATUS_STYLES.Drafted;

  return (
    <span className={`status-badge ${config.className}`}>
      <span aria-hidden="true">{config.icon}</span>
      <span>{status}</span>
    </span>
  );
}
