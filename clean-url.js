// Keep shared addresses tidy even when a referring service appends a source tag.
// Preserve campaign parameters, other query values, fragments and history state.
(() => {
  const url = new URL(location.href);
  if (!url.searchParams.getAll('utm_source').includes('chatgpt.com')) return;
  url.searchParams.delete('utm_source', 'chatgpt.com');
  history.replaceState(history.state, '', url.href);
})();
