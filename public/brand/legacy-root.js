// Preserve the former app root's configured timer and shared-scene links.
const query = new URLSearchParams(location.search);
const fragment = new URLSearchParams(location.hash.slice(1));
if (
  ["mode", "minutes", "preset", "environment", "panel", "sound"].some((key) =>
    query.has(key),
  ) ||
  fragment.has("environment")
) {
  location.replace("/focus/" + location.search + location.hash);
}
