# Tha Block score service

1. Create a free Upstash Redis database at upstash.com and copy the REST URL and token.
2. Put this `score-service` folder in a GitHub repo and import it into Vercel.
3. In Vercel project settings add environment variables UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.
4. Deploy. Your URL will look like https://YOUR-PROJECT.vercel.app/api/scores
5. In the scene, open src/scores.ts and paste that URL into SCORE_API_URL.

Notes
- Logic tested locally with `node test.js` (in-memory stand-in for Redis). Not yet run against a live Upstash and Vercel deployment.
- Games accepted: star-sweep, pizza-boy, happy-craft, plus the seven future game ids listed at the top of api/scores.js.
- Only the best score per wallet is kept per game. Names come from the player's Decentraland name.
- Wallet address is read from the signed request header but the signature is not cryptographically verified yet. Before real prizes or payments depend on scores, add verification with the decentraland-crypto-middleware package.
