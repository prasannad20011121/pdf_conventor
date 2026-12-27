import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Uploader from '../components/Uploader';
import { getTool } from '../tools/registry';
import { CATEGORY_COLORS, TOOL_ICONS } from '../tools/icons';
import { convertOnServer } from '../lib/apiClient';
import { downloadBlob, downloadBytes } from '../lib/download';

export default function ToolPage() {
  const { toolId } = useParams();
  const tool = toolId ? getTool(toolId) : undefined;

  const [files, setFiles] = useState<File[]>([]);
  const [options, setOptions] = useState<Record<string, string>>(() => {
    const defaults: Record<string, string> = { ...(tool?.defaultOptions ?? {}) };
    for (const option of tool?.options ?? []) {
      defaults[option.name] = option.default;
    }
    return defaults;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  if (!tool || tool.comingSoon) {
    return (
      <main className="tool">
        <p>This tool is not available yet.</p>
        <Link to="/">← All tools</Link>
      </main>
    );
  }

  const minFiles = tool.minFiles ?? 1;
  const ready = files.length >= minFiles && !busy;

  const run = async () => {
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      if (tool.tier === 'browser') {
        const inputs = await Promise.all(
          files.map(async (file) => ({
            name: file.name,
            data: new Uint8Array(await file.arrayBuffer()),
          })),
        );
        const runner = await tool.loadRunner!();
        const result = await runner(inputs, options);
        downloadBytes(result.data, result.filename, result.mimeType);
        setDone(result.filename);
      } else {
        const result = await convertOnServer(tool.id, files, options);
        downloadBlob(result.blob, result.filename);
        setDone(result.filename);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong — please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="tool">
      <Link to="/" className="tool__back">
        ← All tools
      </Link>
      <h1>
        <span
          className="tool__icon"
          style={{ background: `${CATEGORY_COLORS[tool.category]}1a` }}
        >
          {TOOL_ICONS[tool.id] ?? '📄'}
        </span>
        {tool.name}
      </h1>
      <p className="tool__description">
        {tool.description}{' '}
        {tool.tier === 'browser' && (
          <span className="badge badge--browser">runs in your browser — files stay on your device</span>
        )}
      </p>

      <Uploader accept={tool.accept} multiple={tool.multiple} files={files} onChange={setFiles} />

      {tool.OptionsComponent && (
        <tool.OptionsComponent files={files} options={options} setOptions={setOptions} />
      )}

      {!tool.OptionsComponent && tool.options && tool.options.length > 0 && (
        <div className="tool__options">
          {tool.options.map((option) => (
            <label key={option.name} className="field">
              <span className="field__label">{option.label}</span>
              {option.type === 'select' ? (
                <select
                  value={options[option.name]}
                  onChange={(e) => setOptions({ ...options, [option.name]: e.target.value })}
                >
                  {option.choices?.map((choice) => (
                    <option key={choice.value} value={choice.value}>
                      {choice.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={option.type}
                  value={options[option.name]}
                  placeholder={option.placeholder}
                  onChange={(e) => setOptions({ ...options, [option.name]: e.target.value })}
                />
              )}
              {option.help && <span className="field__help">{option.help}</span>}
            </label>
          ))}
        </div>
      )}

      <button type="button" className="tool__go" onClick={run} disabled={!ready}>
        {busy ? 'Working…' : tool.name}
      </button>
      {files.length > 0 && files.length < minFiles && (
        <p className="tool__hint">Add at least {minFiles} files.</p>
      )}

      {error && <p className="tool__error">{error}</p>}
      {done && <p className="tool__done">Done — downloaded {done}</p>}
    </main>
  );
}
