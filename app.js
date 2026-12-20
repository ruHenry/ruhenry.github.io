'use strict';

const $ = selector => document.querySelector(selector);
const search = $('#query');
const filters = [...document.querySelectorAll('[data-filter]')];
const views = [...document.querySelectorAll('[data-view]')];
let category = 'all';
let toastTimer;

function announce(message) {
  $('#toast').textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('#toast').textContent = ''; }, 2300);
}

function save(key, value) {
  try {
    localStorage.setItem('rh.' + key, value);
    return true;
  } catch {
    announce('浏览器未允许存储，本次更改仅在当前页有效');
    return false;
  }
}

function normalize(value) {
  return value.normalize('NFKC').trim().toLowerCase();
}

// 用原始 HTML 生成索引，脚本不可用时也能访问所有链接。
function prepareSite(card) {
  const { id } = card;
  const { group, tags } = card.dataset;
  const name = card.querySelector('h2').textContent;
  const keywords = group === 'movie' ? '影视剧集 电影 电视剧' : '小说阅读 读书';
  const domains = [...card.querySelectorAll('a')].map(link => link.hostname);
  const index = normalize([card.textContent, tags, keywords, ...domains].join(' '));
  const star = $('#favorite').content.firstElementChild.cloneNode(true);
  star.setAttribute('aria-label', '收藏' + name);
  star.onclick = () => toggleFavorite(id);
  card.append(star);
  return { card, id, name, group, index, star };
}

const sites = [...document.querySelectorAll('#sites article')].map(prepareSite);

function loadFavorites() {
  const ids = (read('favorites') || '').split(',');
  return new Set(ids.filter(id => sites.some(site => site.id === id)));
}

let favorites = loadFavorites();

function toggleFavorite(id) {
  const adding = !favorites.has(id);
  if (adding) favorites.add(id);
  else favorites.delete(id);

  if (save('favorites', [...favorites].join(','))) {
    announce(adding ? '已收藏到此浏览器' : '已取消收藏');
  }
  render();
  if (category === 'star') {
    const visible = sites.filter(site => !site.card.hidden);
    const position = sites.findIndex(site => site.id === id);
    const next = sites.slice(position + 1).find(site => !site.card.hidden);
    (next?.star || visible.at(-1)?.star || $('#reset')).focus();
  }
}

function render() {
  const terms = normalize(search.value).split(/\s+/);
  let count = 0;
  for (const { card, id, name, group, index, star } of sites) {
    const saved = favorites.has(id);
    const matches = category === 'all' || category === group || (category === 'star' && saved);
    card.hidden = !matches || !terms.every(term => index.includes(term));
    if (!card.hidden) count++;
    star.setAttribute('aria-pressed', saved);
    star.title = (saved ? '取消收藏' : '收藏') + name;
  }
  for (const button of filters) {
    button.setAttribute('aria-pressed', button.dataset.filter === category);
  }
  $('kbd').hidden = Boolean(search.value);
  $('#clear').hidden = !search.value;
  $('#empty').hidden = count > 0;
  const message = category === 'star' && !favorites.size
    ? '点亮网站右上角的星标，就能在这里找到它。'
    : '没有匹配的网站，试试其他关键词或分类。';
  $('#empty p').textContent = message;
  $('#count').textContent = count ? '共 ' + count + ' 个网站' : message;
}

function syncCategory() {
  const hash = location.hash.slice(1);
  category = filters.some(button => button.dataset.filter === hash) ? hash : 'all';
  render();
}

function selectCategory(next) {
  if (category === next) return;
  const url = new URL(location.href);
  url.hash = next === 'all' ? '' : next;
  history.pushState(null, '', url);
  syncCategory();
}

for (const button of filters) {
  button.onclick = () => selectCategory(button.dataset.filter);
}
window.addEventListener('hashchange', syncCategory);

function clearSearch() {
  search.value = '';
  render();
  search.focus();
}

$('#clear').onclick = clearSearch;
$('#reset').onclick = () => {
  selectCategory('all');
  clearSearch();
};
search.oninput = render;
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
  if (event.key === '/' && event.target !== search) {
    event.preventDefault();
    search.focus();
  }
  if (event.key === 'Escape' && event.target === search) {
    event.preventDefault();
    clearSearch();
  }
});

function setView(value) {
  const view = value === 'list' ? 'list' : 'grid';
  $('#sites').classList.toggle('list', view === 'list');
  for (const button of views) {
    button.setAttribute('aria-pressed', button.dataset.view === view);
  }
}
for (const button of views) {
  button.onclick = () => {
    setView(button.dataset.view);
    save('view', button.dataset.view);
  };
}

function syncTheme(mode) {
  setTheme(mode);
  $('#theme').setAttribute('aria-pressed', document.documentElement.dataset.theme === 'dark');
}
$('#theme').onclick = () => {
  const mode = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  syncTheme(mode);
  save('theme', mode);
};
systemTheme.onchange = () => syncTheme(read('theme'));

// 其他标签页更新收藏或显示偏好时，同步当前页。
window.addEventListener('storage', ({ key }) => {
  if (!key || key === 'rh.theme') syncTheme(read('theme'));
  if (!key || key === 'rh.view') setView(read('view'));
  if (!key || key === 'rh.favorites') {
    favorites = loadFavorites();
    render();
  }
});

syncTheme(read('theme'));
setView(read('view'));
syncCategory();
document.documentElement.classList.add('js');
