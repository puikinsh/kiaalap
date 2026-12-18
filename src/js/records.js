// Read each template's own sample rows only when a record search needs them.
// A template keeps scripts and images inert. No sample markup enters the page.
const samples = new Map();
function readSamples(file, parse) {
  if (!samples.has(file)) {
    const rows = fetch(file, { mode: 'same-origin' })
      .then(async (response) => {
        if (!response.ok) throw new Error('Sample data unavailable');
        const template = document.createElement('template');
        template.innerHTML = await response.text();
        return parse(template.content);
      })
      .catch(() => {
        samples.delete(file);
        return [];
      });
    samples.set(file, rows);
  }
  return samples.get(file);
}

function localRows(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(data)) return data.filter((item) => item && typeof item.id === 'string');
  } catch {
    // When storage is disabled the original sample rows are still available.
  }
  return [];
}

const label = (en, es, ar) => ({ es, ar })[document.documentElement.lang] || en;
const textOf = (root, selector) => root.querySelector(selector)?.textContent.trim() || '';

export function sampleMail(row, i) {
  const name = row.querySelector('h6').firstChild.textContent.trim();
  const subject = row.querySelector('p.mb-1');
  return {
    id: 'sample' + i,
    sample: i,
    name,
    folder: 'inbox',
    address: name.toLowerCase().replace(/\s+/g, '.') + '@example.test',
    labels: ['label' + ([0, 3, 1, 2, 0][i])],
    subject: subject.textContent.trim(),
    body: textOf(row, 'p.mb-0').replace(/^[—–]\s*/, ''),
    date: textOf(row, 'small'),
    star: !!row.querySelector('.bi-star,.bi-star-fill')?.matches('.starred,.fa-solid,.bi-star-fill'),
    read: !row.matches('.unread') && !subject.matches('.fw-bold,strong'),
  };
}

function sampleInbox() {
  return readSamples('mailbox.html', (root) =>
    Array.from(root.querySelectorAll('.list-group-item:has(a[href="mailbox-view.html"])'), sampleMail)
  );
}

export async function mailbox() {
  const messages = localRows('kiaalap.mail.v1');
  if (messages.some((item) => item.sample === 0) && messages.some((item) => item.sample === 1)) {
    return messages;
  }
  const ids = new Set(messages.map((item) => item.id));
  const seeds = await sampleInbox();
  return [...messages, ...seeds.filter((item) => !ids.has(item.id))];
}

window.dashboardMessageHref = ({ kind, messageId }) => {
  const id = encodeURIComponent(messageId);
  if (kind === 'mail') return 'mailbox-view.html?message=' + id;
  return null;
};

function mailResults(messages) {
  return messages
    .filter((mail) => ['inbox', 'sent', 'archive'].includes(mail.folder) && !mail.draft && mail.previous !== 'drafts')
    .map((mail) => ({
      group: label('Mail', 'Correo', 'البريد'),
      title: mail.subject || mail.name,
      detail: [mail.name, mail.body].filter(Boolean).join(' · ').slice(0, 120),
      keywords: [mail.address, mail.body].join(' '),
      href: window.dashboardMessageHref({ kind: 'mail', messageId: mail.id }),
    }));
}

export function sampleStudents() {
  return readSamples('all-students.html', (root) =>
    Array.from(root.querySelectorAll('.dashboard-grid .dashboard-card.h-100'), (card, i) => ({
      id: 'row' + i,
      sample: i,
      name: textOf(card, 'h5'),
      department: textOf(card, 'p'),
      studentId: 'STU2024' + String(i + 1).padStart(3, '0'),
      year: [3, 2, 4, 1][i % 4],
    }))
  );
}

async function students() {
  const local = localRows('kiaalap.directory.student.v1');
  const ids = new Set(local.map((item) => item.id));
  const records = [...local, ...(await sampleStudents()).filter((item) => !ids.has(item.id))];
  return records.filter((row) => !row.deleted).map((row) => ({
    group: label('Students', 'Estudiantes', 'الطلاب'),
    title: row.name,
    detail: [row.studentId, row.department].join(' · '),
    href: 'student-profile.html?record=' + encodeURIComponent(row.id),
  }));
}

window.dashboardRecords = async () => {
  const [mail, roster] = await Promise.all([mailbox(), students()]);
  return [...mailResults(mail), ...roster];
};
