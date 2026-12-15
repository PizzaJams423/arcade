// Local test: stands in for Upstash Redis with a tiny in-memory store, then calls the handler like Vercel would.
const z = {}, names = {}
global.fetch = async (_u, o) => {
  const [cmd, ...a] = JSON.parse(o.body); let result = null
  if (cmd === 'ZADD') { const sc = Number(a[2]), m = a[3]; const cur = z[a[0]] = z[a[0]] || {}; if (cur[m] === undefined || sc > cur[m]) cur[m] = sc; result = 1 }
  else if (cmd === 'ZREVRANGE') { const cur = z[a[0]] || {}; result = []; Object.entries(cur).sort((x, y) => y[1] - x[1]).slice(0, 10).forEach(([m, s]) => result.push(m, String(s))) }
  else if (cmd === 'HSET') { names[a[1]] = a[2]; result = 1 }
  else if (cmd === 'HGET') result = names[a[1]] || null
  return { json: async () => ({ result }) }
}
process.env.UPSTASH_REDIS_REST_URL = 'x'; process.env.UPSTASH_REDIS_REST_TOKEN = 'y'
const h = require('./api/scores.js')
const call = async (method, query, body, addr) => {
  let out = {}; const res = { setHeader() {}, status(c) { out.code = c; return this }, json(j) { out.body = j; return this }, end() { return this } }
  await h({ method, query, body, headers: addr ? { 'x-identity-auth-chain-0': JSON.stringify({ payload: addr }) } : {} }, res); return out
}
;(async () => {
  const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1 }
  ok((await call('POST', {}, { game: 'pizza-boy', score: 300, name: 'Ann' })).code === 401, 'unsigned post rejected')
  await call('POST', {}, { game: 'pizza-boy', score: 300, name: 'Ann' }, '0xAAA')
  await call('POST', {}, { game: 'pizza-boy', score: 500, name: 'Bob' }, '0xBBB')
  await call('POST', {}, { game: 'pizza-boy', score: 100, name: 'Ann' }, '0xAAA')
  const r = await call('GET', { game: 'pizza-boy' })
  ok(r.body.scores[0].name === 'Bob' && r.body.scores[1].score === 300, 'board sorted, best score kept per wallet')
  ok((await call('POST', {}, { game: 'happy-craft', score: 5, name: 'Ann' }, '0xAAA')).code === 200, 'happy-craft accepted')
  ok((await call('POST', {}, { game: 'nope', score: 5 }, '0xAAA')).code === 400, 'unknown game rejected')
  ok((await call('POST', {}, { game: 'pizza-boy', score: -1 }, '0xAAA')).code === 400, 'bad score rejected')
})()
