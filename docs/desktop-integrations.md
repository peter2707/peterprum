# Desktop integrations

Music, GitHub activity and Developer stats appear in the dock. The pencil button opens Appearance. Wallpaper and lighting preferences are stored in the visitor's browser. The RGB edge and wallpaper respect reduced-motion preferences.

## Spotify

1. Create an app in the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard). Check the app's current access and development-mode restrictions.
2. Register the exact callback URL, for example `https://peterprum.vercel.app/api/spotify/callback`. For local development use `http://127.0.0.1:3000/api/spotify/callback`.
3. Set `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `SPOTIFY_REDIRECT_URI` and a random `SPOTIFY_TOKEN_KEY` of at least 32 characters in the server environment. Keep these values secret and retain the encryption key across deployments.
4. Apply database migrations with `npm run db:deploy`. Sign in as the owner, open Integrations and select Connect Spotify. This authorizes publishing the currently playing track. Disconnect in the same screen to stop sharing. Add a public playlist URL to show the optional embedded player.

Playback is checked approximately every 45 seconds while the Music window is visible. A short cache can delay updates or disconnection by up to approximately 20 seconds. Spotify may restrict access to eligible accounts and applications. The player is loaded only when requested.

## GitHub

The app uses `GITHUB_USERNAME` when set, otherwise it uses a published GitHub profile link in Social links. Recent public events and repositories work without a token, subject to GitHub's rate limits.

For the contribution calendar, set `GITHUB_TOKEN` to a token with public-only access and no private repository permissions. GitHub may include anonymous private contribution counts when the account has enabled that setting. Review that preference before publishing. The calendar reflects GitHub's reported contribution totals.

## Deployment

Apply the migration before running the new version against a database. Configure the optional environment variables in Vercel and redeploy. Spotify requires the owner to complete the consent flow after deployment. Never commit credentials or refresh tokens.

## Desktop effects

Open Appearance with the pencil button to toggle the custom cursor, window animations and reactive wallpaper. Click an empty area of the desktop for a ripple and move the pointer across it for a soft glow. Reduced-motion preferences disable animated effects.

Choose RGB in Appearance to preview Quantum field, Chromatic ocean, Neon city and Fractal universe alongside the earlier designs. Lighting speed and brightness are adjustable. Preview images are in the docs directory.

System Monitor in the dock shows frame rate, frame time, open windows and browser heap usage when supported. Sampling pauses when the window loses focus or when Pause is selected. Measurements stay in the browser.

Hidden terminal commands `warp`, `starlight` and `neon` select secret wallpapers. The classic arrow-key sequence Up, Up, Down, Down, Left, Right, Left, Right, B, A unlocks Fractal universe outside text fields and the terminal.
