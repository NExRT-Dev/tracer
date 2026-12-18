import { useState } from 'react';
import { buildBackendDomainEntry } from '../utils/domainValidation.js';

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

    const { server, error } = buildBackendDomainEntry(
      { url: urlInput, label: nameInput },
      existingServers
    );

    if (error) {
      setErrorMessage(error);
      return;
    }

    setErrorMessage('');
    setUrlInput('');
    setNameInput('');
    onAddDomain(server);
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
        Public domains on ports 80/443 only (localhost and private IPs are
        blocked by the backend probe API). Add domains, then click{' '}
        <strong>Run test</strong> above.
      </p>
    </section>
  );
}
