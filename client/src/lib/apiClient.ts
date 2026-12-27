export interface ServerResult {
  blob: Blob;
  filename: string;
}

export async function convertOnServer(
  toolId: string,
  files: File[],
  options: Record<string, string>,
): Promise<ServerResult> {
  const form = new FormData();
  for (const file of files) {
    form.append('files', file);
  }
  form.append('options', JSON.stringify(options));

  const res = await fetch(`/api/convert/${toolId}`, { method: 'POST', body: form });
  if (!res.ok) {
    let message = `Server error (${res.status})`;
    try {
      const body = await res.json();
      if (body.error) message = body.error;
    } catch {
      // non-JSON error body — keep the generic message
    }
    throw new Error(message);
  }

  const disposition = res.headers.get('Content-Disposition') ?? '';
  const match = /filename="?([^";]+)"?/.exec(disposition);
  return {
    blob: await res.blob(),
    filename: match?.[1] ?? 'output',
  };
}
