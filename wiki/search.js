'use strict';

const input = document.querySelector('input');
const message = document.querySelector('[role=status]');
const results = document.querySelector('#results');
const main = document.querySelector('main');
const normalize = (value) => value.trim().toLowerCase().replaceAll('’', "'").replace(/\s+/g, ' ');
let directory;
let loading = false;

function load() {
  if (loading) return;
  loading = true;
  const script = document.createElement('script');
  script.src = 'directory.js';
  script.onerror = () => {
    loading = false;
    message.textContent = 'Search could not load. Try again or browse the indexes.';
  };
  document.head.append(script);
}

function showDirectory(rows) {
  directory = rows.map(([slug, title, group, aliases, text, facts = []]) => {
    const [page, hash] = slug.split('#');
    return {
      facts,
      slug,
      title,
      group,
      url: page + '.html' + (hash ? '#' + hash : ''),
      name: normalize(title),
      aliases: aliases.map(normalize),
      body: normalize([title, group, ...aliases, text].join(' ')),
    };
  });
  filter();
  bookmark();
}

function bookmark() {
  if (!location.hash || !/(\/|\/index\.html)$/.test(location.pathname)) return;
  let id = location.hash.slice(1);
  try {
    id = decodeURIComponent(id);
  } catch {
    /* Unknown bookmark. */
  }
  if (document.getElementById(id) || input.value) return;
  if (!directory) {
    load();
    return;
  }
  const found = directory.find((row) => row.slug === id);
  if (found) location.replace(found.url);
  else message.textContent = 'Page not found. Search for its name or browse below.';
}

/* Allow a single missing, extra, substituted or transposed letter in a title word. */
function near(word, candidate) {
  if (word.length < 4 || Math.abs(word.length - candidate.length) > 1) return false;
  let i = 0;
  while (i < word.length && word[i] === candidate[i]) i++;
  if (word.length !== candidate.length) {
    return (
      word.slice(i + Number(word.length > candidate.length)) ===
      candidate.slice(i + Number(candidate.length > word.length))
    );
  }
  return (
    word.slice(i + 1) === candidate.slice(i + 1) ||
    (word[i] === candidate[i + 1] &&
      word[i + 1] === candidate[i] &&
      word.slice(i + 2) === candidate.slice(i + 2))
  );
}

function filter() {
  const raw = normalize(input.value);
  const words = raw
    .replace(/[?!.,]+$/u, '')
    .split(' ')
    .filter((word) => !/^(how|do|does|i|where|can|to|a|an|the|is|get|what|my)$/.test(word));
  const making = words.length > 1 && /^(make|craft|brew)$/.test(words[0]);
  const finding = words.length > 1 && words[0] === 'find';
  if (making || finding) words.shift();
  const query = words.join(' ').replace(/\bpotions?\b/g, 'draught') || raw;
  results.replaceChildren();
  results.hidden = !query;
  main.hidden = !!query;
  if (!query) {
    message.textContent = '';
    return;
  }
  if (!directory) {
    message.textContent = 'Searching…';
    load();
    return;
  }
  const terms = query.split(' ');
  const matches = [];
  for (const row of directory) {
    const { name, aliases, body, group } = row;
    if (
      !terms.every(
        (term) => body.includes(term) || (term === 'weakness' && body.includes('weak to')),
      )
    )
      continue;
    let score = 5;
    if (name === raw || name === query) score = 0;
    else if (aliases.includes(query)) score = 1;
    else if (name.startsWith(query) || query.startsWith(name + ' ')) score = 2;
    else if (terms.every((term) => name.includes(term))) score = 3;
    else if (terms.some((term) => name.includes(term))) score = 4;
    if (raw !== query && group === 'What’s in' && aliases.includes(query)) score = -1;
    if (making && group === 'Recipes') score -= 2;
    if (finding && group === 'Materials' && name.startsWith(query)) score -= 2;
    if (group === 'What’s new') score += 10;
    matches.push({ row, score });
  }
  if (!matches.length && terms.some((term) => term.length >= 4)) {
    for (const row of directory) {
      const parts = row.name.split(' ');
      if (terms.every((term) => parts.some((part) => part.startsWith(term) || near(term, part))))
        matches.push({ row, score: parts.length - Number(making && row.group === 'Recipes') });
    }
  }
  matches.sort((a, b) => a.score - b.score);
  for (const { row, score } of matches) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    const group = document.createElement('small');
    group.textContent = row.group;
    a.href = row.url;
    a.append(row.title, ' ', group);
    if (score <= 2 && row.facts.length) {
      const summary = document.createElement('span');
      summary.textContent = row.facts.join(' ');
      a.append(summary);
    }
    li.append(a);
    results.append(li);
  }
  message.textContent = matches.length
    ? matches.length + (matches.length === 1 ? ' match' : ' matches')
    : 'No matches. Try a shorter name or clear search to browse.';
}
function clearSearch() {
  input.value = '';
  filter();
}
input.addEventListener('focus', load);
input.addEventListener('input', filter);
document.addEventListener('keydown', (event) => {
  const el = event.target;
  if (event.isComposing || !(el === input || results.contains(el))) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    clearSearch();
    input.focus();
  } else if (event.key === 'Enter' && el === input) {
    results.querySelector('a')?.click();
  } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const down = event.key === 'ArrowDown';
    const next =
      el === input
        ? results.firstElementChild
        : down
          ? el.parentElement.nextElementSibling
          : el.parentElement.previousElementSibling;
    if (next) next.firstElementChild.focus();
    else if (!down) input.focus();
  }
});
window.addEventListener('hashchange', () => {
  clearSearch();
  bookmark();
});
window.addEventListener('pageshow', (event) => {
  if (event.persisted) clearSearch();
});
bookmark();
