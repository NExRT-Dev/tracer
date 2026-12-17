import { useState } from 'react';

function normalizeDomainDisplayUrl(raw) {
  const trimmed = raw.trim();
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)) {
    return trimmed.replace(/\/+$/, '');
  }
  return `https://${trimmed.replace(/\/+$/, '')}`;
}

export default function CustomServerForm({
  existingServers,
  disabled,
  onAddDomain,
}) {
  const [urlInput, setUrlInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  function handleSubmit(event) {
    event.preventDefault();

    const trimmedUrl = urlInput.trim();
    if (!trimmedUrl) {
      setErrorMessage('Please enter a public domain or URL.');
      return;
    }

    if (/\s/.test(trimmedUrl)) {
      setErrorMessage('Domain or URL must not contain spaces.');
      return;
    }

    const displayUrl = normalizeDomainDisplayUrl(trimmedUrl);
    let parsedHost = trimmedUrl;
    try {
      const parsed = new URL(displayUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setErrorMessage('Only http:// and https:// URLs are supported.');
        return;
      }
      parsedHost = parsed.host || trimmedUrl;
    } catch {
      setErrorMessage('Enter a valid domain or URL (e.g. google.com).');
      return;
    }

    const duplicate = existingServers.some(
      (item) => item.url.toLowerCase() === displayUrl.toLowerCase()
    );
    if (duplicate) {
      setErrorMessage('That domain is already in the list.');
      return;
    }

    const cleanLabel = nameInput.trim();
    setErrorMessage('');
    setUrlInput('');
    setNameInput('');

    onAddDomain({
      id: `probe-${displayUrl.toLowerCase()}`,
      name: cleanLabel || parsedHost,
      region: 'Backend Probe',
      url: displayUrl,
      rawInput: trimmedUrl,
      isBackendDomainProbe: true,
    });
  }

  return (
    <section
      className="custom-server-card"
      aria-label="Add public domain to test via backend"
    >
      <div className="card-heading-row">
        <h2 className="card-heading">Add Public Domain to Test</h2>
        <span className="card-subheading">
          Queued locally, probed by Django (<code>POST /api/probe/</code>) when
          you click Run test
        </span>
      </div>

      <form className="custom-server-form" onSubmit={handleSubmit} noValidate>
        <div className="form-field form-field-url">
          <label htmlFor="custom-server-url">Public domain or URL</label>
          <input
            id="custom-server-url"
            type="text"
            value={urlInput}
            onChange={(e) => {
              setUrlInput(e.target.value);
              if (errorMessage) setErrorMessage('');
            }}
            placeholder="e.g. google.com or https://cloudflare.com"
            disabled={disabled}
            autoComplete="off"
          />
        </div>

        <div className="form-field form-field-name">
          <label htmlFor="custom-server-name">Label (optional)</label>
          <input
            id="custom-server-name"
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="e.g. Google"
            disabled={disabled}
            autoComplete="off"
          />
        </div>

        <div className="form-action">
          <button
            type="submit"
            className="btn btn-secondary"
            disabled={disabled}
          >
            + Add domain
          </button>
        </div>
      </form>

      {errorMessage && (
        <p className="form-error" role="alert">
          {errorMessage}
        </p>
      )}

      <p className="form-hint">
        Add one or more public domains, then click <strong>Run test</strong>{' '}
        above. All probing and validation runs on the Django backend.
      </p>
    </section>
  );
}
