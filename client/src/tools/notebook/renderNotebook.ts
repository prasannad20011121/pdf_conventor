import { marked } from 'marked';
import hljs from 'highlight.js/lib/core';
import python from 'highlight.js/lib/languages/python';
import javascript from 'highlight.js/lib/languages/javascript';

hljs.registerLanguage('python', python);
hljs.registerLanguage('javascript', javascript);

interface NotebookOutput {
  output_type: string;
  name?: string;
  text?: string | string[];
  ename?: string;
  evalue?: string;
  traceback?: string[];
  data?: Record<string, string | string[]>;
}

interface NotebookCell {
  cell_type: string;
  source: string | string[];
  outputs?: NotebookOutput[];
  execution_count?: number | null;
}

interface Notebook {
  nbformat?: number;
  cells?: NotebookCell[];
  metadata?: {
    kernelspec?: { language?: string };
    language_info?: { name?: string };
  };
}

function joinSource(source: string | string[] | undefined): string {
  if (source == null) return '';
  return Array.isArray(source) ? source.join('') : source;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ANSI color codes in tracebacks, e.g. ESC + "[0;31m" (ESC optional — some
// tools strip it and leave the bare "[0;31m" behind)
const ANSI_PATTERN = /\u001b?\[[0-9;]*m/g;

function stripAnsi(text: string): string {
  return text.replace(ANSI_PATTERN, '');
}

function highlightCode(code: string, language: string): string {
  try {
    return hljs.highlight(code, { language }).value;
  } catch {
    return escapeHtml(code);
  }
}

function renderRichData(data: Record<string, string | string[]>): string {
  for (const mime of ['image/png', 'image/jpeg']) {
    if (data[mime]) {
      const base64 = joinSource(data[mime]).replace(/\n/g, '');
      return `<img src="data:${mime};base64,${base64}" alt="output" />`;
    }
  }
  // raw text/html outputs are skipped in v1 (no sanitizer); fall back to text
  if (data['text/plain']) {
    return `<pre class="nb-result">${escapeHtml(joinSource(data['text/plain']))}</pre>`;
  }
  return '';
}

function renderOutput(output: NotebookOutput): string {
  switch (output.output_type) {
    case 'stream':
      return `<pre class="nb-stream${output.name === 'stderr' ? ' nb-stream--err' : ''}">${escapeHtml(
        joinSource(output.text),
      )}</pre>`;
    case 'error':
      return `<pre class="nb-error">${escapeHtml(
        stripAnsi((output.traceback ?? []).join('\n')) || `${output.ename}: ${output.evalue}`,
      )}</pre>`;
    case 'execute_result':
    case 'display_data':
      return renderRichData(output.data ?? {});
    default:
      return '';
  }
}

/**
 * Render an nbformat-4 Jupyter notebook (parsed JSON) to an HTML string.
 * Pure — safe to run in Node for tests. Pair with NOTEBOOK_CSS when
 * displaying.
 */
export function renderNotebookHtml(json: unknown): string {
  const nb = json as Notebook;
  if (!nb || !Array.isArray(nb.cells)) {
    throw new Error('This file does not look like a Jupyter notebook (nbformat 4 expected)');
  }
  if (nb.nbformat != null && nb.nbformat < 4) {
    throw new Error(`Unsupported notebook format (nbformat ${nb.nbformat}) — please save it as nbformat 4`);
  }
  const language =
    nb.metadata?.kernelspec?.language ?? nb.metadata?.language_info?.name ?? 'python';

  const parts: string[] = [];
  for (const cell of nb.cells) {
    const source = joinSource(cell.source);
    if (cell.cell_type === 'markdown') {
      parts.push(`<div class="nb-cell nb-md">${marked.parse(source, { async: false }) as string}</div>`);
    } else if (cell.cell_type === 'code') {
      const prompt = cell.execution_count != null ? `In [${cell.execution_count}]:` : 'In [ ]:';
      const outputs = (cell.outputs ?? []).map(renderOutput).filter(Boolean).join('');
      parts.push(
        `<div class="nb-cell nb-code">` +
          `<div class="nb-prompt">${prompt}</div>` +
          `<pre class="nb-source"><code class="hljs">${highlightCode(source, language)}</code></pre>` +
          (outputs ? `<div class="nb-outputs">${outputs}</div>` : '') +
          `</div>`,
      );
    } else if (cell.cell_type === 'raw') {
      parts.push(`<div class="nb-cell nb-raw"><pre>${escapeHtml(source)}</pre></div>`);
    }
  }
  return `<div class="nb">${parts.join('')}</div>`;
}

/** Minimal, self-contained styling (incl. a light highlight.js theme). */
export const NOTEBOOK_CSS = `
.nb { font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #1f2430; font-size: 13px; line-height: 1.55; }
.nb-cell { margin: 0 0 14px; }
.nb-md h1, .nb-md h2, .nb-md h3 { margin: 10px 0 6px; line-height: 1.25; }
.nb-md p { margin: 6px 0; }
.nb-md code { background: #f1f2f4; border-radius: 3px; padding: 1px 4px; font-size: 12px; }
.nb-md table { border-collapse: collapse; }
.nb-md th, .nb-md td { border: 1px solid #d5d9e0; padding: 4px 8px; }
.nb-prompt { color: #2563eb; font-family: Consolas, monospace; font-size: 11px; margin-bottom: 3px; }
.nb pre { font-family: Consolas, 'Courier New', monospace; font-size: 12px; white-space: pre-wrap; word-break: break-word; margin: 0; }
.nb-source { background: #f6f8fa; border: 1px solid #e3e6eb; border-radius: 6px; padding: 10px 12px; }
.nb-outputs { margin-top: 6px; }
.nb-outputs img { max-width: 100%; display: block; margin: 6px 0; }
.nb-stream { padding: 6px 12px; }
.nb-stream--err { background: #fff8f0; }
.nb-error { background: #fdecea; color: #8a1f1a; border-radius: 6px; padding: 8px 12px; }
.nb-result { padding: 6px 12px; }
.hljs-keyword, .hljs-built_in { color: #cf222e; }
.hljs-string { color: #0a3069; }
.hljs-number, .hljs-literal { color: #0550ae; }
.hljs-comment { color: #6e7781; font-style: italic; }
.hljs-title, .hljs-function { color: #8250df; }
.hljs-params { color: #1f2430; }
.hljs-meta { color: #116329; }
`;
