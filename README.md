# Currently listening

A small public web page that shows the music or podcast episode I'm playing on Spotify right now. When nothing is playing, it shows the last track I played.

**Live:** https://currently-listening.vercel.app

## How it works

```
Browser (public/index.html)
   │  polls every 15s
   ▼
Vercel serverless function (api/now-playing.js)
   │  1. exchanges a stored refresh token for a short-lived access token
   │  2. calls Spotify's "currently playing" endpoint (tracks and podcast episodes)
   │  3. falls back to "recently played" when nothing is playing
   ▼
Spotify Web API
```

The browser never sees any Spotify credentials. The function returns only a trimmed response: title, artist or show, cover art URL, and a link to the item on Spotify.

## Stack

- Plain HTML, CSS and JavaScript for the page (no framework)
- Node.js serverless function on Vercel
- Spotify Web API with the OAuth Authorization Code flow
- Deployed from GitHub; every push to `main` redeploys

## Design decisions

- **Secrets stay server-side.** The client ID, client secret and refresh token live in Vercel environment variables, never in the repo or the page.
- **Minimal scopes.** The app requests only `user-read-currently-playing` and `user-read-recently-played`. It cannot change anything on the account.
- **Caching.** The function sets a short cache header (10 seconds), so many visitors do not each trigger a Spotify API call.
- **Pauses when hidden.** The page stops polling when its tab is in the background.
- **Reduced motion respected.** The slow background drift is disabled for visitors who ask for reduced motion.

## Limitations

- Spotify requires a Premium account for apps in development mode.
- The refresh token expires about six months after authorization and must be reissued.
- "Last played" covers music only; Spotify's recently-played endpoint does not return podcast episodes.
- Display lags real playback by up to roughly 25 seconds (cache plus polling interval).

## Setting up your own copy

1. Create an app at https://developer.spotify.com/dashboard with the redirect URI `http://127.0.0.1:8888/callback`.
2. Run a one-time local script to authorize your account and obtain a refresh token (not included in this repo).
3. Deploy this repo to Vercel and set `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET` and `SPOTIFY_REFRESH_TOKEN` as environment variables.
