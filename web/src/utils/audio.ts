const RELEASE_BASE = "https://github.com/vegro09/7kwate/releases/download/audio-v1";

/**
 * Resolve a local `/audio/<book>/<file>.mp3` path to the GitHub Release asset URL.
 */
export function resolveAudioUrl(url: string): string {
  if (!url) return url;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;

  const cleaned = url.replace(/^\/+audio\//, "");
  const assetName = cleaned.replace(/\//g, "__");
  return `${RELEASE_BASE}/${assetName}`;
}
