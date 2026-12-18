// Page-specific sample series power both the charts and their exports.
const main = document.querySelector('main');
const one = (selector, root = main) => root.querySelector(selector);
const all = (selector, root = main) => [...root.querySelectorAll(selector)];
const page = location.pathname.split('/').pop();
const t = (en, es, ar) => ({ es, ar })[document.documentElement.lang] || en;
const route = (url) => () => location.assign(url);
const chart = (id) => window.Chart?.getChart(id);
const bind = (el, fn) => {
  if (el)
    el.onclick = (e) => {
      e.preventDefault();
      fn();
    };
};
const menu = (container, fn) =>
  all('.dropdown-item', container).forEach((el, i) =>
    bind(el, () => {
      all('.dropdown-item', container).forEach((link) =>
        link.classList.toggle('active', link === el)
      );
      const toggle = one('.dropdown-toggle', container);
      if (toggle && !one('i', toggle)) toggle.textContent = el.textContent;
      fn(i, el);
    })
  );
function csv(rows, name) {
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
  link.download = name + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
function series(id, values, labels) {
  const plot = chart(id);
  if (!plot) return;
  if (labels) plot.data.labels = labels;
  values.forEach((data, i) => {
    plot.data.datasets[i].data = data;
  });
  plot.update();
}
function report() {
  const rows = [];
  for (const canvas of all('canvas')) {
    const plot = chart(canvas.id);
    if (!plot) continue;
    const { labels, datasets } = plot.data;
    rows.push([canvas.id, ...datasets.map((s) => s.label || canvas.id)]);
    labels.forEach((label, i) => rows.push([label, ...datasets.map((s) => s.data[i])]));
    rows.push([]);
  }
  csv(rows, page.split('.')[0]);
}
function dashboards() {
  const academic = page === 'index-2.html';
  const [first, second] = all('button').slice(0, 2);
  bind(first, academic ? route('events.html') : report);
  bind(second, route(academic ? 'add-course.html#semester' : 'analytics.html'));
  const actions = academic
    ? [
        'add-course.html',
        'add-student.html',
        'events.html#new',
        'analytics.html',
        'index.html?tool=customize',
      ]
    : [report, 'add-student.html', 'add-course.html', 'events.html#new'];
  all('.d-grid button').forEach((button, i) =>
    bind(button, typeof actions[i] === 'string' ? route(actions[i]) : actions[i])
  );
  bind(one('a.btn[href="#"]'), route('analytics.html'));
  const menus = all('.dropdown');
  if (academic) {
    menu(menus[0], (i) =>
      series('coursePerformanceChart', [
        [
          [45, 32, 18, 5],
          [38, 34, 21, 7],
          [42, 33, 19, 6],
        ][i],
      ])
    );
    const groups = [
      [
        [85, 88, 92, 87, 94, 91],
        [92, 90, 94, 96, 93, 95],
      ],
      [
        [93, 90, 96, 91, 92, 94],
        [91, 89, 95, 96, 92, 97],
      ],
      [
        [82, 89, 90, 82, 96, 88],
        [93, 92, 96, 95, 94, 94],
      ],
      [
        [80, 85, 90, 88, 94, 91],
        [92, 89, 91, 97, 93, 94],
      ],
    ];
    menu(menus[1], (i) => series('studentProgressChart', groups[i]));
  } else {
    const months = [
      'Feb 2024',
      'Mar 2024',
      'Apr 2024',
      'May 2024',
      'Jun 2024',
      'Jul 2024',
      'Aug 2024',
      'Sep 2024',
      'Oct 2024',
      'Nov 2024',
      'Dec 2024',
      'Jan 2025',
    ];
    const revenue = [295, 320, 345, 355, 360, 340, 380, 420, 450, 480, 390, 520];
    menu(menus[0], (i) =>
      series('revenueChart', [revenue.slice(-[3, 6, 12][i])], months.slice(-[3, 6, 12][i]))
    );
    const students = [1200, 1100, 1350, 1250, 1400, 1320];
    const enrollment = [
      [
        ['1–7', '8–14', '15–21', '22–30'],
        [325, 320, 350, 325],
      ],
      [['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'], students],
      [
        ['2021', '2022', '2023', '2024', '2025'],
        [6900, 7300, 7490, 7510, students.reduce((a, b) => a + b, 0)],
      ],
    ];
    menu(menus[1], (i) => series('enrollmentChart', [enrollment[i][1]], enrollment[i][0]));
  }
}
function analytics() {
  const seriesByPeriod = [
    [
      ['08:00', '10:00', '12:00', '14:00', '16:00'],
      [8790, 8791, 8795, 8798, 8800],
      [154, 154, 154, 155, 155],
    ],
    [
      ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      [8710, 8730, 8745, 8760, 8775, 8790, 8800],
      [153, 153, 154, 154, 155, 155, 155],
    ],
    [
      ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      [7200, 7400, 7800, 8100, 8300, 8200, 8400, 8500, 8542, 8600, 8700, 8800],
      [120, 125, 130, 135, 140, 138, 142, 145, 148, 150, 152, 155],
    ],
    [
      ['2021', '2022', '2023', '2024', '2025'],
      [4800, 5500, 6100, 7100, 8800],
      [92, 100, 110, 120, 155],
    ],
  ];
  const periods = all('.btn-group button');
  periods.forEach((button, i) =>
    bind(button, () => {
      periods.forEach((el) => {
        el.classList.toggle('btn-primary', el === button);
        el.classList.toggle('btn-outline-secondary', el !== button);
        el.setAttribute('aria-pressed', el === button);
      });
      const [labels, ...values] = seriesByPeriod[i];
      series('enrollmentChart', values, labels);
    })
  );
  all('.dropdown-item').forEach((link, i) =>
    bind(link, [report, () => window.print(), () => location.reload()][i])
  );
  bind(one('a.text-primary[href="#"]'), route('notifications.html'));
  bind(one('.bi-download').closest('button'), () =>
    csv(
      all('tr').map((row) => [...row.cells].slice(0, -1).map((cell) => cell.innerText)),
      'student-performance'
    )
  );
  all('tbody button').forEach((button) =>
    bind(button, () =>
      window.alert(
        [...button.closest('tr').cells]
          .slice(0, -1)
          .map((cell) => cell.innerText)
          .join('\n')
      )
    )
  );
}
function widgets() {
  const [progress, social, grades] = all('.dropdown');
  menu(progress, (i) =>
    all('.progress-bar', progress.closest('.widget-card')).forEach((el, j) => {
      const value = [
        [87, 72, 64, 58],
        [91, 76, 71, 69],
        [96, 89, 87, 76],
      ][i][j];
      if (!value) return;
      el.setAttribute('aria-valuenow', value);
      el.style.width = value + '%';
      one('.fw-medium', el.parentElement.parentElement).textContent = value + '%';
    })
  );
  menu(social, (i) =>
    all('.widget-icon', social.closest('.widget-card')).forEach((icon, j) =>
      icon.parentNode.classList.toggle('d-none', i !== j)
    )
  );
  menu(grades, (i) =>
    series('gradeChart', [
      [
        [35, 40, 20, 5],
        [26, 45, 21, 8],
        [42, 31, 20, 7],
      ][i],
    ])
  );
  const shortcuts = [
    'add-student.html',
    'add-course.html',
    'events.html#new',
    'mailbox-compose.html',
    report,
    'index.html?tool=customize',
  ];
  all('button.w-100.flex-column').forEach((button, i) =>
    bind(button, typeof shortcuts[i] === 'string' ? route(shortcuts[i]) : shortcuts[i])
  );
  const [message, follow, schedule, rate] = all(
    'section[aria-labelledby="profile-widgets-heading"] button'
  );
  bind(message, route('mailbox-compose.html'));
  bind(schedule, route('events.html#new'));
  const key = 'kiaalap.widgets';
  let data = { tasks: [], done: {} };
  try {
    data = JSON.parse(localStorage.getItem(key)) || data;
  } catch {
    /* In-memory fallback. */
  }
  function persist() {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      /* In-memory fallback. */
    }
  }
  function reflect() {
    follow.classList.toggle('active', !!data.follow);
    follow.setAttribute('aria-pressed', !!data.follow);
    if (data.rating) rate.textContent = '★ ' + data.rating + ' / 5';
  }
  bind(follow, () => {
    data.follow = !data.follow;
    reflect();
    persist();
  });
  bind(rate, () => {
    const n = Number(window.prompt('★ 1–5'));
    if (n >= 1 && n <= 5 && Number.isInteger(n)) {
      data.rating = n;
      reflect();
      persist();
    }
  });
  reflect();
  const calendar = one('section[aria-labelledby="calendar-widgets-heading"]');
  const [previous, next, add] = all('button', calendar);
  const date = new Date(2025, 8, 1);
  function month(step) {
    date.setMonth(date.getMonth() + step);
    one('.widget-title', calendar).textContent = date.toLocaleDateString(
      document.documentElement.lang,
      { month: 'long', year: 'numeric' }
    );
    const tbody = one('tbody', calendar);
    tbody.replaceChildren();
    const cursor = new Date(date);
    cursor.setDate(1 - date.getDay());
    do {
      const tr = tbody.insertRow();
      for (let i = 0; i < 7; i++) {
        const cell = tr.insertCell();
        cell.className =
          'border-0 py-1' + (cursor.getMonth() === date.getMonth() ? '' : ' text-muted');
        cell.textContent = cursor.getDate();
        cursor.setDate(cursor.getDate() + 1);
      }
    } while (cursor.getMonth() === date.getMonth());
  }
  bind(previous, () => month(-1));
  bind(next, () => month(1));
  bind(add, route('events.html#new'));
  const tasks = one('#task1').closest('.widget-card');
  const template = one('.form-check', tasks);
  function append(text, i) {
    const row = template.cloneNode(true);
    const input = one('input', row),
      label = one('label', row);
    input.id = 'customTask' + i;
    input.checked = false;
    label.htmlFor = input.id;
    label.translate = false;
    label.textContent = text;
    template.parentNode.append(row);
  }
  function update() {
    let pending = 0;
    all('input', tasks).forEach((input) => {
      input.checked = data.done[input.id] ?? input.checked;
      const label = one('label', input.parentNode);
      for (const token of ['text-muted', 'text-decoration-line-through'])
        label.classList.toggle(token, input.checked);
      if (!input.checked) pending++;
      input.onchange = () => {
        data.done[input.id] = input.checked;
        persist();
        update();
      };
    });
    one('.badge', tasks).textContent = pending + ' ' + t('pending', 'pendientes', 'معلقة');
  }
  data.tasks.forEach(append);
  bind(one('button', tasks), () => {
    const title = window.prompt(t('New task', 'Nueva tarea', 'مهمة جديدة'))?.trim();
    if (!title) return;
    append(title, data.tasks.length);
    data.tasks.push(title);
    persist();
    update();
    template.parentNode.scrollTop = template.parentNode.scrollHeight;
  });
  update();
}
if (page === 'index-1.html' || page === 'index-2.html') dashboards();
if (page === 'analytics.html') analytics();
if (page === 'widgets.html') widgets();

