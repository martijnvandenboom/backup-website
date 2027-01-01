(()=>{
"use strict";
const root=document.getElementById("fitness-builder");if(!root)return;const I=window.FitnessI18n||{language:"en",t:s=>s,name:e=>e.name,category:s=>s,muscles:s=>s};const tr=s=>I.t(s);
const $=id=>document.getElementById(id);
let exercises=[],selected=new Set(),category="All",durations={},steps=[],stepIndex=0,remaining=0,deadline=0,paused=false,interval=null,wakeLock=null,transition=false,completedSeconds=0,totalSeconds=0,finished=false;
const level=$("fitness-level"),search=$("fitness-search"),grid=$("fitness-grid"),cats=$("fitness-categories"),duration=$("fitness-duration"),warmupDuration=$("fitness-warmup-duration");
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const exerciseMedia={BW001:{still:"/fitness/animations/BW001-poster.png",animated:"/fitness/animations/Animated Wall Push-Up Sequence.gif"},BW002:{still:"/fitness/animations/BW002-poster.png",animated:"/fitness/animations/Incline Push-Up Motion Sequence.gif"},BW003:{still:"/fitness/animations/BW003-poster.png",animated:"/fitness/animations/Knee Push-Up Motion Sequence.gif"},BW004:{still:"/fitness/animations/BW004-poster.png",animated:"/fitness/animations/Scapular Push-Up Animation Sequence.gif"},BW005:{still:"/fitness/animations/BW005-poster.png",animated:"/fitness/animations/Prone W-Raise Exercise Sequence.gif"},BW006:{still:"/fitness/animations/BW006-poster.png",animated:"/fitness/animations/Prone Y Raise Animation.gif"},BW007:{still:"/fitness/animations/BW007-poster.png",animated:"/fitness/animations/Wall Slide Exercise Sequence.gif"},BW008:{still:"/fitness/animations/BW008-poster.png",animated:"/fitness/animations/Animated Arm Circle Sequence.gif"},BW009:{still:"/fitness/animations/BW009-poster.png",animated:"/fitness/animations/Standing Chest Opener Animation.gif"},BW010:{still:"/fitness/animations/bodyweight-squat-poster.png",animated:"/fitness/animations/bodyweight-squat.gif"},BW011:{still:"/fitness/animations/BW011-poster.png",animated:"/fitness/animations/Chair-Assisted Sit-to-Stand Animation.gif"},BW013:{still:"/fitness/animations/BW013-poster.png",animated:"/fitness/animations/Eight-Panel Lunge Sequence Animation.gif"},BW014:{still:"/fitness/animations/BW014-poster.png",animated:"/fitness/animations/static-split-squat.gif"},BW015:{still:"/fitness/animations/BW015-poster.png",animated:"/fitness/animations/Glute Bridge Exercise Sequence.gif"},BW017:{still:"/fitness/animations/BW017-poster.png",animated:"/fitness/animations/Calf Raise Exercise Animation.gif"},BW018:{still:"/fitness/animations/BW018-poster.png",animated:"/fitness/animations/Seated Heel Raise Motion Sequence.gif"},BW019:{still:"/fitness/animations/BW019-poster.png",animated:"/fitness/animations/Chair-Assisted Side Leg Lift Sequence.gif"},BW020:{still:"/fitness/animations/BW020-poster.png",animated:"/fitness/animations/Standing Leg Extension Exercise Sequence.gif"},BW022:{still:"/fitness/animations/BW022-poster.png",animated:"/fitness/animations/BW022_bird_dog_alternating_f1f3f6.gif"},BW023:{still:"/fitness/animations/BW023-poster.png",animated:"/fitness/animations/Modified Plank Breathing Sequence.gif"},BW024:{still:"/fitness/animations/BW024-poster.png",animated:"/fitness/animations/Animated Wall Plank Exercise Sequence.gif"},BW026:{still:"/fitness/animations/BW026-poster.png",animated:"/fitness/animations/Bent-Knee Fallout Animation.gif"},BW027:{still:"/fitness/animations/BW027-poster.png",animated:"/fitness/animations/BW027_heel_slides_one_each_leg.gif"},BW028:{still:"/fitness/animations/BW028-poster.png",animated:"/fitness/animations/Animated Cat-Cow Flow Grid.gif"},BW029:{still:"/fitness/animations/BW029-poster.png",animated:"/fitness/animations/Child’s Pose Movement Sequence.gif"},BW030:{still:"/fitness/animations/BW030-poster.png",animated:"/fitness/animations/BW030_left_full_then_right_half.gif"},BW031:{still:"/fitness/animations/BW031-poster.png",animated:"/fitness/animations/Animated Standing March Sequence.gif"},BW032:{still:"/fitness/animations/BW032-poster.png",animated:"/fitness/animations/Animated Side-to-Side Step Touch Sequence.gif"}};
const coachImage="/fitness/images/fitness-coach.png";
const target=()=>Number(duration.value),warmup=()=>Number(warmupDuration.value),recommendedPart=()=>({10:2,15:3,20:4,30:5,45:7,60:10}[target()]||4),cooldown=()=>recommendedPart(),mainTarget=()=>target()-warmup()-cooldown();
const total=()=>[...selected].reduce((n,id)=>n+(durations[id]||0),0);
const canSpeak=()=>"speechSynthesis"in window&&"SpeechSynthesisUtterance"in window;
function speak(t){if(!canSpeak())return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang=I.language==="nl"?"nl-NL":"en-GB";u.rate=.94;window.speechSynthesis.speak(u)}
function fmt(n){return String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0")}
function normaliseWarmup(){const max=Math.max(2,target()-cooldown()-1);[...warmupDuration.options].forEach(o=>o.disabled=Number(o.value)>max);if(warmup()>max)warmupDuration.value=String([2,3,5,7,10,15].filter(n=>n<=max).pop()||2)}
function distribute(){const ids=[...selected];const mins=mainTarget();const per=3;const max=mins;if(ids.length>max){ids.sort((a,b)=>a.localeCompare(b));ids.slice(max).forEach(id=>{selected.delete(id);delete durations[id]})}const keep=[...selected];let used=0;for(const id of keep){if(durations[id]&&durations[id]>=1)used+=durations[id]}for(const id of keep){if(!(id in durations)||durations[id]<1){const remaining=mins-used;if(remaining<=0){selected.delete(id);delete durations[id];continue}durations[id]=Math.min(per,remaining);used+=durations[id]}else if(durations[id]>mins)durations[id]=mins}}
function renderPlan(){normaliseWarmup();const chosen=exercises.filter(e=>selected.has(e.id)),sum=total(),left=mainTarget()-sum;
$("fitness-warmup").textContent=warmup()+" min";$("fitness-main-time").textContent=sum+" / "+mainTarget()+" min";$("fitness-cooldown").textContent=cooldown()+" min";$("fitness-count").textContent=chosen.length+tr(" exercises selected");
$("fitness-banner-count").textContent=chosen.length+tr(" exercises selected");$("fitness-banner-remaining").textContent=(left>=0?Math.max(0,left)+tr(" min remaining for main exercises"):Math.abs(left)+tr(" min over target"));
$("fitness-selected-list").innerHTML=chosen.length?chosen.map(e=>'<div class="fitness-selected-row"><span>'+esc(I.name(e))+'</span><label>'+tr("Minutes")+' <select data-time="'+e.id+'">'+Array.from({length:Math.max(1,mainTarget())},(_,i)=>i+1).map(n=>'<option value="'+n+'" '+((durations[e.id]||1)===n?"selected":"")+'>'+n+'</option>').join("")+'</select></label><button type="button" data-remove="'+e.id+'">'+tr("Remove")+'</button></div>').join(""):tr("Choose exercises, then assign minutes to each one.");
$("fitness-total").textContent=sum+warmup()+cooldown();$("fitness-target").textContent=target();$("fitness-remaining").textContent=left>0?left+tr(" min remaining for main exercises"):left<0?Math.abs(left)+tr(" min over target"):tr("Main workout allocated");
$("fitness-time-fill").style.width=Math.min(100,(sum+warmup()+cooldown())/target()*100)+"%";$("fitness-time-fill").classList.toggle("is-over",left<0);
$("fitness-feedback").textContent=!chosen.length?tr("Choose exercises or use the recommended starter set."):left===0?tr("Your workout duration is fully allocated."):left>0?tr("Allocate ")+left+tr(" more minute(s) to the main workout."):tr("Reduce exercise time by ")+Math.abs(left)+tr(" minutes.");
$("fitness-start").disabled=!chosen.length||left!==0;
$("fitness-selected-list").querySelectorAll("[data-time]").forEach(s=>s.addEventListener("change",()=>{durations[s.dataset.time]=Number(s.value);renderPlan()}));
$("fitness-selected-list").querySelectorAll("[data-remove]").forEach(b=>b.addEventListener("click",()=>{selected.delete(b.dataset.remove);delete durations[b.dataset.remove];distribute();render()}));
}

function cueFor(e){const instruction=I.language==="nl"?e.description_nl:e.description;if(e.level!=="professional")return instruction;return instruction+(I.language==="nl"?" Deze vaardigheid vereist voldoende voorbereiding, vrije ruimte en zo nodig een begeleider. Stop bij pijn, duizeligheid of verlies van controle.":" This skill requires appropriate preparation, clear space and a spotter where needed. Stop for pain, dizziness or loss of control.")}
function cardVisual(e){
 const media=exerciseMedia[e.id];
 const coach='<img class="fitness-card-coach" src="'+coachImage+'" alt="" loading="lazy" decoding="async">';
 if(!media)return coach;
 return coach
  +'<img class="fitness-card-animation" data-src="'+media.animated+'" alt="" decoding="async" hidden>'
  +'<button class="fitness-card-play" type="button" data-play="'+esc(e.id)+'" aria-pressed="false" aria-label="'+esc(tr("Play animation for ")+I.name(e))+'">'
  +'<svg class="icon-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>'
  +'<svg class="icon-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>'
  +'</button>';
}
function demoMarkup(e){
 const media=exerciseMedia[e.id];if(!media)return "";
 return '<div class="fitness-demo fitness-demo-media" data-exercise="'+esc(e.id)+'" role="img" aria-label="'+tr("Movement illustration for ")+esc(I.name(e))+'"><img class="demo-media demo-media-still" src="'+media.still+'" alt="" loading="lazy" decoding="async"><img class="demo-media demo-media-animated" src="'+media.animated+'" alt="" loading="lazy" decoding="async"><span>'+esc(I.name(e))+'</span></div>';
}
function setCardPlaying(b,playing){
 const visual=b.closest(".fitness-card").querySelector(".fitness-card-visual"),anim=visual.querySelector(".fitness-card-animation"),e=exercises.find(x=>x.id===b.dataset.play);
 b.setAttribute("aria-pressed",String(playing));visual.classList.toggle("is-playing",playing);anim.hidden=!playing;
 if(playing)anim.src=anim.dataset.src;else anim.removeAttribute("src");
 b.setAttribute("aria-label",(playing?tr("Pause animation for "):tr("Play animation for "))+I.name(e));
}

function render(){const q=search.value.trim().toLowerCase(),list=exercises.filter(e=>e.level===level.value&&(category==="All"||e.category===category)&&[e.name,I.name(e),I.category(e.category),I.muscles(e.muscles),e.movement].join(" ").toLowerCase().includes(q));
$("fitness-level-note").textContent=tr(({beginner:"Foundation movements focused on control, confidence and technique.",advanced:"More demanding strength, stability and endurance variations.",professional:"High-skill movements. Build prerequisites before attempting these."})[level.value]);
$("fitness-visible-count").textContent=list.length+tr(" exercises");
grid.innerHTML=list.map(e=>`<article class="fitness-card"><div class="fitness-card-visual">${cardVisual(e)}</div><div class="fitness-card-body"><h3>${esc(I.name(e))}</h3><span class="fitness-card-meta">${esc(I.category(e.category))} · ${esc(I.muscles(e.muscles))}</span><p>${esc(cueFor(e))}</p><div class="fitness-card-footer"><span class="fitness-tag">${esc(I.category(e.movement))}</span><button class="fitness-add" type="button" data-select="${e.id}" aria-pressed="${selected.has(e.id)}">${selected.has(e.id)?tr("Selected ✓"):tr("Add to plan +")}</button></div></div></article>`).join("");
grid.querySelectorAll("[data-select]").forEach(b=>b.addEventListener("click",()=>{const id=b.dataset.select;if(selected.has(id)){selected.delete(id);delete durations[id]}else{if(selected.size>=mainTarget()){alert(tr("This session has ")+mainTarget()+tr(" main-workout minutes, so select no more than ")+mainTarget()+tr(" exercises."));return}selected.add(id)}distribute();render()}));
grid.querySelectorAll("[data-play]").forEach(b=>b.addEventListener("click",()=>{const playing=b.getAttribute("aria-pressed")==="true";if(!playing)grid.querySelectorAll('[data-play][aria-pressed="true"]').forEach(o=>setCardPlaying(o,false));setCardPlaying(b,!playing)}));
renderPlan()}
function renderCats(){const values=["All",...new Set(exercises.filter(e=>e.level===level.value).map(e=>e.category))].sort((a,b)=>a==="All"?-1:b==="All"?1:a.localeCompare(b));if(!values.includes(category))category="All";cats.innerHTML=values.map(c=>'<button type="button" data-category="'+esc(c)+'" aria-pressed="'+(category===c)+'">'+esc(I.category(c))+"</button>").join("");cats.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{category=b.dataset.category;renderCats();render()}))}
function makeSteps(){const warm=I.language==="nl"?[["Rustig marcheren","Marcher rustig op de plaats. Zwaai je armen losjes en verhoog geleidelijk het tempo."],["Schoudercirkels","Sta rechtop en draai beide schouders gecontroleerd rond. Wissel daarna van richting."],["Heupscharnieren","Buig je knieën licht, beweeg je heupen naar achteren met een lange rug en kom weer rechtop."],["Rustige zijstappen","Stap met licht gebogen knieën van links naar rechts. Zwaai ontspannen je armen."]]:[["Easy march","March gently on the spot. Let your arms swing and gradually increase your pace."],["Shoulder circles","Stand tall and make controlled circles with both shoulders, then reverse direction."],["Hip hinges","Soften your knees, send your hips back with a long spine, then stand tall again."],["Gentle side steps","Step side to side with soft knees. Add relaxed arm swings as you warm up."]],cool=I.language==="nl"?[["Langzaam marcheren","Marcher langzaam en laat je ademhaling en hartslag tot rust komen."],["Staande quadricepsrek","Sta bij een steun, breng één hiel rustig naar je bil, houd je knieën bij elkaar en wissel."],["Borst- en schouderrek","Sta rechtop en open je armen en borst voorzichtig zonder je schouders te forceren. Adem rustig."],["Kuitrek","Stap met één voet naar achteren, houd de hiel op de grond en buig de voorste knie licht. Wissel."]]:[["Slow march","March slowly and let your breathing and heart rate settle."],["Standing quadriceps stretch","Stand near support, bring one heel gently toward your seat, keep knees close and switch sides."],["Chest and shoulder stretch","Stand tall, gently open your arms and chest without forcing your shoulders. Breathe slowly."],["Calf stretch","Step one foot back, keep its heel down and bend the front knee gently. Switch sides."]];const split=(minutes,count)=>{const sec=minutes*60,base=Math.floor(sec/count);return Array.from({length:count},(_,i)=>base+(i<sec%count?1:0))};const out=[];warm.forEach((x,i)=>out.push({phase:"Warm-up",name:x[0],instruction:x[1],seconds:split(warmup(),4)[i],exercise:{id:"WU"+i,name:x[0],movement:"Mobility"}}));exercises.filter(e=>selected.has(e.id)).forEach(e=>out.push({phase:"Main workout",name:I.name(e),instruction:cueFor(e),seconds:(durations[e.id]||1)*60,exercise:e}));cool.forEach((x,i)=>out.push({phase:"Cool-down",name:x[0],instruction:x[1],seconds:split(cooldown(),4)[i],exercise:{id:"CD"+i,name:x[0],movement:"Mobility"}}));return out}
function paint(){const s=steps[stepIndex];const holder=$("fitness-player-image").parentElement;let demo=holder.querySelector(".fitness-demo");const hasMedia=Boolean(s.exercise&&exerciseMedia[s.exercise.id]);if(hasMedia){if(!demo||demo.dataset.exercise!==s.exercise.id){if(demo)demo.remove();$("fitness-player-image").hidden=true;holder.insertAdjacentHTML("afterbegin",demoMarkup(s.exercise));demo=holder.querySelector(".fitness-demo")}if(demo)demo.classList.toggle("is-playing",!paused&&!finished)}else{if(demo)demo.remove();$("fitness-player-image").hidden=false}const phaseSteps=steps.filter(x=>x.phase===s.phase);const phasePos=phaseSteps.findIndex(x=>x===s)+1;$("fitness-player-phase").textContent=transition?tr("Get ready"):(I.language==="nl"?({"Warm-up":tr("Warm-up"),"Main workout":tr("Main workout"),"Cool-down":tr("Cool-down")}[s.phase]||s.phase):s.phase);$("fitness-player-phase-count").textContent=phaseSteps.length>1?phasePos+" of "+phaseSteps.length:"";$("fitness-player-step").textContent=transition?tr("UP NEXT"):tr("STEP ")+(stepIndex+1)+tr(" OF ")+steps.length;$("fitness-player-name").textContent=transition?tr("Get into position"):s.name;$("fitness-player-instruction").textContent=transition?tr("Starting in a few seconds. Prepare for the next movement."):s.instruction;$("fitness-player-count").textContent=fmt(remaining);$("fitness-player-next").textContent=steps[stepIndex+1]?tr("Next: ")+steps[stepIndex+1].name:tr("Final movement");$("fitness-player-progress").style.width=((completedSeconds+(transition?0:s.seconds-remaining))/totalSeconds*100)+"%"}
function beginTimer(seconds){remaining=seconds;deadline=Date.now()+seconds*1000;paint()}
function showStep(announce=true){if(stepIndex>=steps.length){finish();return}transition=false;const s=steps[stepIndex];beginTimer(s.seconds);if(announce)speak((I.language==="nl"?({"Warm-up":"Warming-up","Main workout":"Hoofdtraining","Cool-down":"Cooling-down"}[s.phase]||s.phase):s.phase)+". "+s.name+". "+s.instruction)}
function tick(){if(paused)return;remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));paint();if(remaining>0)return;if(transition){transition=false;showStep(true);return}steps[stepIndex].completed=true;completedSeconds+=steps[stepIndex].seconds;stepIndex++;if(stepIndex>=steps.length){finish();return}transition=true;beginTimer(5);speak(tr("Next exercise: ")+steps[stepIndex].name+". "+tr("Get into position")+". "+tr("Starting in a few seconds. Prepare for the next movement."))}
async function start(){if(!selected.size||mainTarget()<=0||total()!==mainTarget())return;if(!confirm(tr("Start your ")+target()+tr(" minute workout?")+"\n\n"+tr("Warm-up: ")+warmup()+tr(" min")+"\n"+tr("Main workout: ")+mainTarget()+tr(" min")+"\n"+tr("Cool-down: ")+cooldown()+tr(" min")+"\n\n"+tr("The coach will speak the instructions.")))return;steps=makeSteps();stepIndex=0;completedSeconds=0;totalSeconds=steps.reduce((n,s)=>n+s.seconds,0);paused=false;transition=false;finished=false;$("fitness-player").hidden=false;root.querySelectorAll(":scope > *:not(#fitness-player)").forEach(el=>el.hidden=true);$("fitness-player-pause").textContent=tr("Pause");window.scrollTo(0,0);try{if(navigator.wakeLock)wakeLock=await navigator.wakeLock.request("screen")}catch(e){}showStep();clearInterval(interval);interval=setInterval(tick,250)}
async function finish(){
  finished=true;
  const demo=$("fitness-player-image").parentElement.querySelector(".fitness-demo");
  if(demo)demo.classList.remove("is-playing");
  clearInterval(interval);
  if(canSpeak())window.speechSynthesis.cancel();
  speak(tr("Workout complete. Great work. Take a moment to recover."));
  $("fitness-player-phase").textContent=tr("Completed");
  $("fitness-player-phase-count").textContent="";
  $("fitness-player-step").textContent=tr("SESSION FINISHED");
  $("fitness-player-name").textContent=tr("Workout complete!");
  $("fitness-player-instruction").textContent="Workout finished. Saving session details…";
  $("fitness-player-count").textContent="00:00";
  $("fitness-player-next").textContent="";
  $("fitness-player-progress").style.width="100%";
  $("fitness-player-pause").disabled=true;
  $("fitness-player-skip").disabled=true;
  if(wakeLock){wakeLock.release();wakeLock=null}

  const completed=steps.filter(s=>s.completed===true);
  const skipped=steps.filter(s=>s.skipped===true);
  const recorded=steps.filter(s=>s.completed===true||s.skipped===true);
  const exercises=recorded.map(s=>({
    exercise_id:s.exercise.id,
    exercise_name:s.exercise.name,
    duration_minutes:Math.round(s.seconds/60),
    phase:s.phase==="Warm-up"?"warmup":s.phase==="Main workout"?"main":"cooldown",
    step_index:steps.indexOf(s),
    status:s.skipped===true?"skipped":"completed"
  }));
  const minutesFor=phase=>Math.round(completed.filter(s=>s.phase===phase).reduce((n,s)=>n+s.seconds,0)/60);
  const payload={
    total_minutes:Math.round(completed.reduce((n,s)=>n+s.seconds,0)/60),
    warmup_minutes:minutesFor("Warm-up"),
    cooldown_minutes:minutesFor("Cool-down"),
    exercises
  };
  const diagnostics={
    timestamp:new Date().toISOString(),
    page:location.href,
    source:"static/fitness/selection.js",
    functionName:"finish",
    plannedSteps:steps.length,
    completedSteps:completed.length,
    skippedSteps:skipped.length,
    exerciseRows:exercises.length,
    statusByExercise:exercises.map(e=>({exercise_id:e.exercise_id,name:e.exercise_name,status:e.status,step_index:e.step_index}))
  };
  console.group("[fitness] Workout save diagnostics");
  console.info("Source location: static/fitness/selection.js — finish() (see stack below)");
  console.info("Session summary",diagnostics);
  console.debug("POST payload",payload);
  console.debug("Diagnostic call-site stack",new Error("Workout save call site").stack);
  try{
    if(!window.fitnessAuth)throw new Error("window.fitnessAuth is missing (static/fitness/access.js)");
    console.info("Requesting fresh Firebase ID token");
    const token=await window.fitnessAuth.getFreshToken();
    if(!token)throw new Error("Firebase returned no ID token. Check sign-in state and email verification in static/fitness/access.js.");
    console.info("Sending request",{
      method:"POST",
      endpoint:"/api/fitness/workouts",
      source:"static/fitness/selection.js",
      exerciseRows:payload.exercises.length
    });
    const response=await fetch("/api/fitness/workouts",{
      method:"POST",
      headers:{Authorization:"Bearer "+token,"Content-Type":"application/json","Accept":"application/json"},
      credentials:"same-origin",
      cache:"no-store",
      body:JSON.stringify(payload)
    });
    const responseText=await response.text();
    let responseBody;
    try{responseBody=responseText?JSON.parse(responseText):null}
    catch(parseError){responseBody={raw:responseText.slice(0,4000),parseError:parseError.message}}
    console.info("API response",{
      status:response.status,
      statusText:response.statusText,
      ok:response.ok,
      responseBody,
      endpoint:"/api/fitness/workouts"
    });
    if(!response.ok){
      const error=new Error("POST /api/fitness/workouts failed: HTTP "+response.status+" "+response.statusText);
      error.responseBody=responseBody;
      throw error;
    }
    console.info("Workout save confirmed",{
      workoutId:responseBody?.workoutId||responseBody?.id||null,
      completed:completed.length,
      skipped:skipped.length
    });
    $("fitness-player-instruction").textContent="Saved successfully: "+completed.length+" completed, "+skipped.length+" skipped.";
    window.dispatchEvent(new CustomEvent("fitness-workout-saved",{detail:{workoutId:responseBody?.workoutId||responseBody?.id||null,completed:completed.length,skipped:skipped.length}}));
  }catch(error){
    console.error("[fitness] WORKOUT SAVE FAILED",{
      message:error?.message||String(error),
      name:error?.name,
      stack:error?.stack,
      responseBody:error?.responseBody||null,
      source:"static/fitness/selection.js",
      functionName:"finish",
      timestamp:new Date().toISOString(),
      session:diagnostics
    });
    $("fitness-player-instruction").textContent="Workout finished, but saving failed: "+(error?.message||"Unknown error")+". Open the browser console for the exact file and line number.";
    $("fitness-player-instruction").setAttribute("role","alert");
  }finally{
    console.groupEnd();
    $("fitness-player-pause").hidden=true;
    $("fitness-player-skip").hidden=true;
    const finishButton=$("fitness-player-finish");
    finishButton.textContent=window.FitnessI18n?.language==="nl"?"Sluiten":"Finish";
    finishButton.hidden=false;
    finishButton.focus();
  }
}
function stop(){clearInterval(interval);paused=false;transition=false;finished=false;if(canSpeak())window.speechSynthesis.cancel();if(wakeLock){wakeLock.release();wakeLock=null}$("fitness-player").hidden=true;root.querySelectorAll(":scope > *:not(#fitness-player)").forEach(el=>el.hidden=false);$("fitness-player-pause").disabled=false;$("fitness-player-skip").disabled=false;$("fitness-player-pause").textContent=tr("Pause")}
document.addEventListener("fitness-language-change",()=>{const button=$("fitness-player-finish");if(button&&!button.hidden)button.textContent=window.FitnessI18n?.language==="nl"?"Sluiten":"Finish"});
$("fitness-player-finish").addEventListener("click",()=>{window.location.assign("/fitness/")});
level.addEventListener("change",()=>{category="All";renderCats();render()});search.addEventListener("input",render);duration.addEventListener("change",()=>{warmupDuration.value=String(recommendedPart());normaliseWarmup();distribute();renderPlan()});warmupDuration.addEventListener("change",()=>{distribute();renderPlan()});
$("fitness-recommend").addEventListener("click",()=>{const pool=exercises.filter(e=>e.level===level.value),chosen=[];["Push","Squat","Hip","Core","Cardio"].forEach(m=>{const e=pool.find(x=>x.movement===m&&!chosen.includes(x));if(e)chosen.push(e)});pool.forEach(e=>{if(chosen.length<Math.min(5,Math.max(1,Math.floor(mainTarget()/3)))&&!chosen.includes(e))chosen.push(e)});selected=new Set(chosen.map(e=>e.id));distribute();render()});
$("fitness-clear").addEventListener("click",()=>{selected.clear();durations={};render()});$("fitness-start").addEventListener("click",start);$("fitness-exit").addEventListener("click",stop);
$("fitness-player-pause").addEventListener("click",()=>{paused=!paused;if(paused){remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));const demo=$("fitness-player-image").parentElement.querySelector(".fitness-demo");if(demo)demo.classList.remove("is-playing");clearInterval(interval);if(canSpeak())window.speechSynthesis.pause();$("fitness-player-pause").textContent=tr("Resume")}else{deadline=Date.now()+remaining*1000;const demo=$("fitness-player-image").parentElement.querySelector(".fitness-demo");if(demo)demo.classList.add("is-playing");if(canSpeak())window.speechSynthesis.resume();$("fitness-player-pause").textContent=tr("Pause");interval=setInterval(tick,250)}});
$("fitness-player-skip").addEventListener("click",()=>{if(transition){showStep(true);return}steps[stepIndex].skipped=true;stepIndex++;if(stepIndex>=steps.length)finish();else{transition=true;beginTimer(5);speak(tr("Next: ")+steps[stepIndex].name+". "+tr("Get ready"))}});
document.addEventListener("fitness-language-change",()=>{renderCats();render();if(!$("fitness-player").hidden&&steps.length){if(finished){$("fitness-player-phase").textContent=tr("Completed");$("fitness-player-step").textContent=tr("SESSION FINISHED");$("fitness-player-name").textContent=tr("Workout complete!");$("fitness-player-instruction").textContent=tr("You completed your planned session.");$("fitness-player-pause").textContent=tr("Pause")}else{const rebuilt=makeSteps();steps=rebuilt.map((step,index)=>({...step,seconds:steps[index]?.seconds??step.seconds}));totalSeconds=steps.reduce((sum,step)=>sum+step.seconds,0);paint()}}});
fetch("/fitness/exercises.json").then(r=>{if(!r.ok)throw Error("Catalogue request failed");return r.json()}).then(data=>{exercises=data.exercises;normaliseWarmup();renderCats();render()}).catch(()=>{grid.innerHTML='<p class="fitness-empty">'+tr("Exercise catalogue unavailable.")+'</p>'});
})();
