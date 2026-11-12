import { useEffect } from 'react';

// Sets <meta name="..."> for the current page and restores the previous value when leaving the page
const setMeta = (name, content) => {
  let el = document.head.querySelector(`meta[name="${name}"]`);
  const created = !el;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('name', name);
    document.head.appendChild(el);
  }
  const previous = el.getAttribute('content');
  el.setAttribute('content', content);
  return () => {
    if (created) el.remove();
    else if (previous !== null) el.setAttribute('content', previous);
  };
};

// Per-page browser tab title + description. noindex keeps private pages out of search results.
export default function usePageMeta({ title, description, noindex = false }) {
  useEffect(() => {
    const previousTitle = document.title;
    if (title) document.title = title;
    const restore = [];
    if (description) restore.push(setMeta('description', description));
    if (noindex) restore.push(setMeta('robots', 'noindex, nofollow'));
    return () => {
      document.title = previousTitle;
      restore.forEach((undo) => undo());
    };
  }, [title, description, noindex]);
}