import { sampleStudents } from './records.js';

// Map visible directory fields to the native add/edit screens. Keep credentials,
// addresses, uploaded files and contact details out of persistent storage.
const page = location.pathname.split('/').pop().split('.')[0];
const params = new URLSearchParams(location.search);
const kind = page.includes('student')
  ? 'student'
  : page.includes('professor')
    ? 'professor'
    : page.includes('course')
      ? 'course'
      : page.includes('department')
        ? 'department'
        : 'library-assets';
const student = kind === 'student',
  professor = kind === 'professor',
  course = kind === 'course',
  department = kind === 'department',
  asset = kind === 'library-assets';
const list = asset ? 'library-assets' : department ? 'departments' : 'all-' + kind + 's';
const store = 'kiaalap.directory.' + kind + '.v1';
const main = document.querySelector('main');
const one = (selector, root = main) => root.querySelector(selector);
const all = (selector, root = main) => [...root.querySelectorAll(selector)];
const t = (en, es, ar) => ({ es, ar })[document.documentElement.lang] || en;
const read = (el) => el?.textContent.trim().replace(/\s+/g, ' ') || '';
const put = (el, text) => {
  if (el && text) {
    el.textContent = text;
    el.translate = false;
    el.style.overflowWrap = 'anywhere';
  }
};
const key = params.get('record') || 'row0';
let records = [];
try {
  const data = JSON.parse(localStorage.getItem(store));
  if (Array.isArray(data)) records = data;
} catch {
  /* The markup remains usable when storage is disabled. */
}
let selected = records.find((item) => item.id === key);
function save() {
  try {
    localStorage.setItem(store, JSON.stringify(records));
    return true;
  } catch {
    window.alert(
      t(
        'Cannot save in this browser',
        'No se puede guardar en este navegador',
        'تعذر الحفظ في المتصفح'
      )
    );
    return false;
  }
}
function remove(item) {
  if (!item || !window.confirm(t('Delete', 'Eliminar', 'حذف') + ' ' + item.name + '?')) return;
  item.deleted = true;
  if (save()) location.assign(list + '.html');
}
function route(item, href) {
  return href + '.html?record=' + encodeURIComponent(item.id);
}
function csv(rows) {
  const quote = (value) =>
    '"' +
    String(value ?? '')
      .replace(/^\s*[+=@\-\t\r]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  const link = document.createElement('a');
  link.href = URL.createObjectURL(
    new Blob([rows.map((row) => row.map(quote).join(',')).join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    })
  );
  link.download = list + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
function details(item) {
  const data = Object.entries(item).filter(
    ([field, value]) => !['sample', 'id', 'deleted'].includes(field) && value
  );
  window.alert(
    data.map(([field, value]) => field.replace(/([A-Z])/g, ' $1') + ' · ' + value).join('\n')
  );
}
function seed(row, i) {
  const text = (sel) => read(one(sel, row));
  const cell = (n) => read(row.cells[n]);
  const item = { id: 'row' + i, sample: i };
  if (student)
    return {
      ...item,
      name: text('h5'),
      department: text('p'),
      studentId: 'STU2024' + String(i + 1).padStart(3, '0'),
      year: [3, 2, 4, 1][i % 4],
    };
  if (professor)
    return {
      ...item,
      name: text('td .fw-medium'),
      department: cell(2),
      position: cell(3),
      employmentType: cell(4),
      status: cell(7),
    };
  if (course)
    return {
      ...item,
      name: text('td:nth-child(3) .fw-semibold'),
      courseCode: cell(1),
      department: cell(3),
      professor: cell(4),
      credits: cell(5),
      status: cell(7),
      semester: ['Fall 2025', 'Spring 2025', 'Summer 2025'][i % 3],
    };
  if (department)
    return {
      ...item,
      name: text('td:nth-child(2) .fw-semibold'),
      head: cell(3).split(' ').slice(0, 3).join(' '),
      status: cell(2),
    };
  return {
    ...item,
    name: text('h6'),
    assetAuthor: text('.card-text').replace(/^by /, ''),
    assetLocation: text('.bi-geo-alt') || read(one('.bi-geo-alt', row)?.parentNode),
    assetCategory: [
      'Books',
      'Books',
      'Books',
      'Journals',
      'Digital Media',
      'Reference Materials',
      'Books',
      'Books',
    ][i],
    status: text('.asset-status'),
  };
}
function directory() {
  const templates = all(
    student ? '.dashboard-grid .dashboard-card.h-100' : asset ? '.asset-card' : 'tbody tr'
  );
  const body = templates[0].parentNode;
  const master = one('#selectAll');
  const search = one('input[type=text]');
  const filters = all('select');
  const pager = one('.pagination');
  const empty = document.createElement('div');
  empty.className = 'text-center p-3 text-muted';
  empty.textContent = t('No matches', 'Sin resultados', 'لا توجد نتائج');
  pager.parentNode.before(empty);
  templates.forEach((row, i) => {
    if (!records.some((item) => item.sample === i)) records.push(seed(row, i));
  });
  save();
  const entries = records.filter((item) => !item.deleted);
  const fields = student
    ? ['department', 'year']
    : course
      ? ['department', 'semester', 'status']
      : department
        ? ['status']
        : ['assetCategory', 'status', 'assetLocation'];
  const pageSize = student || asset ? 4 : 3;
  let pageNumber = 1,
    visible = [],
    matches = [],
    role = 'all';
  const normalize = (text) => String(text).toLowerCase().replace(/[\s-]/g, '');
  const options = filters.map((filter) => [...filter.options].map(read));
  const count = course
    ? all('p.text-muted.mb-0').at(-1)
    : professor
      ? one(
          'small.text-muted',
          pager.closest('.dashboard-card-footer') || pager.parentNode.parentNode
        )
      : null;
  const byId = new Map();
  function linkRows(row, item) {
    all('a[href$=".html"]', row).forEach((link) => {
      link.href = route(item, link.getAttribute('href').replace('.html', ''));
    });
    const action = (icon, fn) => {
      const link = one('.bi-' + icon, row)?.closest('a');
      if (link)
        link.onclick = (e) => {
          e.preventDefault();
          fn(link);
        };
    };
    action('trash', () => remove(item));
    action('envelope', () =>
      location.assign(
        'mailbox-compose.html?recipient=' + encodeURIComponent(read(one('td small', row)))
      )
    );
    if (course) action('people', () => location.assign(route(item, 'course-info') + '#students'));
    if (department) {
      action('eye', () => details(item));
      action('people', () =>
        location.assign('all-professors.html?query=' + encodeURIComponent(item.name))
      );
    }
    const activate = all('.dropdown-item', row).find((el) =>
      one('.bi-check-circle,.bi-play-circle', el)
    );
    if (activate)
      activate.onclick = (e) => {
        e.preventDefault();
        item.status = 'Active';
        if (save()) location.reload();
      };
  }
  function card(item) {
    const row = (templates[item.sample] || templates[0]).cloneNode(true);
    const set = (selector, text) => put(one(selector, row), text);
    if (student) {
      set('h5', item.name);
      set('p', item.department);
      if (item.sample === undefined) set('p.small', item.studentId || '—');
    }
    if (professor) {
      set('td .fw-medium', item.name);
      set('td:nth-child(3)', item.department);
      set('td:nth-child(4)', item.position);
      set('td:nth-child(5) span', item.employmentType);
      set('td:nth-child(8) span', item.status);
      if (item.sample === undefined) {
        set('td small', '—');
        set('td:nth-child(6)', '0');
        set('td:nth-child(7)', '—');
      }
    }
    if (course) {
      set('td:nth-child(3) .fw-semibold', item.name);
      set('td:nth-child(2)', item.courseCode);
      set('td:nth-child(4)', item.department);
      set('td:nth-child(5) span', item.professor);
      set('td:nth-child(6)', item.credits);
      set('td:nth-child(8) span', item.status);
      if (item.sample === undefined) {
        set('td:nth-child(7)', '0');
        set('td small', item.semester);
      }
    }
    if (department) {
      set('td:nth-child(2) .fw-semibold', item.name);
      set('td:nth-child(4) .fw-semibold', item.head);
      set('td:nth-child(3) span', item.status);
      if (item.sample === undefined) {
        set('td:first-child', item.code || '—');
        set('td:nth-child(2) .text-muted', item.code || '—');
        set('td:nth-child(4) .text-muted', '—');
        set('td:nth-child(5)', '—');
        set('td:nth-child(6)', '0');
        set('td:nth-child(7)', '0');
      }
    }
    if (asset) {
      set('h6', item.name);
      set('.card-text', item.assetAuthor);
      set('.asset-status', item.status);
      put(one('.bi-geo-alt', row)?.parentNode, item.assetLocation);
      if (item.assetISBN) set('small', item.assetISBN);
      const [view, edit, loan] = all('button', row);
      view.onclick = () => details(item);
      edit.onclick = () => location.assign(route(item, 'edit-library-assets'));
      if (loan) {
        if (item.changed) {
          loan.title =
            item.status === 'Available'
              ? t('Check out', 'Prestar', 'استعارة')
              : t('Return', 'Devolver', 'إرجاع');
          loan.setAttribute('aria-label', loan.title);
          one('i', loan).className =
            item.status === 'Available' ? 'bi bi-bookmark-check' : 'bi bi-arrow-return-left';
        }
        loan.onclick = () => {
          if (item.sample === 4) {
            csv([[item.name, item.assetAuthor, item.assetLocation, item.status]]);
            return;
          }
          if (item.sample === 5) {
            details(item);
            return;
          }
          if (
            item.status === 'Reserved' &&
            !window.confirm(t('Release reservation?', '¿Cancelar reserva?', 'إلغاء الحجز؟'))
          )
            return;
          item.status =
            item.status === 'Available'
              ? 'Checked Out'
              : item.status === 'Checked Out' && !item.changed
                ? 'Reserved'
                : 'Available';
          item.changed = true;
          if (save()) location.reload();
        };
      }
    }
    if (item.sample === undefined) all('img', row).forEach((img) => img.remove());
    linkRows(row, item);
    byId.set(item.id, row);
    const box = one('input[type=checkbox]', row);
    if (box) box.onchange = selection;
    return row;
  }
  function selection() {
    if (!master) return;
    const checked = visible.filter((item) => one('input', byId.get(item.id)).checked);
    master.checked = checked.length > 0 && checked.length === visible.length;
    master.indeterminate = checked.length > 0 && !master.checked;
  }
  function render() {
    const query = (search?.value || '').trim().toLowerCase();
    matches = entries.filter((item) => {
      if (
        query &&
        !Object.values(item).join(' ').toLowerCase().includes(query) &&
        !read(byId.get(item.id)).toLowerCase().includes(query)
      )
        return false;
      if (professor && role !== 'all') {
        if (role === 'senior') return item.position === 'Professor';
        return normalize(item.position + ' ' + item.employmentType).includes(normalize(role));
      }
      return filters.every((filter, i) => {
        const value = item[fields[i]];
        return (
          !filter.selectedIndex ||
          (fields[i] === 'year'
            ? value === filter.selectedIndex
            : normalize(value) === normalize(options[i][filter.selectedIndex]))
        );
      });
    });
    const pages = Math.ceil(matches.length / pageSize) || 1;
    pageNumber = Math.min(pageNumber, pages);
    const start = (pageNumber - 1) * pageSize;
    visible = matches.slice(start, start + pageSize);
    body.replaceChildren(...visible.map((item) => byId.get(item.id)));
    selection();
    empty.hidden = !!matches.length;
    if (count)
      count.textContent = matches.length
        ? start + 1 + '–' + (start + visible.length) + ' / ' + matches.length
        : '0';
    pager.replaceChildren();
    function pageLink(name, index) {
      const li = document.createElement('li');
      li.className = 'page-item' + (index === pageNumber ? ' active' : '');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'page-link';
      button.textContent = name;
      button.disabled = index < 1 || index > pages;
      button.onclick = () => {
        pageNumber = index;
        render();
      };
      li.append(button);
      pager.append(li);
    }
    pageLink('‹', pageNumber - 1);
    for (let i = 1; i <= pages; i++) pageLink(i, i);
    pageLink('›', pageNumber + 1);
  }
  entries.forEach(card);
  if (search) {
    search.value = params.get('query') || '';
    search.oninput = () => {
      pageNumber = 1;
      render();
    };
    const button = one('.bi-search')?.closest('button');
    if (button)
      button.onclick = () => {
        search.focus();
        render();
      };
  }
  if (master)
    master.onchange = () =>
      visible.forEach((item) => {
        one('input', byId.get(item.id)).checked = master.checked;
      });
  filters.forEach((el) => {
    el.onchange = () => {
      pageNumber = 1;
      render();
    };
  });
  const exportButton = one(
    '.bi-download,.bi-file-earmark-arrow-down,.bi-file-earmark-excel'
  )?.closest('button');
  if (exportButton)
    exportButton.onclick = () => {
      const checked = matches.filter((item) => one('input', byId.get(item.id))?.checked);
      const data = checked.length ? checked : matches;
      const columns = [...new Set(data.flatMap((item) => Object.keys(item)))].filter(
        (field) => !['id', 'sample', 'changed'].includes(field)
      );
      csv([columns, ...data.map((item) => columns.map((field) => item[field]))]);
    };
  if (professor) {
    const top = one('a.text-primary.text-sm');
    top.onclick = (e) => {
      e.preventDefault();
      search.focus();
      search.scrollIntoView({ block: 'center' });
    };
    all('a[data-filter]').forEach((link) => {
      link.onclick = (e) => {
        e.preventDefault();
        role = link.dataset.filter;
        pageNumber = 1;
        all('a[data-filter]').forEach((other) => other.classList.toggle('active', other === link));
        render();
      };
    });
    all('a[href="professor-profile.html"]').forEach((link, i) => {
      const row = link.closest('.dashboard-card-body') || link.parentElement.parentElement;
      const item =
        records.find((item) => normalize(item.name) === normalize(read(one('h6', row)))) ||
        records[i];
      if (item) linkRows(link.parentElement, item);
    });
  }
  if (asset) {
    one('button.flex-grow-1').onclick = () => {
      render();
      body.scrollIntoView({ block: 'nearest' });
    };
    one('button.flex-grow-1 + button').onclick = () => {
      filters.forEach((el) => {
        el.selectedIndex = 0;
      });
      pageNumber = 1;
      render();
    };
  }
  render();
}
function editor() {
  const edit = page.startsWith('edit-');
  const initial = edit ? selected : null;
  if (page === 'edit-course')
    one('a[href="#"]')?.setAttribute(
      'href',
      route(selected || { id: key }, 'course-info') + '#students'
    );
  if (page === 'edit-department') one('.alert-link')?.setAttribute('href', 'analytics.html');
  if (asset)
    all('.breadcrumb a[href="#"]').forEach((link) => {
      link.href = 'library-assets.html';
    });
  const ids = {
    student: {
      name: 'fullName',
      department: 'department',
      studentId: 'studentId',
      course: 'course',
    },
    professor: {
      title: 'title',
      firstName: 'firstName',
      lastName: 'lastName',
      department: 'department',
      position: 'position',
      employmentType: 'employmentType',
      status: 'status',
    },
    course: {
      name: 'courseName',
      courseCode: 'courseCode',
      department: 'department',
      professor: 'professor',
      credits: 'credits',
      status: 'courseStatus',
      semester: 'semester',
      duration: 'duration',
      maxStudents: 'maxStudents',
      courseType: 'courseType',
      courseDescription: 'courseDescription',
    },
    department: edit
      ? { name: 'deptName', code: 'deptCode', head: 'deptHead', status: 'deptStatus' }
      : {
          name: 'departmentName',
          code: 'departmentCode',
          head: 'headName',
          status: 'departmentStatus',
        },
    'library-assets': {
      name: 'assetTitle',
      assetAuthor: 'assetAuthor',
      assetISBN: 'assetISBN',
      assetLocation: 'assetLocation',
      assetCategory: 'assetCategory',
      status: 'assetStatus',
      assetYear: 'assetYear',
      assetPublisher: 'assetPublisher',
      assetDescription: 'assetDescription',
    },
  }[kind];
  if (initial && professor && !initial.firstName) {
    const [title, firstName, ...last] = initial.name.split(' ');
    Object.assign(initial, { title, firstName, lastName: last.join(' ') });
  }
  if (initial)
    for (const [field, id] of Object.entries(ids)) {
      const el = one('#' + id);
      if (!el || !initial[field]) continue;
      if (el.options) {
        const index = [...el.options].findIndex(
          (option) => read(option).toLowerCase() === String(initial[field]).toLowerCase()
        );
        if (index >= 0) el.selectedIndex = index;
        else {
          el.add(new Option(initial[field], initial[field], true, true));
        }
      } else el.value = initial[field];
    }
  const form = one('form');
  const notice = document.createElement('small');
  notice.className = 'd-block text-muted my-2';
  notice.textContent = t(
    'Demo · Directory fields only. Contact details, files and credentials are not saved.',
    'Demo · Solo campos del directorio. No se guardan contactos, archivos ni contraseñas.',
    'تجربة · حقول الدليل فقط. لن يتم حفظ معلومات الاتصال أو الملفات أو كلمات المرور.'
  );
  form.prepend(notice);
  const item = initial || { id: Date.now().toString(36) };
  const cancel = one(
    'form button.btn-outline-secondary .bi-x-lg, form button.btn-outline-secondary .bi-x-circle'
  );
  if (cancel) cancel.closest('button').onclick = () => location.assign(list + '.html');
  const preview = one('#previewAsset') || one('button .bi-eye')?.closest('button');
  if (preview)
    preview.onclick = () =>
      details(
        Object.fromEntries(
          Object.entries(ids).map(([field, id]) => {
            const el = one('#' + id);
            return [field, el?.options ? read(el.selectedOptions[0]) : el?.value];
          })
        )
      );
  const help = one('button .bi-question-circle')?.closest('button');
  if (help)
    help.onclick = () => {
      const missing = all('[required]').filter((el) => !el.value);
      window.alert(
        [notice.textContent, ...missing.map((el) => read(el.labels?.[0]) || el.id)].join('\n')
      );
      missing[0]?.focus();
    };
  if (page === 'add-course')
    one('form button.btn-outline-info').onclick = () => storeForm(false, true);
  function storeForm(again, draft = false) {
    form.classList.add('was-validated');
    if (!draft && !form.reportValidity()) return;
    if (course && !one('#courseName').value.trim()) {
      one('#courseName').focus();
      return;
    }
    for (const [field, id] of Object.entries(ids)) {
      const el = one('#' + id);
      if (!el) continue;
      item[field] = el.options ? read(el.selectedOptions[0]) : el.value.trim();
    }
    if (draft) item.status = 'Draft';
    if (professor)
      item.name = [item.title, item.firstName, item.lastName].filter(Boolean).join(' ');
    if (!item.name) return;
    if (!records.includes(item)) records.unshift(item);
    if (department && !edit)
      try {
        localStorage.removeItem('departmentDraft');
      } catch {
        /* Optional draft. */
      }
    if (save()) location.assign(again ? page + '.html' : list + '.html');
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    storeForm(false);
  });
  const another = one('#saveAndAddAnother');
  if (another)
    another.addEventListener('click', () => {
      storeForm(true);
    });
  if (student)
    all('form')
      .slice(1)
      .forEach((extra) => {
        extra.onsubmit = (e) => {
          e.preventDefault();
          if (!extra.reportValidity()) return;
          one('button[data-bs-toggle="tab"]').click();
          notice.scrollIntoView({ block: 'center' });
        };
      });
  const trash = one('button:not(#removeImageBtn) .bi-trash')?.closest('button');
  if (trash)
    trash.onclick = (e) => {
      e.preventDefault();
      e.stopPropagation();
      remove(selected);
    };
}
async function profile() {
  if (student && !selected && /^row\d+$/.test(params.get('record'))) {
    const ids = new Set(records.map((item) => item.id));
    const seeds = await sampleStudents();
    records.push(...seeds.filter((item) => !ids.has(item.id)));
    selected = records.find((item) => item.id === key);
    if (selected) save();
  }
  if (selected) {
    all('a[href="edit-' + kind + '.html"]').forEach((link) => {
      link.href = route(selected, 'edit-' + kind);
    });
    if (student) {
      put(one('h3'), selected.name);
      put(one('h3 + p'), selected.department);
      const rows = all('#overview tr');
      put(rows[0]?.cells[1], selected.name);
      put(rows[1]?.cells[1], selected.studentId);
      put(one('.badge.bg-primary'), selected.studentId);
    } else if (professor) put(one('h2.h3'), selected.name);
    else put(one('h1'), selected.courseCode + ' - ' + selected.name);
  }
  if (student) {
    one('.bi-download').closest('button').onclick = () =>
      csv(all('tr').map((row) => [...row.cells].map(read)));
    if (location.hash === '#grades') one('#grades-tab').click();
  }
}
if (page === list) directory();
else if (/^(add|edit)-/.test(page)) editor();
else profile();

if (page === 'course-info') {
  const roster = all('#students tbody tr');
  const search = one('#students input');
  search.oninput = () =>
    roster.forEach((row) =>
      row.classList.toggle(
        'd-none',
        !read(row).toLowerCase().includes(search.value.trim().toLowerCase())
      )
    );
  one('#students .bi-search').closest('button').onclick = () => {
    search.oninput();
    search.focus();
  };
  one('#students .btn-primary').onclick = () => location.assign('add-student.html');
  const tabs = ['students', 'materials'];
  const show = (tab) => {
    one('#' + tab + '-tab').click();
    one('#' + tab + '-tab').scrollIntoView({ block: 'center' });
  };
  all('main .dropdown-item[href="#"]')
    .slice(0, 3)
    .forEach((el, i) => {
      el.onclick = (e) => {
        e.preventDefault();
        if (i === 2) csv(all('#students tr').map((row) => [...row.cells].slice(0, -1).map(read)));
        else show(tabs[i]);
      };
    });
  if (tabs.includes(location.hash.slice(1)))
    window.addEventListener('load', () => show(location.hash.slice(1)));
  roster.forEach((row) => {
    all('a', row).forEach((el, i) => {
      if (i === 1)
        el.href = 'mailbox-compose.html?recipient=' + encodeURIComponent(read(row.cells[2]));
      else
        el.onclick = (e) => {
          e.preventDefault();
          window.alert(
            [...row.cells]
              .slice(0, -1)
              .filter((_, j) => !i || [0, 3, 4].includes(j))
              .map(read)
              .join('\n')
          );
        };
    });
  });
  const input = document.createElement('input');
  input.type = 'file';
  input.multiple = true;
  input.hidden = true;
  const container = one('#materials .dashboard-grid');
  container.before(input);
  const template = one('.dashboard-card', container);
  function download(card, file) {
    const button = one('button', card);
    if (!file) button.title = t('Download text summary', 'Descargar resumen', 'تنزيل الملخص');
    button.onclick = () => {
      const link = document.createElement('a');
      link.download = file?.name || read(one('h6', card)) + '.txt';
      link.href = URL.createObjectURL(
        file ||
          new Blob(
            [read(one('h1')) + '\n' + card.innerText + '\n' + one('#overview').textContent.trim()],
            { type: 'text/plain' }
          )
      );
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    };
  }
  all('.dashboard-card', container).forEach((card) => download(card));
  input.onchange = () => {
    for (const file of input.files) {
      const card = template.cloneNode(true);
      put(one('h6', card), file.name);
      put(
        one('p', card),
        t('Available until reload', 'Disponible hasta recargar', 'متاح حتى إعادة التحميل')
      );
      put(one('span', card), (file.size / 1024).toFixed(1) + ' KB');
      download(card, file);
      container.prepend(card);
    }
    input.value = '';
  };
  one('#materials .btn-primary').onclick = () => input.click();
}
if (page === 'professor-profile') {
  const contact = read(one('#overview .bi-envelope')?.parentNode);
  const phone = read(one('#overview .bi-telephone')?.parentNode);
  one('button .bi-envelope').closest('button').onclick = () =>
    location.assign('mailbox-compose.html?recipient=' + encodeURIComponent(contact));
  one('button .bi-telephone').closest('button').onclick = () =>
    window.prompt(t('Phone', 'Teléfono', 'الهاتف'), phone);
  one('button .bi-calendar').closest('button').onclick = () => location.assign('events.html');
  const personal = one('.bi-globe')?.parentElement.querySelector('a');
  if (personal)
    personal.onclick = (e) => {
      e.preventDefault();
      one('#research-tab').click();
    };
  one('#courses .bi-download').closest('button').onclick = () =>
    csv(
      all('#courses tr')
        .map((row) => [...row.cells].map(read))
        .concat([[one('#courses').innerText]])
    );
  all('#courses button.text-start').forEach((button, i) => {
    button.onclick = () =>
      location.assign(
        ['events.html#new', 'course-info.html#materials', 'course-info.html#students'][i]
      );
  });
  const areas = all('#research h6.fw-semibold');
  const targets = [areas[0], areas[1], all('#research h6.mb-2')[1]];
  const buttons = all('#research .btn-group button');
  buttons.forEach((button, i) => {
    button.onclick = () => {
      buttons.forEach((el) => el.classList.toggle('active', el === button));
      targets[i]?.scrollIntoView({ block: 'center' });
    };
  });
  const links = all('#activity .dropdown-item');
  links.forEach((link, i) => {
    link.onclick = (e) => {
      e.preventDefault();
      links.forEach((el) => el.classList.toggle('active', el === link));
      all('#activity .activity-item').forEach((item, j) =>
        item.classList.toggle('d-none', i > 0 && [1, 2, 3, 1, 2, 1, 3, 2][j] !== i)
      );
    };
  });
}
