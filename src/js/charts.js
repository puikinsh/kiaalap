import { saveState, watchState } from './campus.js';
/* Kiaalap Dashboard - Charts Initialization */

// Imported rather than read off `window.Chart`, so this module states its own
// dependency and lints cleanly. The page-specific chart runtime shares this import.
import Chart from 'chart.js/auto';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reducedMotion) Chart.defaults.animation = false;

// Chart.js default configuration
Chart.defaults.font.family =
  '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
// Keep canvas labels legible when the system or the saved mode changes.
function applyChartTheme() {
  const dark = document.documentElement.dataset.legacyTheme === 'dark';
  const ink = dark ? '#b9c9de' : '#55647a';
  const line = dark ? '#36455a' : '#e3e8ef';
  Chart.defaults.color = ink;
  Chart.defaults.borderColor = line;
  for (const chart of Object.values(Chart.instances)) {
    const { plugins, scales } = chart.options;
    if (plugins?.legend?.labels) plugins.legend.labels.color = ink;
    for (const scale of Object.values(scales || {})) {
      if (scale.ticks) scale.ticks.color = ink;
      if (scale.grid) scale.grid.color = line;
    }
    chart.update('none');
  }
}
applyChartTheme();
window.addEventListener('legacychange', applyChartTheme);

Chart.defaults.plugins.legend.display = true;
Chart.defaults.plugins.legend.position = 'bottom';

