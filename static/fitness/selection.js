(()=> {
 const root=document.getElementById('fitness-builder'); if(!root)return;
 const $=id=>document.getElementById(id);
 let exercises=[],selected=new Set(),category='All',durations={};
 const labels={beginner:'Foundation movements focused on control, confidence and technique.',advanced:'More demanding strength, stability and endurance variations.',professional:'High-skill and high-demand movements. Build prerequisites before attempting these.'};
 const level=$('fitness-level'),search=$('fitness-search'),grid=$('fitness-grid'),cats=$('fitness-categories'),duration=$('fitness-duration'),warmupDuration=$('fitness-warmup-duration');
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const total=()=>[...selected].reduce((n,id)=>n+(durations[id]||0),0);
 const target=()=>Number(duration.value);
 const warmup=()=>Number(warmupDuration.value);
 const cooldown=()=>target()<=15?3:5;
 const mainTarget=()=>Math.max(0,target()-warmup()-cooldown());
 function distribute(){const ids=[...selected];if(!ids.length)return;const base=Math.floor(mainTarget()/ids.length),extra=mainTarget()%ids.length;ids.forEach((id,i)=>durations[id]=base+(i<extra?1:0));}
 function renderPlan(){
  const chosen=exercises.filter(e=>selected.has(e.id)),sum=total(),left=mainTarget()-sum;
  $('fitness-warmup').textContent=warmup()+' min';$('fitness-main-time').textContent=sum+' / '+mainTarget()+' min';$('fitness-cooldown').textContent=cooldown()+' min';
  $('fitness-count').textContent=chosen.length+' exercises selected';
  $('fitness-selected-list').innerHTML=chosen.length?chosen.map(e=>'<div class="fitness-selected-row"><span>'+esc(e.name)+'</span><label>Minutes <select data-time="'+e.id+'" aria-label="Minutes for '+esc(e.name)+'">'+Array.from({length:61},(_,i)=>i).filter(n=>n>0).map(n=>'<option value="'+n+'" '+((durations[e.id]||1)===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label><button type="button" data-remove="'+e.id+'">Remove</button></div>').join(''):'Choose exercises, then assign minutes to each one.';
  $('fitness-total').textContent=sum+warmup()+cooldown();$('fitness-target').textContent=target();
  $('fitness-remaining').textContent=left>0?left+' min remaining for main exercises':left<0?Math.abs(left)+' min over main-workout target':'Main workout allocated';
  $('fitness-time-fill').style.width=Math.min(100,(sum+warmup()+cooldown())/target()*100)+'%';$('fitness-time-fill').classList.toggle('is-over',left<0);
  $('fitness-feedback').textContent=!chosen.length?'Choose exercises from the library or use the WHO-informed starter set.':left===0?'Your exercises, warm-up and cool-down add up to the full workout.':left>0?'Allocate '+left+' more minute'+(left===1?'':'s')+' to the main workout.':'Reduce exercise time by '+Math.abs(left)+' minutes to match the main-workout allocation.';
  $('fitness-selected-list').querySelectorAll('[data-time]').forEach(s=>s.addEventListener('change',()=>{durations[s.dataset.time]=Number(s.value);renderPlan();}));
  $('fitness-selected-list').querySelectorAll('[data-remove]').forEach(b=>b.addEventListener('click',()=>{selected.delete(b.dataset.remove);delete durations[b.dataset.remove];render();}));
 }
 function render(){
  const q=search.value.trim().toLowerCase(),list=exercises.filter(e=>e.level===level.value&&(category==='All'||e.category===category)&&[e.name,e.category,e.muscles,e.movement].join(' ').toLowerCase().includes(q));
  $('fitness-level-note').textContent=labels[level.value];$('fitness-visible-count').textContent=list.length+' exercises';
  grid.innerHTML=list.length?list.map(e=>'<article class="fitness-card"><div class="fitness-card-visual"><img src="/images/fitness/universal-character.svg" alt="Universal character illustration for '+esc(e.name)+'"><button class="fitness-play" type="button" data-play="'+e.id+'">▶ Preview</button></div><div class="fitness-card-body"><h3>'+esc(e.name)+'</h3><span class="fitness-card-meta">'+esc(e.category)+' · '+esc(e.muscles)+'</span><p>'+esc(e.description)+'</p><div class="fitness-card-footer"><span class="fitness-tag">'+esc(e.movement)+'</span><button class="fitness-add" type="button" data-select="'+e.id+'" aria-pressed="'+selected.has(e.id)+'">'+(selected.has(e.id)?'Selected ✓':'Add to plan +')+'</button></div></div></article>').join(''):'<p class="fitness-empty">No exercises match these filters.</p>';
  grid.querySelectorAll('[data-select]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.select;if(selected.has(id)){selected.delete(id);delete durations[id];}else{selected.add(id);durations[id]=1;}render();}));
  grid.querySelectorAll('[data-play]').forEach(b=>b.addEventListener('click',()=>{const e=exercises.find(x=>x.id===b.dataset.play);alert('Movement preview for '+e.name+' will be added in the animation phase.');}));
  renderPlan();
 }
 function renderCats(){const values=['All',...new Set(exercises.filter(e=>e.level===level.value).map(e=>e.category))].sort((a,b)=>a==='All'?-1:b==='All'?1:a.localeCompare(b));if(!values.includes(category))category='All';cats.innerHTML=values.map(c=>'<button type="button" data-category="'+esc(c)+'" aria-pressed="'+(category===c)+'">'+esc(c)+'</button>').join('');cats.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{category=b.dataset.category;renderCats();render();}));}
 function recommended(){const pool=exercises.filter(e=>e.level===level.value),priorities=['Push','Squat','Hip','Core','Cardio'],chosen=[];priorities.forEach(m=>{const found=pool.find(e=>e.movement===m&&!chosen.includes(e));if(found)chosen.push(found);});if(chosen.length<5)pool.forEach(e=>{if(chosen.length<5&&!chosen.includes(e))chosen.push(e);});selected=new Set(chosen.map(e=>e.id));distribute();render();}
 level.addEventListener('change',()=>{category='All';renderCats();render();});search.addEventListener('input',render);
 duration.addEventListener('change',()=>{distribute();renderPlan();});warmupDuration.addEventListener('change',()=>{distribute();renderPlan();});
 $('fitness-recommend').addEventListener('click',recommended);$('fitness-clear').addEventListener('click',()=>{selected.clear();durations={};render();});
 fetch('/fitness/exercises.json').then(r=>{if(!r.ok)throw Error('Catalogue unavailable');return r.json();}).then(data=>{exercises=data.exercises;renderCats();render();}).catch(()=>{grid.innerHTML='<p class="fitness-empty">The exercise catalogue could not be loaded. Please refresh the page.</p>';});
})();