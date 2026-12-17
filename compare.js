(function () {
  'use strict';
  const get = (id) => document.getElementById(id);
  const labels = JSON.parse(get('labels').textContent);
  const sample = JSON.parse(get('demo').textContent);
  const form = get('checker');
  const topics = get('topics');
  const known = get('known');
  const notice = get('notice');
  const results = get('results');
  const number = new Intl.NumberFormat(document.documentElement.lang);
  const read = (value) => {
    const distinct = new Map();
    for (const item of value.split(/[,\r\n]+/)) {
      const topic = item.trim().replace(/\s+/g, ' ');
      const key = topic.normalize('NFC').toLocaleLowerCase(document.documentElement.lang);
      if (key && !distinct.has(key)) distinct.set(key, topic);
    }
    return distinct;
  };
  const restore = () => {
    [topics.value, known.value] = sample;
    notice.hidden = true;
    results.hidden = true;
    get('rows').replaceChildren();
    get('count').textContent = '';
  };
  get('reset').addEventListener('click', restore);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const recurring = read(topics.value);
    const confirmed = read(known.value);
    if (!recurring.size || recurring.size > 50 || confirmed.size > 50 || topics.value.length > 2000 || known.value.length > 2000) {
      results.hidden = true;
      notice.textContent = recurring.size ? labels.more : labels.missing;
      notice.hidden = false;
      return;
    }
    notice.hidden = true;
    let covered = 0;
    const rows = [];
    for (const [key, topic] of recurring) {
      const matched = confirmed.has(key);
      if (matched) covered++;
      const row = document.createElement('tr');
      const label = document.createElement('th');
      label.scope = 'row';
      label.textContent = topic;
      const status = document.createElement('td');
      status.textContent = matched ? labels.covered : labels.gap;
      row.append(label, status);
      rows.push(row);
    }
    get('rows').replaceChildren(...rows);
    const counts = { covered, total: recurring.size, gap: recurring.size - covered };
    get('count').textContent = labels.count.replace(/\{(covered|total|gap)\}/g, (_, key) => number.format(counts[key]));
    results.hidden = false;
    results.focus();
  });
  restore();
  form.hidden = false;
})();
