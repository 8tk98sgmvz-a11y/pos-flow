const OPEN = 'pos-search-open';
const CLOSE = 'pos-search-close';

export function openSearch() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(OPEN));
}

export function closeSearch() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event(CLOSE));
}

export function onSearchOpen(cb: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(OPEN, cb);
  return () => window.removeEventListener(OPEN, cb);
}

export function onSearchClose(cb: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(CLOSE, cb);
  return () => window.removeEventListener(CLOSE, cb);
}
