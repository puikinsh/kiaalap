// Local demo preferences. Keep interactions usable when storage is disabled.
function readState(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

export function saveState(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The current page still reflects the selection.
  }
}

export function watchState(key, render) {
  const sync = () => render(readState(key));
  window.addEventListener('storage', (event) => {
    if (!event.key || event.key === key) sync();
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) sync();
  });
  sync();
}

// Use a foreground with sufficient contrast even for custom pale accents.
function applyAccent() {
  watchState('kiaalap-desk-appearance-v1', (data) => {
    const root = document.documentElement;
    const color = data?.accent;
    if (typeof color !== 'string' || !/^#[a-f0-9]{6}$/i.test(color)) {
      root.removeAttribute('data-native-accent');
      root.style.removeProperty('--native-accent');
      root.style.removeProperty('--native-ink');
      return;
    }
    const [r, g, b] = color
      .slice(1)
      .match(/../g)
      .map((pair) => {
        const n = parseInt(pair, 16) / 255;
        return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
      });
    const brightness = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    root.dataset.nativeAccent = color;
    root.style.setProperty('--native-accent', color);
    root.style.setProperty('--native-ink', brightness > 0.179 ? '#000' : '#fff');
  });
}

function trackNotifications(toggle, badge, entries, action) {
  if (!toggle || !badge || !action || !entries.length) return;
  const key = 'kiaalap.notifications.v1';
  let read;
  function render() {
    const unread = entries.filter((entry) => !read.has(entry.dataset.notice)).length;
    badge.textContent = String(unread);
    badge.hidden = !unread;
    toggle.setAttribute('aria-label', 'Notifications, ' + unread + ' unread');
    action.textContent = unread ? 'Mark all read' : 'Mark all unread';
    entries.forEach((entry) => {
      const seen = read.has(entry.dataset.notice);
      entry.classList.toggle('notice-read', seen);
      entry.setAttribute(
        'aria-label',
        (seen ? 'Read. ' : 'Unread. ') + entry.textContent.trim().replace(/\s+/g, ' ')
      );
    });
  }
  function save() {
    saveState(key, [...read]);
    render();
  }
  watchState(key, (stored) => {
    read = new Set(Array.isArray(stored) ? stored : []);
    render();
  });
  entries.forEach((entry) =>
    entry.addEventListener('click', () => {
      read.add(entry.dataset.notice);
      save();
    })
  );
  action.addEventListener('click', (event) => {
    event.stopPropagation();
    if (entries.every((entry) => read.has(entry.dataset.notice))) read.clear();
    else entries.forEach((entry) => read.add(entry.dataset.notice));
    save();
  });
}

export function initCampus() {
  applyAccent();
  const toggle = document.getElementById('notificationsToggle');
  if (!toggle) return;
  trackNotifications(
    toggle,
    toggle.querySelector('.badge'),
    [...document.querySelectorAll('.top-navbar [data-notice]')],
    document.getElementById('markNotifications')
  );
}

// Search actual campus navigation so a renamed page stays discoverable.

// Preserve the page shortcuts and add up to three matching local records.
function appendRecordSearch(input, list) {
  const clean = () => input.value.trim().toLowerCase();
  const query = clean();
  const action = document.createElement('button');
  action.type = 'button';
  action.className = 'dropdown-item text-wrap';
  action.dataset.recordSearch = '';
  action.textContent = ({
    es: 'Buscar registros y favoritos',
    ar: 'البحث في السجلات والمفضلة',
  })[document.documentElement.lang] || 'Search records and pins';
  action.onclick = () => {
    const value = input.value.trim();
    document.getElementById('closeSearch').click();
    window.dashboardFlows.open(value);
  };
  const first = document.createElement('li');
  first.append(action);
  list.prepend(first);
  if (query.length < 2) return;
  window.dashboardRecords(query).then((rows) => {
    if (!action.isConnected || clean() !== query) return;
    const matches = rows.filter((item) =>
      [item.title, item.detail, item.keywords].join(' ').toLowerCase().includes(query)
    );
    if (!matches.length) return;
    list.querySelector('[role="status"]')?.remove();
    const links = matches.slice(0, 3).map((item) => {
      const link = document.createElement('a');
      link.className = 'dropdown-item text-truncate';
      link.href = item.href;
      link.textContent = item.group + ' · ' + item.title;
      link.translate = false;
      const row = document.createElement('li');
      row.append(link);
      return row;
    });
    first.after(...links);
  });
}

export function initPageResults(input, list) {
  if (!input || !list) return;
  const pages = new Map();
  document.querySelectorAll('.sidebar-nav a[href$=".html"], #campusTools a').forEach((link) => {
    pages.set(link.getAttribute('href'), link);
  });
  input.addEventListener('input', () => {
    const query = input.value.trim().toLowerCase();
    list.replaceChildren();
    list.classList.toggle('show', !!query);
    if (!query) return;
    const matches = [...pages]
      .map(([url, source]) => [url, source.textContent?.trim() || source])
      .filter(([, label]) => label.toLowerCase().includes(query));
    for (const [url, label] of matches) {
      const row = document.createElement('li');
      const link = document.createElement('a');
      link.className = 'dropdown-item';
      link.href = url;
      link.textContent = label;
      row.append(link);
      list.append(row);
    }
    if (!matches.length) {
      const empty = document.createElement('li');
      empty.className = 'dropdown-header';
      empty.textContent = 'No matching pages';
      empty.setAttribute('role', 'status');
      list.append(empty);
    }
    appendRecordSearch(input, list);
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      (list.querySelector('a') || list.querySelector('button'))?.click();
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      list.querySelector('button, a')?.focus();
    }
  });
  list.addEventListener('keydown', (event) => {
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    const row = event.target.closest('li');
    if (event.key === 'ArrowDown') row?.nextElementSibling?.querySelector('button, a')?.focus();
    else (row?.previousElementSibling?.querySelector('button, a') || input).focus();
  });
}
