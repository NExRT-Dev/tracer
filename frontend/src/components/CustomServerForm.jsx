import { useState } from 'react';
import {
  PROBE_MODE,
  buildCustomServer,
  suggestProbeMode,
} from '../utils/customServer.js';

export default function CustomServerForm({
  existingServers,
  disabled,
  onAddServer,
}) {
  const [urlInput, setUrlInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [probeMode, setProbeMode] = useState(PROBE_MODE.PUBLIC_REACHABILITY);
  const [modeManuallySet, setModeManuallySet] = useState(false);
  const [validationError, setValidationError] = useState('');

  function handleUrlChange(nextUrl) {
    setUrlInput(nextUrl);
    if (validationError) setValidationError('');
    if (!modeManuallySet) {
      setProbeMode(suggestProbeMode(nextUrl));
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    const { server, error } = buildCustomServer(
      { url: urlInput, name: nameInput, probeMode },
      existingServers
    );

    if (error) {
      setValidationError(error);
      return;
    }

    setValidationError('');
    setUrlInput('');
    setNameInput('');
    setProbeMode(PROBE_MODE.PUBLIC_REACHABILITY);
    setModeManuallySet(false);
    onAddServer(server);
  }

  return (
    <section className="custom-server-card" aria-label="Add custom server">
      <div className="card-heading-row">
        <h2 className="card-heading">Add Server or Domain</h2>
        <span className="card-subheading">Session-only test target</span>
      </div>

      <form className="custom-server-form" onSubmit={handleSubmit} noValidate>
        <div className="form-field form-field-url">
          <label htmlFor="custom-server-url">Domain or server URL</label>
          <input
            id="custom-server-url"
            type="text"
            value={urlInput}
            onChange={(e) => handleUrlChange(e.target.value)}
            placeholder="e.g. www.google.com or localhost:4001"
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

        <div className="form-field form-field-mode">
          <label htmlFor="custom-server-mode">Probe mode</label>
          <select
            id="custom-server-mode"
            value={probeMode}
            onChange={(e) => {
              setProbeMode(e.target.value);
              setModeManuallySet(true);
            }}
            disabled={disabled}
          >
            <option value={PROBE_MODE.PUBLIC_REACHABILITY}>
              Public domain (no-cors)
            </option>
            <option value={PROBE_MODE.PING_CORS}>
              Backend /ping (CORS)
            </option>
          </select>
        </div>

        <div className="form-action">
          <button
            type="submit"
            className="btn btn-secondary"
            disabled={disabled}
          >
            + Add server
          </button>
        </div>
      </form>

      {validationError && (
        <p className="form-error" role="alert">
          {validationError}
        </p>
      )}

      <p className="form-hint">
        <strong>Public domain (no-cors)</strong> measures RTT to{' '}
        <code>&#123;url&#125;/</code> (status codes hidden by CORS; strict{' '}
        <code>Cross-Origin-Resource-Policy</code> sites may still fail).{' '}
        <strong>Backend /ping (CORS)</strong> strictly checks{' '}
        <code>&#123;url&#125;/ping</code> for HTTP 2xx.
      </p>
    </section>
  );
}
