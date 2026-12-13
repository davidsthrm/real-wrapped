/**
 * Jeder Song führt zu Spotify: mit bekannter Track-ID direkt auf den Song,
 * sonst auf die Suche nach Titel und Artist. So lässt sich alles, was die App
 * zeigt, in Spotify liken oder in eine Playlist legen.
 */
const SPOTIFY_ID = /^[A-Za-z0-9]{22}$/;

export function spotifyTrackUrl(id: string) {
  return `https://open.spotify.com/track/${id}`;
}

export function spotifySearchUrl(title: string, artist: string) {
  return `https://open.spotify.com/search/${encodeURIComponent(`${title} ${artist}`.trim())}`;
}

/** Track-ID, Lab-ID ("m:<id>") oder etwas anderes (Deezer, lokal): Link auf den Song oder die Suche */
export function spotifyUrl(song: { id: string; title: string; artist: string }) {
  const id = song.id.replace(/^m:/, "");
  return SPOTIFY_ID.test(id) ? spotifyTrackUrl(id) : spotifySearchUrl(song.title, song.artist);
}

/** spotify:track:<id> → Web-Link */
export function spotifyUriToUrl(uri: string) {
  const m = /^spotify:track:([A-Za-z0-9]{22})$/.exec(uri);
  return m ? spotifyTrackUrl(m[1]) : null;
}
