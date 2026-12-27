const MAX_DIM = 10000;

export interface Dimensions {
  w: number;
  h: number;
}

/** "" -> undefined; "800" -> 800; anything else -> friendly error. */
export function parseOptionalPixels(value: string | undefined, label: string): number | undefined {
  const trimmed = (value ?? '').trim();
  if (trimmed === '') return undefined;
  const parsed = Number(trimmed);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > MAX_DIM) {
    throw new Error(`${label} must be a whole number between 1 and ${MAX_DIM} pixels`);
  }
  return parsed;
}

/** "" -> undefined; "70" -> 70; validates 1–1000 (decimals allowed). */
export function parsePercent(value: string | undefined, label: string): number | undefined {
  const trimmed = (value ?? '').trim();
  if (trimmed === '') return undefined;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 1 || parsed > 1000) {
    throw new Error(`${label} must be a percentage between 1 and 1000`);
  }
  return parsed;
}

/**
 * Work out the output size for a resize.
 * - nothing requested -> original size
 * - one side + keep aspect -> scale the other side proportionally
 * - both sides + keep aspect -> largest size that fits inside (contain)
 * - keep aspect off -> exactly what was asked (missing side = original)
 */
export function resolveDimensions(
  origW: number,
  origH: number,
  reqW: number | undefined,
  reqH: number | undefined,
  keepAspect: boolean,
): Dimensions {
  if (reqW == null && reqH == null) {
    return { w: origW, h: origH };
  }
  if (!keepAspect) {
    return { w: reqW ?? origW, h: reqH ?? origH };
  }
  let scale: number;
  if (reqW != null && reqH != null) {
    scale = Math.min(reqW / origW, reqH / origH);
  } else if (reqW != null) {
    scale = reqW / origW;
  } else {
    scale = reqH! / origH;
  }
  return {
    w: Math.max(1, Math.round(origW * scale)),
    h: Math.max(1, Math.round(origH * scale)),
  };
}