document.addEventListener('DOMContentLoaded', function () {
  // ========================================
  // UNIVERSITY EARNINGS CHART
  // ========================================
  const earningsCtx = document.getElementById('earningsChart');
  if (earningsCtx) {
    const chart = new Chart(earningsCtx.getContext('2d'), {
      type: 'line',
      data: {
        labels: [
          'Jan',
          'Feb',
          'Mar',
          'Apr',
          'May',
          'Jun',
          'Jul',
          'Aug',
          'Sep',
          'Oct',
          'Nov',
          'Dec',
        ],
        datasets: [
          {
            label: 'CSE',
            data: [30, 45, 40, 50, 55, 60, 65, 70, 68, 75, 80, 85],
            borderColor: '#006DF0',
            backgroundColor: 'rgba(0, 109, 240, 0.1)',
            borderWidth: 2,
            tension: 0.4,
            fill: true,
          },
          {
            label: 'Accounting',
            data: [20, 30, 35, 30, 40, 45, 50, 55, 52, 58, 60, 65],
            borderColor: '#933EC5',
            backgroundColor: 'rgba(147, 62, 197, 0.1)',
            borderWidth: 2,
            tension: 0.4,
            fill: true,
          },
          {
            label: 'Electrical',
            data: [15, 20, 25, 28, 30, 35, 38, 40, 42, 45, 48, 50],
            borderColor: '#65b12d',
            backgroundColor: 'rgba(101, 177, 45, 0.1)',
            borderWidth: 2,
            tension: 0.4,
            fill: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            mode: 'index',
            intersect: false,
            backgroundColor: 'rgba(0,0,0,0.8)',
            padding: 12,
            cornerRadius: 8,
            titleFont: {
              size: 14,
            },
            bodyFont: {
              size: 13,
            },
            callbacks: {
              label: function (context) {
                let label = context.dataset.label || '';
                if (label) {
                  label += ': $';
                }
                label += context.parsed.y + 'k';
                return label;
              },
            },
          },
        },
        scales: {
          x: {
            grid: {
              display: false,
            },
            ticks: {
              font: {
                size: 11,
              },
            },
          },
          y: {
            beginAtZero: true,
            grid: {
              borderDash: [5, 5],
              color: 'rgba(0,0,0,0.05)',
            },
            ticks: {
              font: {
                size: 11,
              },
              callback: function (value) {
                return '$' + value + 'k';
              },
            },
          },
        },
      },
    });
    wireEarnings(chart);
  }

  // ========================================
  // ADMISSION STATISTICS CHART
  // ========================================
  const admissionCtx = document.getElementById('admissionChart');
  if (admissionCtx) {
    new Chart(admissionCtx.getContext('2d'), {
      type: 'bar',
      data: {
        labels: [
          'Jan',
          'Feb',
          'Mar',
          'Apr',
          'May',
          'Jun',
          'Jul',
          'Aug',
          'Sep',
          'Oct',
          'Nov',
          'Dec',
        ],
        datasets: [
          {
            label: 'Python',
            data: [65, 70, 75, 81, 85, 88, 90, 92, 88, 85, 82, 80],
            backgroundColor: '#006DF0',
            borderRadius: 4,
            barThickness: 20,
          },
          {
            label: 'PHP',
            data: [45, 48, 50, 52, 55, 58, 60, 62, 58, 55, 52, 50],
            backgroundColor: '#933EC5',
            borderRadius: 4,
            barThickness: 20,
          },
          {
            label: 'Java',
            data: [55, 58, 60, 62, 65, 68, 70, 72, 68, 65, 62, 60],
            backgroundColor: '#65b12d',
            borderRadius: 4,
            barThickness: 20,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              padding: 20,
              usePointStyle: true,
              font: {
                size: 12,
              },
            },
          },
          tooltip: {
            backgroundColor: 'rgba(0,0,0,0.8)',
            padding: 12,
            cornerRadius: 8,
            callbacks: {
              label: function (context) {
                let label = context.dataset.label || '';
                if (label) {
                  label += ': ';
                }
                label += context.parsed.y + ' students';
                return label;
              },
            },
          },
        },
        scales: {
          x: {
            grid: {
              display: false,
            },
            ticks: {
              font: {
                size: 11,
              },
            },
          },
          y: {
            beginAtZero: true,
            grid: {
              borderDash: [5, 5],
              color: 'rgba(0,0,0,0.05)',
            },
            ticks: {
              font: {
                size: 11,
              },
            },
          },
        },
      },
    });
  }

  // ========================================
  // SPARKLINE CHARTS
  // ========================================

  // Visits Sparkline
  const visitsSparklineCtx = document.getElementById('visitsSparkline');
  if (visitsSparklineCtx) {
    new Chart(visitsSparklineCtx.getContext('2d'), {
      type: 'line',
      data: {
        labels: Array.from({ length: 7 }, () => ''),
        datasets: [
          {
            data: [45, 52, 48, 65, 58, 72, 68],
            borderColor: '#6366f1',
            backgroundColor: 'rgba(99, 102, 241, 0.1)',
            borderWidth: 2,
            tension: 0.4,
            fill: true,
            pointRadius: 0,
            pointHoverRadius: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            enabled: false,
          },
        },
        scales: {
          x: {
            display: false,
          },
          y: {
            display: false,
          },
        },
      },
    });
  }

  // Page Views Sparkline
  const pageViewsSparklineCtx = document.getElementById('pageViewsSparkline');
  if (pageViewsSparklineCtx) {
    new Chart(pageViewsSparklineCtx.getContext('2d'), {
      type: 'line',
      data: {
        labels: Array.from({ length: 7 }, () => ''),
        datasets: [
          {
            data: [30, 35, 40, 38, 45, 50, 48],
            borderColor: '#0ea5e9',
            backgroundColor: 'rgba(14, 165, 233, 0.1)',
            borderWidth: 2,
            tension: 0.4,
            fill: true,
            pointRadius: 0,
            pointHoverRadius: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            enabled: false,
          },
        },
        scales: {
          x: {
            display: false,
          },
          y: {
            display: false,
          },
        },
      },
    });
  }

  // Bounce Rate Sparkline
  const bounceRateSparklineCtx = document.getElementById('bounceRateSparkline');
  if (bounceRateSparklineCtx) {
    new Chart(bounceRateSparklineCtx.getContext('2d'), {
      type: 'line',
      data: {
        labels: Array.from({ length: 7 }, () => ''),
        datasets: [
          {
            data: [25, 22, 20, 18, 19, 17, 18],
            borderColor: '#ef4444',
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            borderWidth: 2,
            tension: 0.4,
            fill: true,
            pointRadius: 0,
            pointHoverRadius: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            enabled: false,
          },
        },
        scales: {
          x: {
            display: false,
          },
          y: {
            display: false,
            reverse: true, // Lower bounce rate is better
          },
        },
      },
    });
  }

  // ========================================
  // ANIMATED COUNTERS
  // ========================================
  function animateCounter(element, target, duration = 2000) {
    if (reducedMotion) {
      element.textContent = target.toLocaleString();
      return;
    }
    let started;
    function tick(now) {
      started ??= now;
      const progress = Math.min((now - started) / duration, 1);
      element.textContent = Math.floor(target * progress).toLocaleString();
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // Animate all counters on page load
  const counters = document.querySelectorAll('.counter');
  counters.forEach((counter) => {
    const target = parseInt(counter.textContent.replace(/,/g, ''));
    if (!isNaN(target)) {
      animateCounter(counter, target);
    }
  });

  // ========================================
  // PROGRESS BAR ANIMATIONS
  // ========================================
  function animateProgressBars() {
    if (reducedMotion) return;
    const progressBars = document.querySelectorAll('.progress-bar');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const progressBar = entry.target;
            const width = progressBar.style.width;
            progressBar.style.width = '0';
            setTimeout(() => {
              progressBar.style.width = width;
            }, 100);
            observer.unobserve(progressBar);
          }
        });
      },
      { threshold: 0.1 }
    );

    progressBars.forEach((progressBar) => {
      observer.observe(progressBar);
    });
  }

  // Initialize progress bar animations
  animateProgressBars();

  // ========================================
  // REFRESH DATA (MOCK)
  // ========================================
  document.querySelectorAll('[data-refresh]').forEach((button) => {
    button.addEventListener('click', function () {
      const card = this.closest('.card');
      if (card) {
        // Add loading state
        card.style.opacity = '0.6';

        // Simulate data refresh
        setTimeout(() => {
          card.style.opacity = '1';
          // Here you would update the chart data
        }, 1000);
      }
    });
  });

  // ========================================
  // EXPORT FUNCTIONALITY
  // ========================================
  document.querySelectorAll('[data-export]').forEach((button) => {
    button.addEventListener('click', function () {
      const format = this.dataset.export;
      console.log(`Exporting data in ${format} format...`);
      // Implement actual export logic here
    });
  });
});

