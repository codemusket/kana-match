export function formatPar(diff) {
  if (diff === 0) return 'on par';
  return diff < 0 ? `${-diff} under` : `${diff} over`;
}
