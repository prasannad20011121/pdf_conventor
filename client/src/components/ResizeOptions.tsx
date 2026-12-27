import { useEffect, useState } from 'react';
import type { ToolOptionsProps } from '../tools/types';

export default function ResizeOptions({ files, options, setOptions }: ToolOptionsProps) {
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);

  const unit = options.unit ?? 'percent';
  const locked = options.keepAspect !== 'no';
  const format = options.format ?? 'jpg';
  const set = (patch: Record<string, string>) => setOptions({ ...options, ...patch });

  // read the first image's natural size so the aspect lock can sync fields
  useEffect(() => {
    let cancelled = false;
    if (files.length === 0) {
      setDims(null);
      return;
    }
    createImageBitmap(files[0])
      .then((bitmap) => {
        if (!cancelled) setDims({ w: bitmap.width, h: bitmap.height });
        bitmap.close();
      })
      .catch(() => setDims(null));
    return () => {
      cancelled = true;
    };
  }, [files]);

  const syncedHeight = (width: string): string => {
    if (!locked) return options.height ?? '';
    if (unit === 'percent') return width;
    const w = Number(width);
    return dims && Number.isFinite(w) && w > 0 ? String(Math.max(1, Math.round((w * dims.h) / dims.w))) : options.height ?? '';
  };

  const syncedWidth = (height: string): string => {
    if (!locked) return options.width ?? '';
    if (unit === 'percent') return height;
    const h = Number(height);
    return dims && Number.isFinite(h) && h > 0 ? String(Math.max(1, Math.round((h * dims.w) / dims.h))) : options.width ?? '';
  };

  const onUnitChange = (nextUnit: string) => {
    if (nextUnit === 'pixels') {
      set({
        unit: 'pixels',
        width: dims ? String(dims.w) : '',
        height: dims ? String(dims.h) : '',
      });
    } else {
      set({ unit: 'percent', width: '100', height: '100' });
    }
  };

  const toggleLock = () => {
    if (locked) {
      set({ keepAspect: 'no' });
    } else {
      // re-sync height from width when locking again
      set({ keepAspect: 'yes', height: syncedHeightAfterLock() });
    }
  };

  const syncedHeightAfterLock = (): string => {
    const width = options.width ?? '';
    if (unit === 'percent') return width;
    const w = Number(width);
    return dims && Number.isFinite(w) && w > 0 ? String(Math.max(1, Math.round((w * dims.h) / dims.w))) : options.height ?? '';
  };

  return (
    <div className="rsz">
      <h2 className="rsz__title">Choose new size and format</h2>

      <div className="rsz__size">
        <div className="rsz__fields">
          <label className="rsz__field">
            <span>Width</span>
            <input
              type="number"
              value={options.width ?? ''}
              onChange={(e) => set({ width: e.target.value, height: syncedHeight(e.target.value) })}
            />
          </label>
          <label className="rsz__field">
            <span>Height</span>
            <input
              type="number"
              value={options.height ?? ''}
              onChange={(e) => set({ height: e.target.value, width: syncedWidth(e.target.value) })}
            />
          </label>
        </div>
        <div className="rsz__bracket">
          <button
            type="button"
            className={`rsz__lock${locked ? ' rsz__lock--on' : ''}`}
            onClick={toggleLock}
            title={locked ? 'Aspect ratio locked — click to unlock' : 'Aspect ratio unlocked — click to lock'}
          >
            {locked ? '🔒' : '🔓'}
          </button>
        </div>
        <select className="rsz__unit" value={unit} onChange={(e) => onUnitChange(e.target.value)}>
          <option value="percent">Percent</option>
          <option value="pixels">Pixels</option>
        </select>
      </div>

      <label className="rsz__field rsz__res">
        <span>Resolution</span>
        <span className="rsz__suffixed">
          <input
            type="number"
            value={options.resolution ?? ''}
            onChange={(e) => set({ resolution: e.target.value })}
          />
          <span className="rsz__suffix">DPI</span>
        </span>
      </label>

      <div className="rsz__row">
        <label className="rsz__col">
          <span>Format</span>
          <select value={format} onChange={(e) => set({ format: e.target.value })}>
            <option value="jpg">JPG</option>
            <option value="png">PNG</option>
            <option value="webp">WebP</option>
            <option value="keep">Same as original</option>
          </select>
        </label>
        <label className="rsz__col">
          <span>Quality</span>
          <span className="rsz__suffixed">
            <input
              type="number"
              min={1}
              max={100}
              disabled={format === 'png'}
              value={options.quality ?? ''}
              onChange={(e) => set({ quality: e.target.value })}
            />
            <span className="rsz__suffix">%</span>
          </span>
        </label>
        <div className="rsz__col">
          <span>Background</span>
          <div className="rsz__swatches">
            <button
              type="button"
              className={`rsz__swatch rsz__swatch--white${options.background !== 'black' ? ' rsz__swatch--active' : ''}`}
              onClick={() => set({ background: 'white' })}
              title="White background (for transparent images saved as JPG)"
            />
            <button
              type="button"
              className={`rsz__swatch rsz__swatch--black${options.background === 'black' ? ' rsz__swatch--active' : ''}`}
              onClick={() => set({ background: 'black' })}
              title="Black background (for transparent images saved as JPG)"
            />
          </div>
        </div>
      </div>

      {dims && (
        <p className="rsz__hint">
          Original size: {dims.w} × {dims.h}px
        </p>
      )}
    </div>
  );
}
