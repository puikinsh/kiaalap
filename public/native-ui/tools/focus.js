import { render as list, grid, metric, link, button, field, read, write, t, edit } from './focus-common.js';
import { localDate } from './data/calendar-store.js';

// Mirrors the eight student cards in all-students.html.
const students = [
  [
    "Alex Johnson",
    "Computer Science"
  ],
  [
    "Sarah Miller",
    "Business Administration"
  ],
  [
    "Mike Chen",
    "Engineering"
  ],
  [
    "Emma Wilson",
    "Medicine"
  ],
  [
    "James Brown",
    "Psychology"
  ],
  [
    "Lisa Anderson",
    "Mathematics"
  ],
  [
    "David Lee",
    "Physics"
  ],
  [
    "Amy Garcia",
    "Chemistry"
  ]
];
export function render(ctx) {
  const today = localDate(new Date());
  const date = field('Class date','attendance-date',today,'date',{required:true});
  const key = () => 'attendance-'+(date.querySelector('input').value || today);
  date.addEventListener('change',()=>{
    if (!date.querySelector('input').value) date.querySelector('input').value=today;
  });
  const options = ['Unmarked','Present','Late','Absent'];
  const model = {
    title:'Class attendance', columns:['Student','Department','Status'],filters:[date],
    rows() {
      const saved = read(key(),{});
      return students.map(([name,department],i)=>{
        const state = options.includes(saved[i])?saved[i]:options[0];
        return {id:String(i),state,cells:[name,department,t(state)]};
      });
    },
    summary:rows=>[grid(...options.map(option=>metric(option,rows.filter(r=>r.state===option).length)))],
    controls:({id,cells,state})=>[edit(cells[0],state,options,value=>model.update(()=>{
      write(key(),{...read(key(),{}),[id]:value});
    }))],
    actions:rows=>[button('Mark unmarked present',()=>model.update(()=>{
      const saved = {...read(key(),{})};
      for (const r of rows) if (r.state==='Unmarked') saved[r.id]='Present';
      write(key(),saved);
    })),link('Students','all-students.html')],
  };
  list(ctx,model);
}
