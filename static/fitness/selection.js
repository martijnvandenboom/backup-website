(()=>{
"use strict";
const root=document.getElementById("fitness-builder");if(!root)return;
const $=id=>document.getElementById(id);
let exercises=[],selected=new Set(),category="All",durations={},steps=[],stepIndex=0,remaining=0,deadline=0,paused=false,interval=null,wakeLock=null,transition=false,completedSeconds=0,totalSeconds=0;
const level=$("fitness-level"),search=$("fitness-search"),grid=$("fitness-grid"),cats=$("fitness-categories"),duration=$("fitness-duration"),warmupDuration=$("fitness-warmup-duration");
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const target=()=>Number(duration.value),warmup=()=>Number(warmupDuration.value),cooldown=()=>target()<=15?2:target()<=30?3:5,mainTarget=()=>target()-warmup()-cooldown();
const total=()=>[...selected].reduce((n,id)=>n+(durations[id]||0),0);
const canSpeak=()=>"speechSynthesis"in window&&"SpeechSynthesisUtterance"in window;
function speak(t){if(!canSpeak())return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang="en-GB";u.rate=.94;window.speechSynthesis.speak(u)}
function fmt(n){return String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0")}
function normaliseWarmup(){const max=Math.max(2,target()-cooldown()-1);[...warmupDuration.options].forEach(o=>o.disabled=Number(o.value)>max);if(warmup()>max)warmupDuration.value=String([2,3,5,7,10,15].filter(n=>n<=max).pop()||2)}
function distribute(){const ids=[...selected];if(!ids.length)return;const mins=mainTarget();if(mins<ids.length){ids.sort((a,b)=>a.localeCompare(b));ids.slice(mins).forEach(id=>{selected.delete(id);delete durations[id]})}const keep=[...selected];const base=Math.floor(mainTarget()/keep.length),extra=mainTarget()%keep.length;keep.forEach((id,i)=>durations[id]=base+(i<extra?1:0))}
function renderPlan(){normaliseWarmup();const chosen=exercises.filter(e=>selected.has(e.id)),sum=total(),left=mainTarget()-sum;
$("fitness-warmup").textContent=warmup()+" min";$("fitness-main-time").textContent=sum+" / "+mainTarget()+" min";$("fitness-cooldown").textContent=cooldown()+" min";$("fitness-count").textContent=chosen.length+" exercises selected";
$("fitness-selected-list").innerHTML=chosen.length?chosen.map(e=>'<div class="fitness-selected-row"><span>'+esc(e.name)+'</span><label>Minutes <select data-time="'+e.id+'">'+Array.from({length:Math.max(1,mainTarget())},(_,i)=>i+1).map(n=>'<option value="'+n+'" '+((durations[e.id]||1)===n?"selected":"")+'>'+n+'</option>').join("")+'</select></label><button type="button" data-remove="'+e.id+'">Remove</button></div>').join(""):"Choose exercises, then assign minutes to each one.";
$("fitness-total").textContent=sum+warmup()+cooldown();$("fitness-target").textContent=target();$("fitness-remaining").textContent=left>0?left+" min remaining for main exercises":left<0?Math.abs(left)+" min over target":"Main workout allocated";
$("fitness-time-fill").style.width=Math.min(100,(sum+warmup()+cooldown())/target()*100)+"%";$("fitness-time-fill").classList.toggle("is-over",left<0);
$("fitness-feedback").textContent=!chosen.length?"Choose exercises or use the recommended starter set.":left===0?"Your workout duration is fully allocated.":left>0?"Allocate "+left+" more minute(s) to the main workout.":"Reduce exercise time by "+Math.abs(left)+" minutes.";
$("fitness-start").disabled=!chosen.length||left!==0;
$("fitness-selected-list").querySelectorAll("[data-time]").forEach(s=>s.addEventListener("change",()=>{durations[s.dataset.time]=Number(s.value);renderPlan()}));
$("fitness-selected-list").querySelectorAll("[data-remove]").forEach(b=>b.addEventListener("click",()=>{selected.delete(b.dataset.remove);delete durations[b.dataset.remove];distribute();render()}));
}

const movementCue={
BW001:"Face a wall with hands at chest height. Bend elbows to bring your chest toward the wall, then press away.",
BW002:"Place hands on a stable raised surface. Keep your body straight, lower your chest, then press away.",
BW003:"Keep knees grounded and body aligned from knees to head. Lower your chest with control, then press away.",
BW010:"Stand with feet about shoulder-width apart. Send hips back, bend knees, then drive through your feet to stand.",
BW011:"Sit on a stable chair with feet planted. Lean forward and stand; lower slowly to sit.",
BW013:"Stand near stable support. Step one foot back, bend both knees, then return to standing.",
BW015:"Lie on your back with knees bent and feet flat. Squeeze glutes and lift hips; lower with control.",
BW021:"Lie on your back with arms up and knees bent. Brace abdomen; lower the opposite heel gently, then return.",
BW022:"Start on hands and knees with a neutral spine. Reach opposite arm and leg long; return and switch.",
BW023:"Support yourself on forearms and knees. Keep shoulders over elbows and brace without sagging.",
BW028:"Start on hands and knees. Round your spine gently, then extend into a comfortable arch.",
BW029:"Kneel and sit hips toward heels; reach arms forward. Breathe calmly and relax shoulders.",
BW031:"Stand tall. Alternate lifting knees while swinging opposite arms.",
BW032:"Stand with feet hip-width apart. Step sideways and bring the other foot in; alternate.",
BW036:"Hands just wider than shoulders, body in one line. Lower chest between hands; press back up.",
BW041:"Start in an inverted V with hips high. Bend elbows to lower head toward floor; press away.",
BW048:"Stand tall with feet hip-width apart. Step back, lower both knees, then push back to stand.",
BW049:"Stand tall and step forward. Lower until both knees bend, then push back to start.",
BW051:"Stand wide and shift hips over one bent leg. Keep the other leg long, then push back to centre.",
BW057:"Back against wall, feet forward. Slide down until thighs are comfortable; hold position.",
BW060:"Set forearms on floor with elbows under shoulders. Keep body straight and abdomen braced.",
BW061:"Lie on one side, elbow under shoulder. Lift hips and keep shoulders, hips and feet aligned.",
BW065:"Start in a strong high plank. Drive one knee toward chest, then alternate smoothly.",
BW066:"Stand tall, squat and place hands down. Step feet back one at a time, then step forward and stand.",
BW067:"Stand with arms by sides. Jump feet apart as arms rise; return together.",
BW070:"Use a wall-supported handstand only if competent. Keep body stacked and hold with control; use a spotter.",
BW071:"Only attempt if competent with handstands. Bend elbows carefully, lower head under control, then press up.",
BW073:"Set up in a strong push-up position. Lower under control, press explosively and land softly.",
BW076:"Use a wide stable stance and one hand under chest. Keep trunk square; lower and press without twisting.",
BW082:"Sit tall with hands beside hips. Press hands down, lift hips and legs, and hold.",
BW086:"Stand on one leg near a stable target. Reach free leg forward and lower toward target; stand smoothly.",
BW087:"Balance on one leg with free leg extended forward. Bend standing knee and hip, then drive back up.",
BW091:"Start in a split stance with knees soft. Jump and switch legs in the air; land softly.",
BW092:"Stand with feet hip-width apart. Dip at hips and knees, jump, tuck knees, and land softly.",
BW093:"Stand with feet hip-width apart and swing arms back. Drive forward powerfully, land on both feet and absorb impact.",
BW095:"Squat down and place hands on floor. Step or jump back, perform push-up, return feet and jump.",
BW098:"Set up in a side plank. Lift top leg and reach top arm upward; keep hips lifted.",
BW103:"Use wall support in a stable handstand only if trained. Shift weight carefully and tap opposite shoulder; avoid twisting."
};
function cueFor(e){return movementCue[e.id]||e.description}
function demoMarkup(e){
 const name=e.name.toLowerCase();
 const kind=/squat|lunge|pistol|shrimp|skater/.test(name)?"lower":/plank|push|planche|handstand|l-sit|v-sit|dragon|mountain climber|burpee/.test(name)?"floor":/bridge|dead bug|heel slide|crunch|hollow|bird dog|cat-cow|child|knee-to-chest/.test(name)?"mat":/calf|march|jack|high knees|step|arm circle|wall slide|chest opener|side bend|hip abduction|hip extension/.test(name)?"standing":"mobility";
 const variation=Number(e.id.slice(2))%4;
 return '<div class="fitness-demo fitness-demo-'+kind+' variation-'+variation+'" role="img" aria-label="Movement illustration for '+esc(e.name)+'"><svg viewBox="0 0 320 190" aria-hidden="true"><path class="demo-floor" d="M18 160H302"/><g class="demo-figure"><circle class="demo-head" cx="160" cy="35" r="13"/><path class="demo-body" d="M160 50L160 105"/><path class="demo-arm demo-arm-left" d="M160 62L125 83L100 105"/><path class="demo-arm demo-arm-right" d="M160 62L195 83L220 105"/><path class="demo-leg demo-leg-left" d="M160 105L135 132L120 158"/><path class="demo-leg demo-leg-right" d="M160 105L185 132L200 158"/></g><path class="demo-arrow" d="M255 52q24 20 0 42"/></svg><span>'+esc(e.name)+'</span></div>'
}

function render(){const q=search.value.trim().toLowerCase(),list=exercises.filter(e=>e.level===level.value&&(category==="All"||e.category===category)&&[e.name,e.category,e.muscles,e.movement].join(" ").toLowerCase().includes(q));
$("fitness-level-note").textContent=({beginner:"Foundation movements focused on control, confidence and technique.",advanced:"More demanding strength, stability and endurance variations.",professional:"High-skill movements. Build prerequisites before attempting these."})[level.value];
$("fitness-visible-count").textContent=list.length+" exercises";
grid.innerHTML=list.map(e=>'<article class="fitness-card"><div class="fitness-card-visual motion-'+esc(String(e.movement).toLowerCase().replace(/[^a-z]+/g,"-"))+'">'+demoMarkup(e)+'<button class="fitness-play" type="button" data-preview="'+e.id+'">View details</button></div><div class="fitness-card-body"><h3>'+esc(e.name)+'</h3><span class="fitness-card-meta">'+esc(e.category)+" · "+esc(e.muscles)+'</span><p>'+esc(cueFor(e))+'</p><div class="fitness-card-footer"><span class="fitness-tag">'+esc(e.movement)+'</span><button class="fitness-add" type="button" data-select="'+e.id+'" aria-pressed="'+selected.has(e.id)+'">'+(selected.has(e.id)?"Selected ✓":"Add to plan +")+"</button></div></div></article>').join("");
grid.querySelectorAll("[data-select]").forEach(b=>b.addEventListener("click",()=>{const id=b.dataset.select;if(selected.has(id)){selected.delete(id);delete durations[id]}else{if(selected.size>=mainTarget()){alert("This session has "+mainTarget()+" main-workout minutes, so select no more than "+mainTarget()+" exercises.");return}selected.add(id);durations[id]=1}distribute();render()}));
grid.querySelectorAll("[data-preview]").forEach(b=>b.addEventListener("click",()=>{const e=exercises.find(x=>x.id===b.dataset.preview);alert(e.name+"\n\n"+cueFor(e)+"\n\nMovement family: "+e.movement+"\nEquipment: "+e.equipment)}));
renderPlan()}
function renderCats(){const values=["All",...new Set(exercises.filter(e=>e.level===level.value).map(e=>e.category))].sort((a,b)=>a==="All"?-1:b==="All"?1:a.localeCompare(b));if(!values.includes(category))category="All";cats.innerHTML=values.map(c=>'<button type="button" data-category="'+esc(c)+'" aria-pressed="'+(category===c)+'">'+esc(c)+"</button>").join("");cats.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{category=b.dataset.category;renderCats();render()}))}
function makeSteps(){const warm=[["Easy march","March gently on the spot and let your arms swing."],["Shoulder circles","Make small, relaxed circles with your shoulders."],["Gentle side steps","Step side to side at a comfortable pace."]],cool=[["Slow march","Slow your movement and let your breathing settle."],["Gentle mobility","Move comfortably and avoid forcing any stretch."]];const split=(minutes,count)=>{const sec=minutes*60,base=Math.floor(sec/count);return Array.from({length:count},(_,i)=>base+(i<sec%count?1:0))};const out=[];warm.forEach((x,i)=>out.push({phase:"Warm-up",name:x[0],instruction:x[1],seconds:split(warmup(),3)[i]}));exercises.filter(e=>selected.has(e.id)).forEach(e=>out.push({phase:"Main workout",name:e.name,instruction:cueFor(e),seconds:(durations[e.id]||1)*60,exercise:e}));cool.forEach((x,i)=>out.push({phase:"Cool-down",name:x[0],instruction:x[1],seconds:split(cooldown(),2)[i]}));return out}
function paint(){const s=steps[stepIndex];const holder=$("fitness-player-image").parentElement;let demo=holder.querySelector(".fitness-demo");if(s.exercise){if(demo)demo.remove();$("fitness-player-image").hidden=true;holder.insertAdjacentHTML("afterbegin",demoMarkup(s.exercise))}else{$("fitness-player-image").hidden=false;if(demo)demo.remove()}$("fitness-player-phase").textContent=transition?"Get ready":s.phase;$("fitness-player-step").textContent=transition?"UP NEXT":"STEP "+(stepIndex+1)+" OF "+steps.length;$("fitness-player-name").textContent=transition?"Get into position":s.name;$("fitness-player-instruction").textContent=transition?"Starting in a few seconds. Prepare for the next movement.":s.instruction;$("fitness-player-count").textContent=fmt(remaining);$("fitness-player-next").textContent=steps[stepIndex+1]?"Next: "+steps[stepIndex+1].name:"Final movement";$("fitness-player-progress").style.width=((completedSeconds+(transition?0:s.seconds-remaining))/totalSeconds*100)+"%"}
function beginTimer(seconds){remaining=seconds;deadline=Date.now()+seconds*1000;paint()}
function showStep(announce=true){if(stepIndex>=steps.length){finish();return}transition=false;const s=steps[stepIndex];beginTimer(s.seconds);if(announce)speak(s.phase+". "+s.name+". "+s.instruction)}
function tick(){if(paused)return;remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));paint();if(remaining>0)return;if(transition){transition=false;showStep(true);return}completedSeconds+=steps[stepIndex].seconds;stepIndex++;if(stepIndex>=steps.length){finish();return}transition=true;beginTimer(5);speak("Next exercise: "+steps[stepIndex].name+". Get into position. Starting in five seconds.")}
async function start(){if(!selected.size||mainTarget()<=0||total()!==mainTarget())return;if(!confirm("Start your "+target()+" minute workout?\n\nWarm-up: "+warmup()+" min\nMain workout: "+mainTarget()+" min\nCool-down: "+cooldown()+" min\n\nThe coach will speak the instructions."))return;steps=makeSteps();stepIndex=0;completedSeconds=0;totalSeconds=steps.reduce((n,s)=>n+s.seconds,0);paused=false;transition=false;$("fitness-player").hidden=false;root.querySelectorAll(":scope > *:not(#fitness-player)").forEach(el=>el.hidden=true);$("fitness-player-pause").textContent="Pause";try{if(navigator.wakeLock)wakeLock=await navigator.wakeLock.request("screen")}catch(e){}showStep();clearInterval(interval);interval=setInterval(tick,250)}
function finish(){clearInterval(interval);if(canSpeak())window.speechSynthesis.cancel();speak("Workout complete. Great work. Take a moment to recover.");$("fitness-player-phase").textContent="Completed";$("fitness-player-step").textContent="SESSION FINISHED";$("fitness-player-name").textContent="Workout complete!";$("fitness-player-instruction").textContent="You completed your planned session."; $("fitness-player-count").textContent="00:00";$("fitness-player-next").textContent="";$("fitness-player-progress").style.width="100%";$("fitness-player-pause").disabled=true;$("fitness-player-skip").disabled=true;if(wakeLock){wakeLock.release();wakeLock=null}}
function stop(){clearInterval(interval);if(canSpeak())window.speechSynthesis.cancel();if(wakeLock){wakeLock.release();wakeLock=null}$("fitness-player").hidden=true;root.querySelectorAll(":scope > *:not(#fitness-player)").forEach(el=>el.hidden=false);$("fitness-player-pause").disabled=false;$("fitness-player-skip").disabled=false}
level.addEventListener("change",()=>{category="All";renderCats();render()});search.addEventListener("input",render);duration.addEventListener("change",()=>{normaliseWarmup();distribute();renderPlan()});warmupDuration.addEventListener("change",()=>{distribute();renderPlan()});
$("fitness-recommend").addEventListener("click",()=>{const pool=exercises.filter(e=>e.level===level.value),chosen=[];["Push","Squat","Hip","Core","Cardio"].forEach(m=>{const e=pool.find(x=>x.movement===m&&!chosen.includes(x));if(e)chosen.push(e)});pool.forEach(e=>{if(chosen.length<Math.min(5,mainTarget())&&!chosen.includes(e))chosen.push(e)});selected=new Set(chosen.map(e=>e.id));distribute();render()});
$("fitness-clear").addEventListener("click",()=>{selected.clear();durations={};render()});$("fitness-start").addEventListener("click",start);$("fitness-exit").addEventListener("click",stop);
$("fitness-player-pause").addEventListener("click",()=>{paused=!paused;if(paused){remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));clearInterval(interval);if(canSpeak())window.speechSynthesis.pause();$("fitness-player-pause").textContent="Resume"}else{deadline=Date.now()+remaining*1000;if(canSpeak())window.speechSynthesis.resume();$("fitness-player-pause").textContent="Pause";interval=setInterval(tick,250)}});
$("fitness-player-skip").addEventListener("click",()=>{if(transition){showStep(true);return}completedSeconds+=steps[stepIndex].seconds-remaining;stepIndex++;if(stepIndex>=steps.length)finish();else{transition=true;beginTimer(5);speak("Next: "+steps[stepIndex].name+". Get ready.")}});
fetch("/fitness/exercises.json").then(r=>{if(!r.ok)throw Error("Catalogue request failed");return r.json()}).then(data=>{exercises=data.exercises;normaliseWarmup();renderCats();render()}).catch(()=>{grid.innerHTML='<p class="fitness-empty">Exercise catalogue unavailable.</p>'});
})();