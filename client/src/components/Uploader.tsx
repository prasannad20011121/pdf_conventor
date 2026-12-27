import { useRef, useState } from 'react';
import type { DragEvent } from 'react';

interface UploaderProps {
  accept: string;
  multiple: boolean;
  files: File[];
  onChange: (files: File[]) => void;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function Uploader({ accept, multiple, files, onChange }: UploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const addFiles = (incoming: FileList | null) => {
    if (!incoming || incoming.length === 0) return;
    const next = multiple ? [...files, ...Array.from(incoming)] : [incoming[0]];
    onChange(next);
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    addFiles(event.dataTransfer.files);
  };

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= files.length) return;
    const next = [...files];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const remove = (index: number) => {
    onChange(files.filter((_, i) => i !== index));
  };

  return (
    <div>
      <div
        className={`dropzone${dragging ? ' dropzone--active' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          hidden
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <p className="dropzone__title">
          {multiple ? 'Select files' : 'Select a file'} or drop {multiple ? 'them' : 'it'} here
        </p>
        <p className="dropzone__hint">{accept.split(',').filter((a) => a.startsWith('.')).join(' ')}</p>
      </div>

      {files.length > 0 && (
        <ul className="filelist">
          {files.map((file, index) => (
            <li key={`${file.name}-${index}`} className="filelist__item">
              <span className="filelist__name" title={file.name}>
                {file.name}
              </span>
              <span className="filelist__size">{formatSize(file.size)}</span>
              {multiple && files.length > 1 && (
                <span className="filelist__actions">
                  <button type="button" onClick={() => move(index, -1)} disabled={index === 0} title="Move up">
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    disabled={index === files.length - 1}
                    title="Move down"
                  >
                    ↓
                  </button>
                </span>
              )}
              <button type="button" className="filelist__remove" onClick={() => remove(index)} title="Remove">
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
