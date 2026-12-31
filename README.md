# Mario Matching Game

Flip two cards at a time to find all 12 matching pairs. Choose an optional background and use Restart to begin again.

## Development

Use Node.js 24 (`nvm use`), then run:

```sh
npm ci
npm start
```

Create a production build with `npm run build`. To run the desktop and mobile browser tests:

```sh
npx playwright install chromium
npm test
```

Netlify builds with Node.js 24 and publishes the Vite `dist` directory.

The victory sound plays when all pairs are matched; browser audio settings may prevent playback.

Dependabot checks npm packages and GitHub Actions weekly. Its pull requests,
including major-version updates, are set to merge automatically after the
required CI check passes.
