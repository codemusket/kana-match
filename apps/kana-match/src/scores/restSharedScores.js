// SharedScores backed by a PostgREST table, which is what Supabase serves at /rest/v1.
// A SharedScores is any object with async list(limit) -> score[], the best games of all setups by points, and
// submit(setupKey, { name, moves, seconds }) -> { id }. The board works out the points itself.
export const SHARED_MAX = 10;
const TIMEOUT_MS = 8000;

export function createRestSharedScores({ url, key, fetch = (...args) => globalThis.fetch(...args) }) {
  const request = async (query, { headers, ...init } = {}) => {
    const res = await fetch(`${url}/rest/v1/scores?${new URLSearchParams(query)}`, {
      ...init,
      headers: { apikey: key, ...headers },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`Shared scores request failed: ${res.status}`);
    return res.json();
  };

  return {
    async list(limit = SHARED_MAX) {
      const rows = await request({
        select: 'id,setup_key,name,points,moves,seconds,created_at',
        order: 'points.desc,created_at',
        limit,
      });
      return rows.map(({ setup_key: setupKey, created_at: date, ...score }) => ({ setupKey, ...score, date }));
    },
    async submit(setupKey, { name, moves, seconds }) {
      const [saved] = await request({ select: 'id' }, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
        body: JSON.stringify({ setup_key: setupKey, name, moves, seconds }),
      });
      return saved;
    },
  };
}

export const sharedScoresFromEnv = ({ VITE_SCORES_URL: url, VITE_SCORES_KEY: key }) =>
  (url && key ? createRestSharedScores({ url, key }) : null);
