'use strict';

const search = document.querySelector('input');
const result = document.querySelector('[role=status]');
const sections = Array.from(document.querySelectorAll('section'), (section) => ({
  section,
  entries: Array.from(section.querySelectorAll('article'), (article) => ({
    article,
    text: [section.querySelector('h2'), ...article.querySelectorAll('h3,p')]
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
document.addEventListener('click', (event) => {
  if (event.target.closest('a[href^="#"]')) resetSearch();
});
window.addEventListener('hashchange', resetSearch);
window.addEventListener('pageshow', filter);
