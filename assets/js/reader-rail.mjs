// Only move the inner scroll container. Never move the document or keyboard focus.
export function reveal(rail, link) {
  if (!rail || !link || !link.getClientRects().length || rail.scrollHeight <= rail.clientHeight) return;
  const box = rail.getBoundingClientRect();
  const item = link.getBoundingClientRect();
  if (item.top < box.top + 4 || item.bottom > box.bottom - 4) {
    rail.scrollTop += item.top - box.top - (rail.clientHeight - item.height) / 2;
  }
}

export function followPage(rail) {
  if (!rail) return;
  const current = rail.querySelector('[aria-current="page"]');
  if (!current) return;
  const align = () => reveal(rail, current);
  document.fonts.ready.then(align);
  new ResizeObserver(align).observe(rail);
}
