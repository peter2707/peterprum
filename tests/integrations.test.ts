import { test } from "node:test";
import assert from "node:assert/strict";
import { decryptToken, encryptToken, playlistId, spotifyConfig } from "../src/lib/integrations/spotify";
import { githubFromUrl, githubUsername, publicRepoName } from "../src/lib/integrations/github";

test("Spotify playlist input accepts only Spotify playlist IDs and URLs", () => {
  const id = "0123456789ABCDEFGHIJKL";
  assert.equal(playlistId(id), id);
  assert.equal(playlistId("https://open.spotify.com/playlist/" + id + "?si=abc"), id);
  assert.equal(playlistId("https://evil.example/playlist/" + id), null);
  assert.equal(playlistId("https://open.spotify.com/track/" + id), null);
});
test("Spotify tokens are authenticated and encrypted", () => {
  const key = "a".repeat(32);
  const token = encryptToken("refresh-secret", key);
  assert.ok(!token.includes("refresh-secret"));
  assert.equal(decryptToken(token, key), "refresh-secret");
  assert.throws(() => decryptToken(token, "b".repeat(32)));
});
test("GitHub links and names are bounded to public GitHub paths", () => {
  assert.equal(githubFromUrl("https://github.com/peter-prum"), "peter-prum");
  assert.equal(githubFromUrl("https://github.com.evil.example/peter"), null);
  assert.equal(githubFromUrl("https://github.com/peter/repo"), null);
  assert.equal(githubUsername("bad--name"), null);
  assert.equal(publicRepoName("peter/repo-name"), true);
  assert.equal(publicRepoName("peter/../other"), false);
});
test("Spotify requires a secure callback and a sufficiently long key", () => {
  const keys = ["SPOTIFY_CLIENT_ID", "SPOTIFY_CLIENT_SECRET", "SPOTIFY_TOKEN_KEY", "SPOTIFY_REDIRECT_URI"] as const;
  const previous = keys.map(key => process.env[key]);
  try {
    process.env.SPOTIFY_CLIENT_ID = "test";
    process.env.SPOTIFY_CLIENT_SECRET = "test";
    process.env.SPOTIFY_TOKEN_KEY = "a".repeat(32);
    process.env.SPOTIFY_REDIRECT_URI = "http://127.0.0.1:3000/api/spotify/callback";
    assert.ok(spotifyConfig());
    process.env.SPOTIFY_REDIRECT_URI = "http://localhost:3000/api/spotify/callback";
    assert.equal(spotifyConfig(), null);
  } finally {
    keys.forEach((key, i) => { if (previous[i] === undefined) delete process.env[key]; else process.env[key] = previous[i]; });
  }
});