function wireEarnings(chart) {
  const period = document.getElementById('earnings-period');
  const controls = document.getElementById('earnings-departments');
  const total = document.getElementById('earnings-total');
  if (!period || !controls || !total) return;

  const months = [...chart.data.labels];
  const series = chart.data.datasets.map((dataset) => [...dataset.data]);
  const currency = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });

  // One set of native controls drives the visible lines and their accessible totals.
  const filters = chart.data.datasets.map((dataset, i) => {
    const label = document.createElement('label');
    label.className = 'border rounded py-1 px-2 small d-flex align-items-center gap-2';
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = true;
    checkbox.style.accentColor = dataset.borderColor;
    checkbox.addEventListener('change', update);
    const caption = document.createElement('span');
    label.append(checkbox, caption);
    controls.append(label);
    return { checkbox, caption, dataset, values: series[i] };
  });

  const key = 'kiaalap.earnings.v1';
  function update(persist = true) {
    const fullYear = period.value === 'all';
    const start = fullYear ? 0 : Number(period.value) * 3;
    const end = fullYear ? months.length : start + 3;
    chart.data.labels = months.slice(start, end);
    const selected = filters.filter((item) => item.checkbox.checked).length;
    let combined = 0;
    filters.forEach(({ checkbox, caption, dataset, values }, i) => {
      dataset.data = values.slice(start, end);
      const subtotal = dataset.data.reduce((sum, amount) => sum + amount, 0);
      const value = document.createElement('bdi');
      value.dir = 'ltr';
      value.textContent = '$' + subtotal + 'k';
      const name = dataset.label === 'Electrical' ? 'Electrical Engineering' : dataset.label;
      caption.replaceChildren(name, ' ', value);
      checkbox.disabled = selected === 1 && checkbox.checked;
      chart.setDatasetVisibility(i, checkbox.checked);
      if (checkbox.checked) combined += subtotal;
    });
    total.textContent = currency.format(combined * 1000);
    if (persist) {
      const departments = filters
        .filter((item) => item.checkbox.checked)
        .map((item) => item.dataset.label);
      saveState(key, { period: period.value, departments, total: combined * 1000 });
    }
    chart.update();
  }

  period.addEventListener('change', update);
  watchState(key, (saved) => {
    period.value = ['0', '1', '2', '3'].includes(saved?.period) ? saved.period : 'all';
    const departments = Array.isArray(saved?.departments) ? saved.departments : [];
    const hasMatch = filters.some((item) => departments.includes(item.dataset.label));
    filters.forEach(({ checkbox, dataset }) => {
      checkbox.checked = !hasMatch || departments.includes(dataset.label);
    });
    update(false);
  });

  document.getElementById('export-earnings')?.addEventListener('click', () => {
    const columns = filters.filter((item) => item.checkbox.checked).map((item) => item.dataset);
    const rows = [
      ['Month', ...columns.map((column) => column.label + ' (USD)')],
      ...chart.data.labels.map((month, i) => [
        month,
        ...columns.map((column) => column.data[i] * 1000),
      ]),
    ];
    const csv = rows.map((row) => row.join(',')).join('\r\n');
    const link = document.createElement('a');
    link.download = 'department-earnings.csv';
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });
}
