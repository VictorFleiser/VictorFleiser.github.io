const state = {
  tags: [],
  projects: [],
  selected: new Set(),
  expanded: new Set(),
  language: 'en'
};

const ENABLE_FILTER_TAG_EXPANSION = false;

const container = document.querySelector('.projects-grid');
const filtersContainer = document.querySelector('#filters');
const languageSelect = document.querySelector('#language-select');

function translate(key) {
  return SITE_TRANSLATIONS[state.language]?.[key]
    ?? SITE_TRANSLATIONS.en[key]
    ?? key;
}

function localizedValue(value) {
  if (typeof value === 'string') return value;
  return value?.[state.language] ?? value?.en ?? '';
}

function localizedLabel(type, value) {
  const key = `${type}.${value}`;
  return translate(key) === key ? value : translate(key);
}

function updateLocalizedContent() {
  document.documentElement.lang = state.language;
  document.querySelectorAll('[data-i18n]').forEach(element => {
    const key = element.dataset.i18n;
    element.textContent = translate(key);
    if (element.matches('select')) element.setAttribute('aria-label', translate(key));
  });
  document.querySelector('.site-nav')
    .setAttribute('aria-label', translate('nav.label'));
  languageSelect.setAttribute('aria-label', translate('language.label'));
  filtersContainer.setAttribute('aria-label', translate('filters.title'));
}

function buildLanguageOptions() {
  languageSelect.innerHTML = Object.entries(SITE_LANGUAGES)
    .map(([code, language]) =>
      `<option value="${code}">${language.flag} ${language.name}</option>`
    )
    .join('');
  languageSelect.value = state.language;
}

async function loadData() {
  const [tagsResponse, projectsResponse] = await Promise.all([
    fetch('tags.json'),
    fetch('projects.json')
  ]);
  if (!tagsResponse.ok || !projectsResponse.ok) {
    throw new Error('Unable to load portfolio data.');
  }
  const [tags, projects] = await Promise.all([
    tagsResponse.json(),
    projectsResponse.json()
  ]);
  state.tags = tags;
  state.projects = projects;
  buildLanguageOptions();
  updateLocalizedContent();
  buildFilters();
  renderProjects();
}

function buildFilters() {
  const groups = {};
  for (const tag of state.tags) {
    if (!groups[tag.category]) groups[tag.category] = [];
    groups[tag.category].push(tag);
  }

  filtersContainer.innerHTML = `
    <h3 class="filters-title" data-i18n="filters.title">${translate('filters.title')}</h3>
    <div class="filter-groups">
      ${Object.entries(groups)
        .map(([category, tags]) => renderFilterColumn(category, tags))
        .join('')}
    </div>`;
  restoreSelectedFilters();
}

function renderFilterColumn(category, tags) {
  const expanded = state.expanded.has(category);
  const visibleTags = ENABLE_FILTER_TAG_EXPANSION && !expanded
    ? tags.slice(0, 3)
    : tags;
  const hasMore = ENABLE_FILTER_TAG_EXPANSION && tags.length > 3;
  const options = visibleTags.map(tag => {
    const label = localizedLabel('tag', tag.name);
    return `
      <label class="filter-option">
        <input type="checkbox" value="${tag.name}">
        <img src="${tag.logo}" alt="">
        <span>${label}</span>
      </label>`;
  }).join('');

  const toggleButton = hasMore
    ? `<button class="toggle-btn" data-category="${category}">
        ${expanded ? '–' : '+'}
      </button>`
    : '';

  return `
    <div class="filter-column" data-category="${category}">
      <h4>${localizedLabel('category', category)}</h4>
      <div class="filter-options">${options}</div>
      ${toggleButton}
    </div>`;
}

function restoreSelectedFilters() {
  for (const name of state.selected) {
    const input = filtersContainer.querySelector(`input[value="${CSS.escape(name)}"]`);
    if (input) input.checked = true;
  }
}

function onToggleExpand(event) {
  if (!ENABLE_FILTER_TAG_EXPANSION) return;
  const button = event.target.closest('.toggle-btn');
  if (!button) return;
  const category = button.dataset.category;
  if (state.expanded.has(category)) state.expanded.delete(category);
  else state.expanded.add(category);
  buildFilters();
}

function onFilterChange(event) {
  if (event.target.tagName !== 'INPUT') return;
  const value = event.target.value;
  if (event.target.checked) state.selected.add(value);
  else state.selected.delete(value);
  renderProjects();
}

function parseMarkdownBasics(text) {
  return text
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/\n/g, '<br>');
}

function renderProjects() {
  const projectLinkFields = [
    { field: 'link', label: 'link.repository' },
    { field: 'report', label: 'link.report' },
    { field: 'slides', label: 'link.slides' }
  ];
  const activeTags = Array.from(state.selected);
  const filtered = !activeTags.length
    ? state.projects
    : state.projects.filter(project =>
      project.tags.some(tag => activeTags.includes(tag))
    );

  container.innerHTML = filtered.map(project => {
    const title = localizedValue(project.title);
    const description = parseMarkdownBasics(localizedValue(project.description));
    const tagLogos = project.tags.map(name => {
      const tag = state.tags.find(item => item.name === name);
      if (!tag) return '';
      const label = localizedLabel('tag', name);
      return `<img src="${tag.logo}" alt="${label}" title="${label}" aria-label="${label}">`;
    }).join('');
    const projectLinks = projectLinkFields
      .filter(({ field }) => typeof project[field] === 'string' && project[field].trim())
      .map(({ field, label }) => `
        <a class="project-link" href="${project[field]}" target="_blank" rel="noopener noreferrer">${translate(label)}</a>`
      ).join('');

    return `
      <article class="project">
        <img src="${project.image}" alt="${title}">
        <div class="project-info">
          <div class="project-tags">${tagLogos}</div>
          <div class="project-date">${project.date}</div>
        </div>
        <div class="overlay">
          <h3>${title}</h3>
          <p>${description}</p>
          ${projectLinks ? `<div class="project-links">${projectLinks}</div>` : ''}
        </div>
      </article>`;
  }).join('');
}

function onLanguageChange(event) {
  state.language = event.target.value;
  updateLocalizedContent();
  buildFilters();
  renderProjects();
}

filtersContainer.addEventListener('change', onFilterChange);
filtersContainer.addEventListener('click', onToggleExpand);
languageSelect.addEventListener('change', onLanguageChange);
loadData().catch(error => {
  console.error(error);
});
