// An event ID is independent of its date so multiple sessions can share a day.
document.addEventListener(
  'kiaalap:events',
  ({ detail: { eventData, showEventDetails, eventDetailsModal } }) => {
    const storage = 'kiaalap.events.v1';
    const byId = (id) => document.getElementById(id);
    const t = (en, es, ar) => ({ es, ar })[document.documentElement.lang] || en;
    const form = byId('addEventForm');
    const dialog = byId('addEventModal');
    const view = byId('eventDetailsModal');
    const create = window.bootstrap.Modal.getOrCreateInstance(dialog);
    const list = document.querySelector('.event-list');
    const template = list.firstElementChild.cloneNode(true);
    const heading = byId('addEventModalLabel');
    const submit = dialog.querySelector('[type=submit]');
    const original = [heading.textContent, submit.textContent];
    let editing = null;
    try {
      const saved = JSON.parse(localStorage.getItem(storage));
      if (Array.isArray(saved)) for (const event of saved) eventData[event.id] = event;
    } catch {
      /* Retain the supplied events. */
    }
    function persist() {
      try {
        localStorage.setItem(storage, JSON.stringify(Object.values(eventData).filter((e) => e.id)));
        location.reload();
      } catch {
        window.alert(
          t(
            'Cannot save in this browser',
            'No se puede guardar en este navegador',
            'تعذر الحفظ في المتصفح'
          )
        );
      }
    }
    const register = view.querySelector('.modal-footer .btn-primary');
    const registerLabel = register.textContent.trim();
    const current = () => eventData[view.dataset.event];
    view.addEventListener('show.bs.modal', () => {
      const event = current();
      if (!event) return;
      const [count, max] = event.registered.split(' / ').map(Number);
      register.textContent = event.joined
        ? t('Cancel registration', 'Cancelar registro', 'إلغاء التسجيل')
        : registerLabel;
      register.disabled = !event.joined && (count >= max || event.status === 'Completed');
    });
    const targets = {
      Title: 'title',
      Description: 'description',
      Location: 'location',
      Date: 'date',
      StartTime: 'start',
      EndTime: 'end',
      Capacity: 'capacity',
      Category: 'categoryId',
    };
    function configure(id) {
      editing = id;
      form.reset();
      heading.textContent = id ? t('Edit event', 'Editar evento', 'تعديل الفعالية') : original[0];
      submit.textContent = id ? t('Save changes', 'Guardar cambios', 'حفظ التغييرات') : original[1];
      if (!id) return;
      const event = eventData[id];
      for (const [suffix, prop] of Object.entries(targets))
        byId('event' + suffix).value = event[prop] || '';
      byId('registrationRequired').checked = !!event.required;
    }
    function time(time) {
      const [value, period] = time.trim().split(' ');
      if (!period) return value;
      const [hour, minute] = value.split(':');
      return (
        String((Number(hour) % 12) + (period === 'PM' ? 12 : 0)).padStart(2, '0') + ':' + minute
      );
    }
    for (const [id, event] of Object.entries(eventData)) {
      if (!event.date) {
        event.date = '2024-03-' + id;
        event.categoryId = event.category.toLowerCase().replaceAll(' ', '-');
        [event.start, event.end] = event.time.split(' - ').map(time);
        event.capacity = event.registered.split(' / ')[1] || '';
      }
    }
    const cards = [...list.children];
    for (const [id, event] of Object.entries(eventData)) {
      const fixture = cards.find((el) => el.querySelector('.h4')?.textContent.trim() === id);
      const card = fixture || template.cloneNode(true);
      if (!fixture) list.prepend(card);
      card.dataset.id = id;
      if (event.id) {
        const set = (selector, text) => {
          const el = card.querySelector(selector);
          el.translate = false;
          el.textContent = text;
        };
        set('h6', event.title);
        set('.h4', event.day);
        set('.calendar-mini .small', event.month);
        set('p', event.description);
        set('.flex-grow-1 .badge', event.category);
        set('.event-status', event.status);
        set('.text-end small', event.registered);
        const [clock, location] = card.querySelectorAll('.flex-grow-1 small');
        clock.textContent = event.time;
        location.textContent = event.location;
      }
      const tile = card.querySelector('.calendar-mini');
      tile.tabIndex = 0;
      tile.setAttribute('role', 'button');
      tile.setAttribute('aria-label', event.title);
      tile.onclick = () => showEventDetails(id);
      tile.onkeydown = (e) => {
        if (['Enter', ' '].includes(e.key)) {
          e.preventDefault();
          tile.click();
        }
      };
    }
    const note = document.createElement('small');
    note.className = 'text-muted';
    note.textContent = t(
      'Demo · Saved on this device only',
      'Demo · Guardado solo en este dispositivo',
      'تجربة · يُحفظ على هذا الجهاز فقط'
    );
    form.prepend(note);
    dialog.addEventListener('show.bs.modal', (e) => {
      if (e.relatedTarget) configure(null);
    });
    const end = byId('eventEndTime');
    form.oninput = () => end.setCustomValidity('');
    form.onsubmit = (e) => {
      e.preventDefault();
      const id = editing || 'event-' + Date.now();
      const data = { ...eventData[id], id };
      for (const [suffix, prop] of Object.entries(targets))
        data[prop] = byId('event' + suffix).value.trim();
      if (data.start >= data.end) {
        end.setCustomValidity(
          t('Choose a later end time', 'Elige una hora de fin posterior', 'اختر وقت انتهاء لاحقًا')
        );
        end.reportValidity();
        return;
      }
      const count = parseInt(data.registered, 10) || 0;
      if (data.capacity && Number(data.capacity) < count) {
        byId('eventCapacity').min = count;
        byId('eventCapacity').reportValidity();
        return;
      }
      Object.assign(data, {
        month: new Date(data.date + 'T12:00:00').toLocaleDateString(document.documentElement.lang, {
          month: 'short',
        }),
        day: data.date.slice(-2),
        time: data.start + ' – ' + data.end,
        category: byId('eventCategory').selectedOptions[0].textContent,
        categoryClass: 'bg-primary-subtle text-primary',
        status: data.status || t('Upcoming', 'Próximo', 'قادم'),
        statusClass: 'bg-info',
        registered: count + ' / ' + (data.capacity || '∞'),
        progress: (data.capacity ? (100 * count) / Number(data.capacity) : 0) + '%',
        headerClass: 'bg-primary',
        required: byId('registrationRequired').checked,
      });
      eventData[id] = data;
      if (location.hash === '#new') history.replaceState(null, '', location.pathname);
      persist();
    };
    view.querySelector('.modal-footer .btn-warning').onclick = () => {
      configure(view.dataset.event);
      view.addEventListener('hidden.bs.modal', () => create.show(), { once: true });
      eventDetailsModal.hide();
    };
    register.onclick = () => {
      const data = current();
      data.id = view.dataset.event;
      data.joined = !data.joined;
      const count = (parseInt(data.registered, 10) || 0) + (data.joined ? 1 : -1);
      data.registered = count + ' / ' + (data.capacity || '∞');
      data.progress = (data.capacity ? (100 * count) / Number(data.capacity) : 0) + '%';
      persist();
    };
    const button = (root, icon, fn) =>
      (root.querySelector('button .bi-' + icon).closest('button').onclick = fn);
    function download(name, text, type) {
      const a = document.createElement('a');
      a.download = name;
      a.href = URL.createObjectURL(new Blob([text], { type }));
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
    button(view, 'calendar-plus', () => {
      const event = current();
      const esc = (text) =>
        text.replaceAll('\\', '\\\\').replace(/\r?\n/g, '\\n').replace(/[;,]/g, '\\$&');
      const stamp = (time) => event.date.replaceAll('-', '') + 'T' + time.replace(':', '') + '00';
      download(
        'event.ics',
        [
          'BEGIN:VCALENDAR',
          'VERSION:2.0',
          'PRODID:-//Kiaalap//Campus//EN',
          'BEGIN:VEVENT',
          'UID:' + view.dataset.event + '@example.test',
          'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z',
          'DTSTART:' + stamp(event.start),
          'DTEND:' + stamp(event.end),
          'SUMMARY:' + esc(event.title),
          'LOCATION:' + esc(event.location),
          'END:VEVENT',
          'END:VCALENDAR',
          '',
        ].join('\r\n'),
        'text/calendar'
      );
    });
    button(view, 'share', () =>
      window.prompt(
        t('Event details', 'Detalles del evento', 'تفاصيل الفعالية'),
        [current().title, current().date, current().time, current().location].join(' · ')
      )
    );
    button(view, 'people', () =>
      window.alert([current().title, current().registered, note.textContent].join('\n'))
    );
    const tools = byId('eventsListView');
    button(tools, 'people', () =>
      window.alert(
        Object.values(eventData)
          .map((event) => event.title + ' · ' + event.registered)
          .join('\n')
      )
    );
    button(tools, 'geo-alt', () => {
      configure(null);
      create.show();
      dialog.addEventListener('shown.bs.modal', () => byId('eventLocation').focus(), {
        once: true,
      });
    });
    button(tools, 'bell', () =>
      location.assign(
        'mailbox-compose.html?subject=' + encodeURIComponent(list.querySelector('h6').textContent)
      )
    );
    const [reset, exportList, filter] = tools.querySelectorAll('.dropdown-item');
    reset.onclick = (e) => {
      e.preventDefault();
      for (const card of list.children) card.classList.remove('d-none');
    };
    exportList.onclick = (e) => {
      e.preventDefault();
      const fields = ['title', 'category', 'date', 'time', 'location', 'registered'];
      const rows = [
        fields,
        ...Object.values(eventData).map((data) =>
          fields.map((k) => '"' + data[k].replace(/^\s*[+=@-]/, "'$&").replaceAll('"', '""') + '"')
        ),
      ];
      download('events.csv', rows.map((row) => row.join(',')).join('\r\n'), 'text/csv');
    };
    filter.onclick = (e) => {
      e.preventDefault();
      const query = window.prompt(t('Filter events', 'Filtrar eventos', 'تصفية الفعاليات'));
      if (query !== null)
        for (const card of list.children)
          card.classList.toggle(
            'd-none',
            !card.textContent.toLowerCase().includes(query.trim().toLowerCase())
          );
    };
    if (location.hash === '#new') create.show();
  }
);
