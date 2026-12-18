import { choice, label, money, month, number, peak, persist, record, total } from './report-tools.js';

const key = 'kiaalap.earnings.v1';
const series = {
  CSE: [30, 45, 40, 50, 55, 60, 65, 70, 68, 75, 80, 85],
  Accounting: [20, 30, 35, 30, 40, 45, 50, 55, 52, 58, 60, 65],
  Electrical: [15, 20, 25, 28, 30, 35, 38, 40, 42, 45, 48, 50],
};
export const title = () => label('Campus earnings', 'Ingresos del campus', 'إيرادات الجامعة');
export const question = () => label('Which department earned the most?', '¿Qué departamento obtuvo más ingresos?', 'أي قسم حقق أعلى إيرادات؟');
export const matches = text => /^(?:compare |show |summarize |top |best |highest )?(?:campus |department |quarterly )?(?:earnings|departments?|department revenue)[?.!]*$/i.test(text.trim());

function selection(period, departments = record(key, {}).departments) {
  const names = Object.keys(series);
  const chosen = names.filter(name => Array.isArray(departments) && departments.includes(name));
  const start = period === 'all' ? 0 : Number(period) * 3;
  const end = period === 'all' ? 12 : start + 3;
  return (chosen.length ? chosen : names).map(name => {
    const values = series[name].slice(start, end);
    const amount = values.reduce((a, b) => a + b, 0) * 1000;
    return { name, amount, best: month(start + values.indexOf(Math.max(...values))) };
  });
}

export function changeFilter(period) {
  const items = selection(period);
  return persist(key, { period, departments: items.map(row => row.name), total: total(items, 'amount') });
}

export function report(filter, context = new URLSearchParams()) {
  const options = [['all', label('Academic year', 'Año académico', 'العام الدراسي')], ...[0, 1, 2, 3].map(i => [String(i), label(`Q${i + 1}`, `T${i + 1}`, `الربع ${number(i + 1)}`)])];
  const selected = choice(filter ?? (record(key, {}).period), options);
  const items = selection(selected, context.get('departments')?.split(','));
  const sum = total(items, 'amount');
  const lead = peak(items, 'amount');
  const scope = options.find(([id]) => id === selected)[1];
  const share = amount => `${number(100 * amount / sum)}%`;
  const summary = label(
    `${scope} · ${lead.name} led with ${money(lead.amount)}, or ${share(lead.amount)} of selected earnings.`,
    `${scope} · ${lead.name} lideró con ${money(lead.amount)}, el ${share(lead.amount)} de los ingresos seleccionados.`,
    `${scope} · تصدر قسم ${lead.name} بإيرادات ${money(lead.amount)}، أي ${share(lead.amount)} من الإجمالي المحدد.`
  );
  const high = label('Best month', 'Mejor mes', 'أعلى شهر');
  const amount = label('Earnings', 'Ingresos', 'الإيرادات');
  return {
    options, selected, summary,
    context: { departments: items.map(item => item.name).join(',') },
    stats: [
      [amount, money(sum), scope], [label('Departments', 'Departamentos', 'الأقسام'), number(items.length), label('Selected', 'Seleccionados', 'المحددة')],
      [label('Leading share', 'Mayor cuota', 'أعلى حصة'), share(lead.amount), lead.name],
      [high, lead.best, lead.name],
    ],
    columns: [label('Department', 'Departamento', 'القسم'), high, label('Share', 'Cuota', 'الحصة'), amount],
    rows: items.map(row => ({ cells: [row.name, row.best, share(row.amount), money(row.amount)], weight: row.amount })),
  };
}