if (page === 'dual-list-box.html') {
  const buttons = all('button.btn-success');
  [
    ['leftList', 'rightList'],
    ['rolesLeftList', 'rolesRightList'],
  ].forEach(([left, right], i) => {
    const key = 'kiaalap.assignment.' + right;
    const source = one('#' + left),
      target = one('#' + right);
    const hint = document.createElement('small');
    hint.className = 'text-muted d-block';
    hint.setAttribute('role', 'status');
    buttons[i].parentNode.append(hint);
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (Array.isArray(saved))
        [...source.options, ...target.options].forEach((option) =>
          (saved.includes(option.value) ? target : source).append(option)
        );
    } catch {
      /* Defaults are the template options. */
    }
    bind(buttons[i], () => {
      try {
        localStorage.setItem(key, JSON.stringify([...target.options].map((opt) => opt.value)));
        hint.textContent = t(
          'Demo selection saved locally',
          'Selección de demo guardada localmente',
          'تم حفظ الاختيار التجريبي محليًا'
        );
      } catch {
        hint.textContent = t(
          'Storage unavailable',
          'Almacenamiento no disponible',
          'التخزين غير متاح'
        );
      }
    });
  });
}
if (page === 'notifications.html')
  all('a.list-group-item').forEach((link, i) => {
    link.href = ['mailbox.html', 'all-courses.html', 'dual-list-box.html', 'events.html'][i];
  });

