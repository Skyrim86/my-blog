// The shelf and chapter use the same per-book storage format.
export const positionKey = 'ais-reader-position:v1';

export function readerPositions() {
  try {
    const positions = JSON.parse(localStorage.getItem(positionKey));
    if (positions && typeof positions === 'object' && !Array.isArray(positions)) {
      return positions;
    }
  } catch { /* Storage is optional. */ }
  return {};
}

export function canResume(position) {
  return position && typeof position.slug === 'string'
    && typeof position.headingId === 'string'
    && Number.isFinite(position.offset) && position.offset >= 0
    && Number.isFinite(position.y) && position.y >= 0
    && (position.y > 260 || position.headingId);
}
