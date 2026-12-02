const aliases = {
  Economy: /\b(tax\w*|econom\w*)\b/i,
  Healthcare: /\b(health\w*|hospitals?)\b/i,
  Energy: /\b(energy|renewables?|climate)\b/i,
  Education: /\b(education|teachers?|schools?)\b/i,
  Infrastructure: /\b(infrastructure|broadband|internet|connectivity)\b/i,
  'Public safety': /\b(safety|police|officers?)\b/i,
};

function element(tag, value, className) {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  if (className) node.className = className;
  return node;
}

function evidence(policy) {
  if (!policy.update) return 'No update recorded.';
  const {text, current, target} = policy.update;
  return current === undefined ? text : `${text} (${current} of ${target} pledged).`;
}

const records = candidates.flatMap(candidate => candidate.policies.map((policy, index) => ({
  ...policy,
  candidate,
  id: `${candidate.id}-${index + 1}`,
})));

function retrieve(question) {
  const mentions = candidates.filter(({name}) => name.split(' ').some(part =>
    new RegExp(`\\b${part}\\b`, 'i').test(question)));
  const topics = Object.keys(aliases).filter(topic => aliases[topic].test(question));
  const browse = /\b(compare|both|pledges?|promises?|progress|updates?|achievements?|candidates?)\b/i;
  if (!mentions.length && !topics.length && !browse.test(question)) return [];
  const missing = /\b(no|missing|without) (?:recorded )?updates?\b/i.test(question);
  const progress = /\b(progress|achievements?)\b/i.test(question);
  return records.filter(record =>
    (missing ? !record.update : !progress || Boolean(record.update)) &&
    (!mentions.length || mentions.includes(record.candidate)) &&
    (!topics.length || topics.includes(record.topic)));
}

const topicSelect = document.querySelector('#topics');
const updates = document.querySelector('#updates');
const matrix = document.querySelector('#matrix');
const list = document.querySelector('#reading-list');
const download = document.querySelector('#download');
const saveStatus = document.querySelector('#save-status');
const storageKey = 'civic-lens-saved-v2';
const saved = new Set();

try {
  const previous = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (Array.isArray(previous)) {
    for (const record of records) if (previous.includes(record.id)) saved.add(record.id);
  }
} catch {
  // The reading list can still work in memory.
}

for (const candidate of candidates) {
  const figure = element('figure');
  const image = element('img');
  image.src = `images/${candidate.id}.webp`;
  image.alt = '';
  const caption = element('figcaption', candidate.name);
  caption.append(element('small', candidate.party));
  figure.append(image, caption);
  document.querySelector('#portraits').append(figure);
}

for (const topic of Object.keys(aliases)) topicSelect.add(new Option(topic, topic));

function saveButton(record) {
  const button = element('button');
  button.type = 'button';
  button.dataset.save = record.id;
  button.addEventListener('click', () => {
    if (saved.has(record.id)) saved.delete(record.id);
    else saved.add(record.id);
    const message = saved.has(record.id) ? 'Pledge saved.' : 'Pledge removed.';
    try {
      localStorage.setItem(storageKey, JSON.stringify([...saved]));
      saveStatus.textContent = message;
    } catch {
      saveStatus.textContent = message + ' Browser storage is unavailable.';
    }
    renderSaved();
    if (!button.isConnected) document.querySelector('#saved h2').focus();
  });
  return button;
}

function recordLink(record) {
  const link = element('a', 'View pledge ↗');
  link.href = '#' + record.id;
  link.addEventListener('click', () => {
    topicSelect.value = '';
    updates.value = '';
    renderMatrix();
    syncButtons();
  });
  return link;
}

