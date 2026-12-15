(() => {
  'use strict';
  const KEY = 'supper-club-planner-v1';
  const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const startOfWeek = (date) => { const d = new Date(date); d.setHours(12,0,0,0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };
  const addDays = (date, count) => { const d = new Date(date); d.setDate(d.getDate() + count); return d; };
  const keyForWeek = (date) => startOfWeek(date).toISOString().slice(0,10);
  const blankDay = () => ({ meal: '', mode: 'home', sides: '', salad: false, saladType: 'Caesar', dressing: 'Olive Garden' });
  const modeNames = { home: 'Cook at home', restaurant: 'Eat out', takeout: 'Takeout' };
  const example = () => ({
    ideas: [
      { id: 'pasta-example', meal: 'Pasta', sides: 'Warm sauce (separate pan)\nGround beef (separate pan)', salad: true, saladType: 'Caesar', dressing: 'Olive Garden' },
      { id: 'scallopini-example', meal: 'Chicken scallopini', sides: 'Rice\nMashed potatoes\nSteamed mixed veggies', salad: true, saladType: 'Garden', dressing: 'Italian' }
    ],
    weeks: { '2026-12-14': [
      { meal: 'Pasta', sides: 'Warm sauce (separate pan)\nGround beef (separate pan)', salad: true, saladType: 'Caesar', dressing: 'Olive Garden' },
      blankDay(), blankDay(), blankDay(), blankDay(), blankDay(), blankDay()
    ] }
  });
  let state;
  try { state = JSON.parse(localStorage.getItem(KEY)) || example(); } catch { state = example(); }
  if (!state || !Array.isArray(state.ideas) || !state.weeks) state = example();
  const todayWeek = startOfWeek(new Date());
  // On Sunday, default to the upcoming Monday so the planner opens on the week ahead.
  let week = new Date().getDay() === 0 ? addDays(todayWeek, 7) : todayWeek;
  const $ = (s, root=document) => root.querySelector(s);
  const grid = $('#days-grid');
  const dayTemplate = $('#day-template');
  const esc = (value) => String(value || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const dayData = (idx) => (state.weeks[keyForWeek(week)] || (state.weeks[keyForWeek(week)] = Array.from({length:7}, blankDay)))[idx];
  const save = (message='Saved in this browser') => { try { localStorage.setItem(KEY, JSON.stringify(state)); $('#save-status').textContent = message; } catch { $('#save-status').textContent = 'Could not save — browser storage unavailable'; } };
  const formatted = (d, options) => new Intl.DateTimeFormat(undefined, options).format(d);
  function render() {
    const wk = keyForWeek(week); const end = addDays(week, 6);
    $('#week-title').textContent = wk === keyForWeek(startOfWeek(new Date())) ? 'This week' : 'Dinner plan';
    $('#date-range').textContent = `${formatted(week,{month:'long',day:'numeric'})} – ${formatted(end,{month:'long',day:'numeric',year:'numeric'})}`;
    grid.replaceChildren();
    const today = new Date();
    for (let i=0;i<7;i++) {
      const d = addDays(week,i); const data = dayData(i); const node = dayTemplate.content.cloneNode(true); const card = $('.day-card',node);
      $('.day-name',node).textContent = dayNames[i]; $('.day-date',node).textContent = formatted(d,{month:'short',day:'numeric'}); $('.day-number',node).textContent = String(d.getDate());
      if (d.toDateString() === today.toDateString()) card.classList.add('is-today');
      const meal = $('.meal-input',node); const mode = $('.mode-select',node); const sides = $('.sides-input',node); const salad = $('.salad-check',node); const options = $('.salad-options',node); const type = $('.salad-type',node); const dressing = $('.salad-dressing',node);
      meal.value = data.meal || ''; mode.value = modeNames[data.mode] ? data.mode : 'home'; sides.value = data.sides || ''; salad.checked = !!data.salad; options.hidden = !salad.checked; type.value = data.saladType || 'Caesar'; dressing.value = data.dressing || 'Olive Garden';
      const update = () => { const target=dayData(i); target.meal=meal.value; target.mode=mode.value; target.sides=sides.value; target.salad=salad.checked; target.saladType=type.value; target.dressing=dressing.value; options.hidden=!salad.checked; save(); };
      [meal,sides,salad,type,dressing].forEach(el => el.addEventListener(el.tagName==='TEXTAREA'||el.type==='text'?'input':'change',update));
      mode.addEventListener('change',update);
      $('.save-idea',node).addEventListener('click',()=>{
        update(); if (!meal.value.trim()) { meal.focus(); $('#save-status').textContent='Add a dinner name before saving it'; return; }
        const copy={meal:meal.value.trim(),mode:mode.value,sides:sides.value.trim(),salad:salad.checked,saladType:type.value,dressing:dressing.value};
        const exists=state.ideas.some(x=>JSON.stringify([x.meal,x.mode||'home',x.sides,x.salad,x.saladType,x.dressing])===JSON.stringify([copy.meal,copy.mode,copy.sides,copy.salad,copy.saladType,copy.dressing]));
        if(!exists) state.ideas.push({...copy,id:`idea-${Date.now()}-${Math.random().toString(36).slice(2,7)}`});
        save(exists?'That idea is already saved':'Meal idea saved'); renderIdeas();
      });
      $('.clear-day',node).addEventListener('click',()=>{state.weeks[wk][i]=blankDay();save();render();});
      grid.append(node);
    }
    renderIdeas();
  }
  function renderIdeas(){
    const host=$('#ideas-list'); $('#idea-count').textContent=state.ideas.length;
    if(!state.ideas.length){host.innerHTML='<div class="empty-ideas">Your idea box is empty. Fill out a dinner above and choose “Save as meal idea.”</div>';return;}
    host.innerHTML=state.ideas.map(item=>`<article class="idea-card"><div><strong>${esc(item.meal)}</strong><small>${esc([modeNames[item.mode]||modeNames.home,item.sides,item.salad?`${item.saladType} salad · ${item.dressing} dressing`: ''].filter(Boolean).join(' · ')||'No sides added')}</small></div><button class="remove-idea" type="button" data-id="${esc(item.id)}" aria-label="Remove ${esc(item.meal)} from meal ideas">×</button></article>`).join('');
    host.querySelectorAll('.remove-idea').forEach(btn=>btn.addEventListener('click',()=>{state.ideas=state.ideas.filter(x=>x.id!==btn.dataset.id);save('Meal idea removed');renderIdeas();}));
  }
  $('#prev-week').addEventListener('click',()=>{week=addDays(week,-7);render();});
  $('#next-week').addEventListener('click',()=>{week=addDays(week,7);render();});
  $('#this-week').addEventListener('click',()=>{week=startOfWeek(new Date());render();});
  $('#shuffle-week').addEventListener('click',()=>{
    if(!state.ideas.length){$('#save-status').textContent='Save at least one meal idea first';$('#ideas-title').scrollIntoView({behavior:'smooth'});return;}
    const next=addDays(week,7); const nextKey=keyForWeek(next); const current=state.weeks[keyForWeek(week)]||[];
    let pool=[...state.ideas]; for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
    const shuffled=Array.from({length:7},(_,i)=>{
      if(pool.length>1 && current[i]?.meal && pool[i%pool.length]?.meal===current[i].meal){
        const alt=pool.findIndex((x,n)=>n!==i%pool.length && x.meal!==current[i].meal);
        if(alt>=0)[pool[i%pool.length],pool[alt]]=[pool[alt],pool[i%pool.length]];
      }
      const pick=pool[i%pool.length]; return {meal:pick.meal,mode:modeNames[pick.mode]?pick.mode:'home',sides:pick.sides,salad:!!pick.salad,saladType:pick.saladType||'Caesar',dressing:pick.dressing||'Olive Garden'};
    });
    state.weeks[nextKey]=shuffled; week=next; save('Next week is ready'); render(); window.scrollTo({top:$('.planner').offsetTop-12,behavior:'smooth'});
  });
  render();
})();
