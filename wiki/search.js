'use strict';

const search = document.querySelector('input');
const result = document.querySelector('[role=status]');
const sections = Array.from(document.querySelectorAll('section'), (section) => ({
  section,
  entries: Array.from(section.querySelectorAll('article'), (article) => ({
    article,
    text: [section.querySelector('h2'), ...article.querySelectorAll('h3,p,th,td')]
      .map((node) => node.textContent)
      .join(' ')
      .toLowerCase(),
  })),
}));

function filter() {
  const query = search.value.trim().toLowerCase();
  const terms = query.split(/\s+/);
  let total = 0;
  for (const { section, entries } of sections) {
    const before = total;
    for (const { article, text } of entries) {
      article.hidden = !terms.every((term) => text.includes(term));
      if (!article.hidden) total++;
    }
    section.hidden = total === before;
  }
  result.textContent = !query
    ? ''
    : total
      ? total + (total === 1 ? ' match' : ' matches')
      : 'No matches. Try a shorter word.';
}
search.addEventListener('input', () => {
  filter();
  if (search.value.trim() || search.getBoundingClientRect().top <= 16) {
    document.querySelector('main').scrollIntoView();
  }
});
function resetSearch() {
  search.value = '';
  filter();
}
search.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    resetSearch();
    window.scrollTo(0, 0);
  }
});
/* The addresses of the links just followed. The browser reports each one a moment after the click, when the search is
   already cleared and may hold new words. Any other change of address, such as going back, clears it then. */
const followed = [];
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link) return;
  resetSearch();
  const elsewhere = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
  if (!elsewhere && link.hash !== location.hash) followed.push(link.hash);
});
window.addEventListener('hashchange', (event) => {
  const at = followed.indexOf(new URL(event.newURL).hash);
  followed.splice(0, at < 0 ? followed.length : at + 1);
  if (at < 0) resetSearch();
});
window.addEventListener('pageshow', filter);
