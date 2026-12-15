// Tha Block score service: a tiny Vercel function backed by Upstash Redis (free tier).
// Logic tested locally against an in-memory stand-in for Redis (see test.js); not yet run on a live deployment. See README.md.
const URL = process.env.UPSTASH_REDIS_REST_URL
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN
const redis = async (...cmd) => {
  const r = await fetch(URL, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}` }, body: JSON.stringify(cmd) })
  return (await r.json()).result
}
const GAMES = ['star-sweep', 'pizza-boy', 'happy-craft', 'castle-defense', 'pack-the-truck', 'ground-crew', 'rank-insignia', 'avoid-my-spouse', 'tree-stand', 'wild-wing-house']

// Decentraland signed fetch puts the player's wallet address in the auth chain header.
function addressFrom(req) {
  try {
    const chain = JSON.parse(req.headers['x-identity-auth-chain-0'])
    return String(chain.payload).toLowerCase()
  } catch { return null }
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Headers', '*')
  if (req.method === 'OPTIONS') return res.status(200).end()
  const game = (req.query.game || (req.body && req.body.game) || '').toString()
  if (!GAMES.includes(game)) return res.status(400).json({ error: 'unknown game' })

  if (req.method === 'GET') {
    const raw = await redis('ZREVRANGE', `scores:${game}`, 0, 9, 'WITHSCORES')
    const scores = []
    for (let i = 0; i < raw.length; i += 2) {
      const name = await redis('HGET', 'names', raw[i])
      scores.push({ name: name || 'Guest', score: Number(raw[i + 1]) })
    }
    return res.status(200).json({ scores })
  }
  if (req.method === 'POST') {
    const addr = addressFrom(req)
    if (!addr) return res.status(401).json({ error: 'signed request required' })
    const score = Math.floor(Number(req.body.score))
    if (!Number.isFinite(score) || score < 0 || score > 1e7) return res.status(400).json({ error: 'bad score' })
    await redis('ZADD', `scores:${game}`, 'GT', score, addr)
    await redis('HSET', 'names', addr, String(req.body.name || 'Guest').slice(0, 24))
    return res.status(200).json({ ok: true })
  }
  res.status(405).end()
}
