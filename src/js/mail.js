import { mailbox, sampleMail } from './records.js';

// Use the original list rows as fixtures. Keep changes and outgoing text in
// this browser. Attachments are represented by name only, never by file data.
(async () => {
  const one = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const t = (en, es, ar) => ({ es, ar })[document.documentElement.lang] || en;
  const params = new URLSearchParams(location.search);
  const folder = params.get('folder') || 'inbox';
  const notice = t(
    'Demo · Saved on this device only. Attachments keep filenames only.',
    'Demo · Guardado solo aquí. Solo se guardan los nombres de los adjuntos.',
    'تجريبي · يُحفظ على هذا الجهاز فقط مع أسماء المرفقات دون محتواها.'
  );
  const storageKey = 'kiaalap.mail.v1';
  const folders = ['inbox', 'sent', 'drafts', 'stars', 'trash'];
  const inbox = 'mailbox.html';
  const folderUrl = (name) => inbox + '?folder=' + encodeURIComponent(name);
  const links = all('.mailbox-sidebar ul a');
  const labelLinks = links.slice(folders.length);
  const labelNames = labelLinks.map((link) => link.textContent.trim());
  const rows = all('.list-group-item:has(a[href="mailbox-view.html"])');
  let messages = [];
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(data)) messages = data;
  } catch {
    /* Continue with sample data. */
  }
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages));
      return true;
    } catch {
      window.alert(
        t(
          'Browser storage unavailable. Changes were not saved.',
          'No se pudo guardar en el navegador.',
          'تعذر حفظ التغييرات في المتصفح.'
        )
      );
      return false;
    }
  }
  function matches(message, name) {
    if (message.folder === name) return true;
    if (['trash', 'spam'].includes(message.folder)) return false;
    if (name === 'stars') return message.star;
    return message.labels.includes(name);
  }
  const names = [...folders, ...labelNames.map((_, i) => 'label' + i)];
  links.forEach((link, index) => {
    link.href = folderUrl(names[index]);
    link.parentElement.classList.toggle('active', folder === names[index]);
    link.classList.toggle('active', folder === names[index]);
    if (folder === names[index]) link.setAttribute('aria-current', 'page');
  });
  const spam = links[folders.length - 1].parentElement.cloneNode(true);
  one('a', spam).href = folderUrl('spam');
  one('a', spam).textContent = t('Spam', 'Correo no deseado', 'غير مرغوب فيه');
  links[folders.length - 1].parentElement.after(spam);
  const archive = document.createElement('a');
  archive.className = links.at(-1).className.replace('active', '');
  archive.href = folderUrl('archive');
  archive.textContent = t('Archive', 'Archivo', 'الأرشيف');
  const archiveItem = document.createElement('li');
  archiveItem.append(archive);
  links[folders.length - 1].parentElement.after(archiveItem);
  function counts() {
    links.slice(0, folders.length).forEach((link, index) => {
      const badge = one('.badge', link);
      if (badge && messages.length)
        badge.textContent = messages.filter((message) => matches(message, names[index])).length;
    });
  }
  function change(action, items) {
    if (action === 'refresh') {
      location.reload();
      return false;
    }
    if (!items.length) return false;
    let label;
    if (action === 'label') {
      const index = Number(
        window.prompt(labelNames.map((name, i) => i + 1 + '. ' + name).join('\n'))
      );
      if (!Number.isInteger(index) || !labelNames[index - 1]) return false;
      label = 'label' + (index - 1);
    }
    for (const item of items) {
      switch (action) {
        case 'read':
          item.read = true;
          break;
        case 'unread':
          item.read = false;
          break;
        case 'star':
          item.star = !item.star;
          break;
        case 'addStar':
          item.star = true;
          break;
        case 'label':
          item.labels = [label];
          break;
        case 'block':
          messages
            .filter((m) => m.address === item.address)
            .forEach((m) => {
              m.folder = 'spam';
            });
          break;
        default:
          if (item.folder === action) item.folder = item.previous || 'inbox';
          else {
            item.previous = item.folder;
            item.folder = action;
          }
      }
    }
    return save();
  }
  const currentId = params.get('message');
  // A search link may open an example before this browser has viewed Inbox.
  if (/^sample\d+$/.test(currentId) && !messages.some((item) => item.id === currentId)) {
    messages = await mailbox();
  }
  const selected = messages.find((item) => item.id === currentId);
  const display = (target, value) => {
    target.translate = false;
    target.textContent = value || '—';
    target.style.overflowWrap = 'anywhere';
  };
  if (rows.length) {
    const pageSize = 4;
    const container = rows[0].parentNode;
    const search = one('.inbox-search-bar input');
    const master = one('#selectAll');
    const toolbar = master.closest('.card-header');
    const actions = ['archive', 'spam', 'trash', 'read', 'unread', 'addStar', 'refresh'];
    const tools = all('button:not(.dropdown-toggle), .dropdown-item', toolbar);
    const pager = one('.card-footer .pagination');
    const count = one('.card-footer span.text-muted');
    let page = 1;
    const chosen = new Set();
    const filters = document.createElement('div');
    filters.className = 'd-flex align-items-center gap-2 px-3 py-2';
    const unread = document.createElement('input');
    unread.type = 'checkbox';
    const label = document.createElement('label');
    label.className = 'mb-0';
    label.append(unread, ' ' + t('Unread only', 'Solo sin leer', 'غير المقروءة فقط'));
    unread.onchange = () => render();
    const undo = document.createElement('button');
    undo.type = 'button';
    undo.className = 'btn btn-sm btn-outline-primary';
    undo.textContent = t('Undo', 'Deshacer', 'تراجع');
    undo.hidden = true;
    filters.append(label, undo);
    toolbar.after(filters);
    function parts(row) {
      if (!one('.bi-star,.bi-star-fill', row)) {
        const star = document.createElement('i');
        star.className = 'bi bi-star text-warning';
        one('.text-end', row).append(star);
      }
      return {
        sender: one('h6', row),
        subject: one('p.mb-1', row),
        body: one('p.mb-0', row),
        star: one('.bi-star,.bi-star-fill', row),
        date: one('small', row),
        checkbox: one('input', row),
      };
    }
    rows.forEach((row, i) => {
      const id = 'sample' + i;
      if (messages.some((item) => item.id === id)) return;
      messages.push(sampleMail(row, i));
    });
    save();
    const updateSelection = () => {
      master.checked =
        chosen.size > 0 && chosen.size === all('input[type="checkbox"]', container).length;
      master.indeterminate = chosen.size > 0 && !master.checked;
      tools.forEach((tool, i) => {
        if (!actions[i] || actions[i] === 'refresh') return;
        tool.classList.toggle('disabled', !chosen.size);
        tool.setAttribute('aria-disabled', String(!chosen.size));
      });
    };
    function render() {
      counts();
      chosen.clear();
      const query = search?.value.trim().toLowerCase() || '';
      const filtered = messages.filter(
        (item) =>
          (!unread.checked || !item.read) && matches(item, folder) &&
          [item.name, item.subject, item.body, item.address].join(' ').toLowerCase().includes(query)
      );
      const total = filtered.length;
      const pages = Math.ceil(total / pageSize) || 1;
      page = Math.max(1, Math.min(page, pages));
      const start = (page - 1) * pageSize;
      count.textContent = total
        ? start + 1 + '–' + Math.min(total, start + pageSize) + ' / ' + total
        : '0';
      if (pager) {
        pager.replaceChildren();
        const pageLink = (text, number) => {
          const li = document.createElement('li');
          li.className = 'page-item' + (number === page ? ' active' : '');
          const button = document.createElement('button');
          button.type = 'button';
          button.className = 'page-link';
          button.textContent = text;
          button.disabled = number < 1 || number > pages;
          button.onclick = () => {
            page = number;
            render();
          };
          li.append(button);
          pager.append(li);
        };
        pageLink('‹', page - 1);
        for (let i = 1; i <= pages; i++) pageLink(i, i);
        pageLink('›', page + 1);
      }
      container.replaceChildren();
      if (!total) {
        const empty = document.createElement('p');
        empty.className = 'text-muted p-3';
        empty.textContent = t('No messages', 'Sin mensajes', 'لا توجد رسائل');
        container.append(empty);
      }
      filtered.slice(start, start + pageSize).forEach((item) => {
        const row = (rows[item.sample] || rows[0]).cloneNode(true);
        const { sender, subject, body, star, date, checkbox } = parts(row);
        const draft = item.folder === 'drafts';
        row.classList.toggle('unread', !item.read);
        for (const el of [sender, subject]) el.classList.toggle('fw-bold', !item.read);
        if (item.sample === undefined) {
          display(sender, item.name);
          display(subject, item.subject);
          display(body, item.body.slice(0, 100));
          display(date, item.date);
          one('img,.email-attachment', row)?.remove();
        }
        checkbox.checked = false;
        checkbox.setAttribute('aria-label', item.subject || '—');
        checkbox.onchange = () => {
          if (checkbox.checked) chosen.add(item);
          else chosen.delete(item);
          updateSelection();
        };
        star.tabIndex = 0;
        star.setAttribute('role', 'button');
        star.setAttribute('aria-label', t('Star', 'Destacar', 'تمييز'));
        star.setAttribute('aria-pressed', String(item.star));
        star.style.cursor = 'pointer';
        star.classList.toggle('text-warning', item.star);
        star.classList.toggle('starred', item.star);
        star.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (change('star', [item])) render();
        };
        star.onkeydown = (e) => {
          if (['Enter', ' '].includes(e.key)) {
            e.preventDefault();
            star.click();
          }
        };
        star.classList.toggle('bi-star', !item.star);
        star.classList.toggle('bi-star-fill', !!item.star);
        one('a', row).href =
          (draft ? 'mailbox-compose.html' : 'mailbox-view.html') +
          '?message=' +
          encodeURIComponent(item.id);
        container.append(row);
      });
      updateSelection();
    }
    master.setAttribute('aria-label', t('Select all', 'Seleccionar todo', 'تحديد الكل'));
    master.onchange = () => {
      const checked = master.checked;
      all('input[type="checkbox"]', container).forEach((box) => {
        box.checked = checked;
        box.onchange();
      });
    };
    tools.forEach((tool, i) => {
      if (!actions[i]) return;
      tool.addEventListener('click', (event) => {
        event.preventDefault();
        const items = [...chosen];
        if (!change(actions[i], items)) return;
        if (actions[i] === 'archive' && folder !== 'archive') {
          undo.hidden = false;
          undo.onclick = () => {
            const archived = items.filter(item => item.folder === 'archive');
            if (archived.length) change('archive', archived);
            undo.hidden = true;
            render();
          };
        }
        render();
      });
    });
    search?.addEventListener('input', () => {
      page = 1;
      render();
    });
    render();
  }
  counts();
  let savedDraft = selected?.folder === 'drafts' ? selected : null;
  function write(draft, values, automatic = false) {
    const item = {
      ...values,
      id: savedDraft?.id || crypto.randomUUID?.() || Date.now().toString(36),
      read: true,
      star: false,
      date: new Date().toLocaleDateString(document.documentElement.lang),
      folder: draft ? 'drafts' : 'sent',
      draft,
      name: values.address,
    };
    // Merge the edited draft into the latest mailbox so other tabs keep their messages.
    try {
      const current = JSON.parse(localStorage.getItem(storageKey));
      if (Array.isArray(current)) messages = current;
    } catch { /* save() reports if the browser blocks storage. */ }
    if (savedDraft) messages = messages.filter((m) => m.id !== savedDraft.id);
    messages.unshift(item);
    if (!save()) return;
    if (automatic) {
      if (!savedDraft) history.replaceState(history.state, '', '?message=' + encodeURIComponent(item.id));
      savedDraft = item;
    } else location.assign(folderUrl(item.folder));
  }
  const form = one('#composeForm');
  if (form) {
    const [to, cc, bcc, subject] = [
      one('#toRecipients'),
      one('#ccRecipients'),
      one('#bccRecipients'),
      one('#subject'),
    ];
    const body = one('#messageBody', form);
    const files = one('input[type="file"]', form);
    const attachments = one('#attachmentList') || document.createElement('div');
    const info = document.createElement('small');
    info.className = 'text-muted d-block mb-2';
    info.textContent = notice;
    form.prepend(info);
    const draft = selected?.folder === 'drafts';
    if (params.get('recipient')) to.value = params.get('recipient');
    if (params.get('subject')) subject.value = params.get('subject');
    const reply = params.get('reply');
    let filenames = draft ? selected.files || [] : [];
    function showFiles() {
      attachments.replaceChildren();
      filenames.forEach((name, index) => {
        const file = document.createElement('button');
        file.type = 'button';
        file.className = 'btn btn-sm btn-outline-secondary me-1';
        display(file, name + ' ×');
        file.onclick = () => {
          filenames.splice(index, 1);
          showFiles();
        };
        attachments.append(file);
      });
    }
    if (files) {
      files.closest('.compose-dropzone,.input-group').after(attachments);
      files.onchange = () => {
        filenames.push(...Array.from(files.files, (f) => f.name));
        files.value = '';
        showFiles();
      };
      showFiles();
    }
    if (selected && (reply || draft)) {
      const forward = reply === 'forward';
      to.value = forward ? '' : selected.address;
      if (cc && (draft || reply === 'all')) cc.value = selected.cc || '';
      if (bcc && draft) bcc.value = selected.bcc || '';
      if (cc?.value || bcc?.value) one('#ccBccSection')?.classList.add('show');
      subject.value = (draft ? '' : forward ? 'Fwd: ' : 'Re: ') + selected.subject;
      const text = forward || draft ? selected.body : '';
      if (body.isContentEditable) body.innerText = text;
      else body.value = text;
      all('input[value][type=checkbox]', form).forEach((el, i) => {
        el.checked = draft && selected.labels.includes('label' + i);
      });
      if (one('#requestReadReceipt'))
        one('#requestReadReceipt').checked = draft && !!selected.receipt;
    }
    form.addEventListener('input', event => {
      if (event.target.type !== 'file') submit(true, true);
    });
    function submit(asDraft, automatic = false) {
      const text = (body.isContentEditable ? body.innerText : body.value).trim();
      if (!asDraft) {
        to.required = true;
        if (![to, cc, bcc].filter(Boolean).every((field) => field.reportValidity())) return;
        if (!text || !to.value.trim()) {
          (!text ? body : to).focus();
          return;
        }
      }
      write(asDraft, {
        address: to.value.trim(),
        cc: cc?.value,
        bcc: bcc?.value,
        subject: asDraft ? subject.value : subject.value.trim(),
        body: asDraft ? (body.isContentEditable ? body.innerText : body.value) : text,
        labels: all('input[value][type=checkbox]', form).flatMap((el, i) =>
          el.checked ? ['label' + i] : []
        ),
        receipt: one('#requestReadReceipt')?.checked,
        files: filenames,
      }, automatic);
    }
    form.onsubmit = (event) => {
      event.preventDefault();
      submit(false);
    };
    one('#saveDraft').onclick = () => submit(true);
    one('#discardMessage').onclick = () => {
      if (window.confirm(t('Discard draft?', '¿Descartar borrador?', 'تجاهل المسودة؟'))) {
        if (savedDraft) change('trash', [savedDraft]);
        location.assign(inbox);
      }
    };
    one('#attachments + button').onclick = () => files.click();
  }

  const detail = one('.message-body');
  if (detail) {
    if (currentId && (!selected || selected.folder === 'drafts' || selected.draft || selected.previous === 'drafts')) {
      location.replace(inbox);
      return;
    }
    const view = selected ||
      messages.find((item) => item.sample === 0) || {
        id: 'sample0',
        sample: 0,
        address: 'sarah.johnson@example.test',
        subject: one('.message-header h4').textContent.trim(),
        body: detail.innerText,
        labels: ['label0'],
        folder: 'inbox',
      };
    if (!messages.includes(view)) messages.push(view);
    view.read = true;
    save();
    const actions = document.createElement('div');
    actions.className = 'mb-2';
    actions.dataset.flowMessage = JSON.stringify({
      kind: 'mail', threadId: view.id, messageId: view.id, title: view.subject || view.name,
    });
    detail.before(actions);
    if (currentId) {
      detail.tabIndex = -1;
      detail.focus({ preventScroll: true });
      actions.scrollIntoView({ block: 'center' });
    }
    const attachments = one('.attachments');
    if (view.sample !== 0) {
      display(one('.message-header h4'), view.subject);
      display(detail, view.body);
      detail.style.whiteSpace = 'pre-wrap';
      attachments.replaceChildren();
      (view.files || []).forEach((name) => {
        const span = document.createElement('span');
        span.className = 'badge bg-secondary me-2';
        display(span, name);
        attachments.append(span);
      });
      display(one('.message-header h6'), view.name);
      display(
        one('.message-header .text-muted.small'),
        [view.address, view.cc, view.bcc].filter(Boolean).join(', ')
      );
      display(one('.message-header .text-end > div'), view.date);
      one('.message-header img').remove();
    } else {
      all('button,a', attachments).forEach((button) => {
        button.onclick = (event) => {
          event.preventDefault();
          const download = document.createElement('a');
          download.download = 'sample-summary.txt';
          download.href = URL.createObjectURL(
            new Blob([view.subject, '\n\n', detail.innerText], { type: 'text/plain' })
          );
          download.click();
          setTimeout(() => URL.revokeObjectURL(download.href), 1000);
        };
        button.title = t(
          'Download sample summary (.txt)',
          'Descargar resumen de muestra (.txt)',
          'تنزيل ملخص تجريبي (.txt)'
        );
      });
    }
    const act = [
      'reply',
      'all',
      'forward',
      'star',
      'print',
      'trash',
      'unread',
      'label',
      'block',
      'spam',
    ];
    all(
      '.col-lg-9 .card-header button:not(.dropdown-toggle),.col-lg-9 .card-header .dropdown-item'
    ).forEach((button, index) => {
      const action = act[index];
      const star = () => {
        button.classList.toggle('text-warning', !!view.star);
        button.setAttribute('aria-pressed', String(!!view.star));
      };
      if (action === 'star') star();
      button.onclick = (event) => {
        event.preventDefault();
        if (['reply', 'all', 'forward'].includes(action)) {
          location.assign(
            'mailbox-compose.html?reply=' + action + '&message=' + encodeURIComponent(view.id)
          );
        } else if (action === 'print') window.print();
        else if (change(action, [view])) {
          if (action === 'star') star();
          else location.assign(inbox);
        }
      };
    });
    const form = one('.quick-reply form');
    const input = one('textarea', form);
    const file = document.createElement('input');
    file.type = 'file';
    file.hidden = true;
    form.append(file);
    const [attach, emoji, draft] = all('button', form);
    attach.onclick = () => file.click();
    file.onchange = () => {
      attach.textContent = file.files[0]?.name || '+';
    };
    emoji.onclick = () => {
      input.setRangeText('🙂', input.selectionStart, input.selectionEnd, 'end');
      input.focus();
    };
    const send = (asDraft) => {
      if (!input.value.trim()) {
        input.focus();
        return;
      }
      write(asDraft, {
        address: view.address,
        subject: 'Re: ' + view.subject,
        body: input.value,
        labels: [],
        files: Array.from(file.files, (f) => f.name),
      });
    };
    draft.onclick = () => send(true);
    form.onsubmit = (e) => {
      e.preventDefault();
      send(false);
    };
    const hint = document.createElement('small');
    hint.textContent = notice;
    form.prepend(hint);
  }
})();