if (page === 'course-payment.html') {
  const help = t(
    'Use fictional data only. This local preview does not take payments or save billing information.',
    'Usa datos ficticios. La vista previa no cobra ni guarda datos de facturación.',
    'استخدم بيانات وهمية فقط. لا تعالج المعاينة أي مدفوعات ولا تحفظ معلومات الفوترة.'
  );
  const policy = t(
    'Sample fees include a processing fee. No money changes hands.',
    'Los importes incluyen los gastos de tramitación de ejemplo. No se realizará ningún cobro.',
    'تشمل الرسوم التجريبية تكلفة المعالجة. لن يتم تحصيل أي مبلغ.'
  );
  bind(one('button .bi-shield-check').closest('button'), () => window.alert(help + '\n' + policy));
  all('label[for="agreeTerms"] a').forEach((link, i) =>
    bind(link, () => window.alert(i ? policy : help))
  );
  const id = one('#studentId');
  const directory = [{ studentId: 'STU2024001', name: 'Alex Johnson' }];
  try {
    directory.unshift(...(JSON.parse(localStorage.getItem('kiaalap.directory.student.v1')) || []));
  } catch {
    /* Default student. */
  }
  function lookup() {
    const match = directory.find(
      (item) => !item.deleted && item.studentId?.toUpperCase() === id.value.trim().toUpperCase()
    );
    one('#studentName').value = match?.name || '';
    one('#studentEmail').value = match ? match.studentId.toLowerCase() + '@example.test' : '';
    one('#studentPhone').value = match ? '—' : '';
    id.setCustomValidity(match ? '' : t('Try STU2024001', 'Prueba STU2024001', 'جرّب STU2024001'));
    return id.reportValidity();
  }
  id.oninput = () => id.setCustomValidity('');
  bind(one('#searchStudent'), lookup);
  one('form').onsubmit = (e) => {
    e.preventDefault();
    if (!lookup() || !e.target.reportValidity()) return;
    const course = one('#courseSelect').selectedOptions[0].textContent;
    window.alert([help, course, one('#totalAmount').textContent].join('\n'));
    all('#creditCardForm input').forEach((field) => {
      field.value = '';
    });
  };
}