function renderMatrix() {
  const visible = records.filter(record =>
    (!topicSelect.value || record.topic === topicSelect.value) &&
    (!updates.value || Boolean(record.update) === (updates.value === 'updated')));
  matrix.replaceChildren();
  document.querySelector('#results').textContent = `${visible.length} of ${records.length} pledges`;
  if (!visible.length) {
    matrix.append(element('p', 'No pledges match these filters.'));
    return;
  }

  for (const topic of new Set(visible.map(record => record.topic))) {
    const row = element('section', '', 'matrix-row');
    row.append(element('h3', topic));
    for (const candidate of candidates) {
      const record = visible.find(item => item.topic === topic && item.candidate === candidate);
      const card = element('article');
      card.append(element('p', candidate.name, 'muted'));
      if (record) {
        card.id = record.id;
        card.append(element('p', record.pledge, 'record-title'),
          element('span', record.update ? 'Update recorded' : 'No update recorded',
            record.update ? 'marker' : 'marker missing'));
        if (record.update) card.append(element('p', evidence(record)));
        if (record.update?.target) {
          const bar = element('progress');
          bar.max = record.update.target;
          bar.value = record.update.current;
          bar.setAttribute('aria-label', 'Hospitals built toward pledge');
          card.append(bar);
        }
        const actions = element('div', '', 'record-actions');
        actions.append(saveButton(record));
        card.append(actions);
      } else {
        const exists = records.some(item => item.topic === topic && item.candidate === candidate);
        card.append(element('p', exists ? 'Hidden by evidence filter' : 'No pledge in this dataset', 'empty'));
      }
      row.append(card);
    }
    matrix.append(row);
  }
}

function syncButtons() {
  for (const button of document.querySelectorAll('[data-save]')) {
    const record = records.find(item => item.id === button.dataset.save);
    const active = saved.has(record.id);
    button.textContent = active ? 'Remove saved pledge' : 'Save pledge';
    button.setAttribute('aria-label', `${button.textContent}: ${record.pledge}`);
    button.setAttribute('aria-pressed', String(active));
  }
}

function renderSaved() {
  list.replaceChildren();
  document.querySelector('#saved-count').textContent = saved.size;
  download.disabled = saved.size === 0;
  if (!saved.size) list.append(element('p', 'Save a pledge from the tracker or your search results to see it here.'));
  for (const record of records.filter(item => saved.has(item.id))) {
    const card = element('article', '', 'saved-item');
    const actions = element('div', '', 'record-actions');
    actions.append(recordLink(record), document.createTextNode(' '), saveButton(record));
    card.append(element('h3', record.pledge), element('p', `${record.candidate.name} · ${record.topic}`), actions);
    list.append(card);
  }
  syncButtons();
}

function refreshMatrix() {
  renderMatrix();
  syncButtons();
}

for (const select of [topicSelect, updates]) select.addEventListener('change', refreshMatrix);
document.querySelector('#reset').addEventListener('click', () => {
  topicSelect.value = '';
  updates.value = '';
  refreshMatrix();
});

const input = document.querySelector('#question');
const answer = document.querySelector('#answer');
function showAnswer() {
  const matches = retrieve(input.value.trim());
  answer.replaceChildren();
  document.querySelector('#status').textContent = matches.length
    ? `${matches.length} ${matches.length === 1 ? 'record' : 'records'} found.`
    : 'No matching records. Try a candidate name or a topic like energy.';
  for (const record of matches) {
    const entry = element('article', '', 'answer-item');
    const actions = element('div', '', 'record-actions');
    actions.append(recordLink(record), document.createTextNode(' '), saveButton(record));
    entry.append(element('h3', `${record.candidate.name} · ${record.topic}`),
      element('p', record.pledge), element('p', evidence(record)), actions);
    answer.append(entry);
  }
  syncButtons();
}

document.querySelector('#question-form').addEventListener('submit', event => {
  event.preventDefault();
  showAnswer();
});
for (const button of document.querySelectorAll('.examples button')) {
  button.addEventListener('click', () => {
    input.value = button.textContent;
    showAnswer();
  });
}

download.addEventListener('click', () => {
  const rows = [['Candidate', 'Topic', 'Pledge', 'Evidence']];
  for (const record of records.filter(item => saved.has(item.id))) {
    rows.push([record.candidate.name, record.topic, record.pledge, evidence(record)]);
  }
  const csv = rows.map(row => row.map(value => '"' + value.replaceAll('"', '""') + '"').join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], {type: 'text/csv;charset=utf-8'}));
  const link = element('a');
  link.href = url;
  link.download = 'civic-lens-saved-pledges.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

renderMatrix();
renderSaved();
