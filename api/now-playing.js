const TOKEN_URL = "https://accounts.spotify.com/api/token";
const API = "https://api.spotify.com/v1/me/player";

async function getAccessToken() {
  const { SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN } = process.env;
  const basic = Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString("base64");
  const r = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: SPOTIFY_REFRESH_TOKEN,
    }),
  });
  if (!r.ok) throw new Error("token_refresh_failed");
  return (await r.json()).access_token;
}

const pickImage = (imgs) => (imgs?.[1] ?? imgs?.[0])?.url ?? null;

function shape(item, isPlaying) {
  if (!item) return null;
  const isEpisode = item.type === "episode";
  return {
    isPlaying,
    type: item.type,
    title: item.name,
    subtitle: isEpisode
      ? item.show?.name ?? ""
      : (item.artists ?? []).map((a) => a.name).join(", "),
    image: isEpisode
      ? pickImage(item.images) ?? pickImage(item.show?.images)
      : pickImage(item.album?.images),
    url: item.external_urls?.spotify ?? null,
  };
}

module.exports = async (req, res) => {
  // Lets Vercel cache for a few seconds so many visitors don't hammer Spotify
  res.setHeader("Cache-Control", "s-maxage=10, stale-while-revalidate=20");
  try {
    const token = await getAccessToken();
    const headers = { Authorization: `Bearer ${token}` };

    const now = await fetch(`${API}/currently-playing?additional_types=episode`, { headers });
    if (now.status === 200) {
      const d = await now.json();
      const s = shape(d.item, d.is_playing);
      if (s) return res.status(200).json(s);
    }

    // Nothing playing: fall back to the last played track (music only)
    const recent = await fetch(`${API}/recently-played?limit=1`, { headers });
    if (recent.ok) {
      const d = await recent.json();
      const s = shape(d.items?.[0]?.track, false);
      if (s) return res.status(200).json(s);
    }

    return res.status(200).json({ isPlaying: false, title: null });
  } catch (e) {
    return res.status(200).json({ isPlaying: false, title: null, error: true });
  }
};