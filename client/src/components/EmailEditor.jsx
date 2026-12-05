// Counts words live in the email body so students stay under the 120-word cold-email cap
function countWords(text) {
  return String(text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

// Editable subject and body form used on Step 4 before sending a safe test email
export default function EmailEditor({
  subject,
  body,
  onSubjectChange,
  onBodyChange,
  onSend,
  sending,
  recipientNotice,
}) {
  const wordCount = countWords(body);
  const overLimit = wordCount > 120;

  // Submits the edited subject and body to the parent send handler
  function handleSubmit(e) {
    e.preventDefault();
    onSend();
  }

  return (
    <form className="card email-editor" onSubmit={handleSubmit}>
      <div className="safety-banner" role="note">
        <strong>Safe test delivery:</strong> {recipientNotice}
      </div>

      <div className="field">
        <label htmlFor="email-subject">
          Subject <span aria-hidden="true">*</span>
        </label>
        <input
          id="email-subject"
          name="subject"
          type="text"
          required
          value={subject}
          onChange={(e) => onSubjectChange(e.target.value)}
        />
      </div>

      <div className="field">
        <div className="label-row">
          <label htmlFor="email-body">
            Email Body <span aria-hidden="true">*</span>
          </label>
          <span className={`word-count ${overLimit ? 'is-over' : ''}`}>
            {wordCount} / 120 words
          </span>
        </div>
        <textarea
          id="email-body"
          name="body"
          rows={9}
          required
          aria-describedby="email-body-hint"
          value={body}
          onChange={(e) => onBodyChange(e.target.value)}
        />
        <span id="email-body-hint" className="hint">
          Keep it short, factual, and limited to one clear ask.
        </span>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={sending}>
          {sending ? 'Sending test email…' : 'Send Test Email to Myself'}
        </button>
      </div>
    </form>
  );
}
