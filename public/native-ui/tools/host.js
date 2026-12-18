export default {
  slug: 'kiaalap', name: 'Kiaalap', color: '#1B60C4',
  mount: '#main-content',
  hide: ':scope > .container-fluid',
  widgets: ':scope > .container-fluid > :is(.dashboard-row, .dashboard-grid)',
  card: 'dashboard-card',
  body: 'dashboard-card-body',
  heading: 'h5 dashboard-card-title',
  primary: 'btn btn-primary',
  secondary: 'btn btn-outline-primary',
  input: 'form-control',
  table: 'table table-hover align-middle',
  title: 'h3 font-bold mb-0',
  destinations: {
    components: 'buttons.html',
    theme: 'index.html?tool=theme',
    calendar: 'events.html',
    email: 'mailbox.html',
    compose: 'mailbox-compose.html',
    chat: 'index.html?tool=chat',
    profile: 'professor-profile.html',
    settings: 'index.html?tool=customize',
    signin: 'login.html',
    signup: 'register.html',
    analytics: 'analytics.html',
    maps: 'google-map.html'
  }
};
