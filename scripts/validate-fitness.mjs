import fs from "node:fs";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";

const catalogue=JSON.parse(fs.readFileSync("static/fitness/exercises.json","utf8"));
const html=fs.readFileSync("content/fitness/index.html","utf8");
const js=fs.readFileSync("static/fitness/selection.js","utf8");
const css=fs.readFileSync("static/fitness/selection.css","utf8");
const animationMap={
  BW001:"Animated Wall Push-Up Sequence.gif",
  BW002:"Incline Push-Up Motion Sequence.gif",
  BW003:"Knee Push-Up Motion Sequence.gif",
  BW004:"Scapular Push-Up Animation Sequence.gif",
  BW005:"Prone W-Raise Exercise Sequence.gif",
  BW006:"Prone Y Raise Animation.gif",
  BW007:"Wall Slide Exercise Sequence.gif",
  BW008:"Animated Arm Circle Sequence.gif",
  BW009:"Standing Chest Opener Animation.gif",
  BW010:"bodyweight-squat.gif",
  BW011:"Chair-Assisted Sit-to-Stand Animation.gif",
  BW013:"Eight-Panel Lunge Sequence Animation.gif",
  BW014:"static-split-squat.gif",
  BW015:"Glute Bridge Exercise Sequence.gif",
  BW017:"Calf Raise Exercise Animation.gif",
  BW018:"Seated Heel Raise Motion Sequence.gif",
  BW019:"Chair-Assisted Side Leg Lift Sequence.gif",
  BW020:"Standing Leg Extension Exercise Sequence.gif",
  BW022:"BW022_bird_dog_alternating_f1f3f6.gif",
  BW023:"Modified Plank Breathing Sequence.gif",
  BW024:"Animated Wall Plank Exercise Sequence.gif",
  BW026:"Bent-Knee Fallout Animation.gif",
  BW027:"BW027_heel_slides_one_each_leg.gif",
  BW028:"Animated Cat-Cow Flow Grid.gif",
  BW029:"Child’s Pose Movement Sequence.gif",
  BW030:"BW030_left_full_then_right_half.gif",
  BW031:"Animated Standing March Sequence.gif",
  BW032:"Animated Side-to-Side Step Touch Sequence.gif",
};

for (const file of ["static/fitness/images/fitness-coach.png","static/fitness/animations/bodyweight-squat.gif","static/fitness/animations/bodyweight-squat-poster.png"]) {
  assert.ok(fs.existsSync(file)&&fs.statSync(file).size>0,`missing fitness visual asset: ${file}`);
}
assert.ok(html.includes('src="/fitness/images/fitness-coach.png"'),"fitness coach portrait must be referenced on the fitness page");
assert.equal(Object.keys(animationMap).length,28,"expected 28 wired exercise animations");
for (const [id,file] of Object.entries(animationMap)) {
  const poster=id==="BW010"?"bodyweight-squat-poster.png":`${id}-poster.png`;
  assert.ok(fs.existsSync(`static/fitness/animations/${file}`),`${id}: missing animation ${file}`);
  assert.ok(fs.existsSync(`static/fitness/animations/${poster}`),`${id}: missing poster ${poster}`);
  assert.ok(js.includes(id)&&js.includes(`/fitness/animations/${file}`)&&js.includes(`/fitness/animations/${poster}`),`${id}: animation is not wired`);
}
assert.ok(js.includes('const coachImage="/fitness/images/fitness-coach.png"')&&js.includes("fitness-card-coach")&&js.includes("fitness-card-play")&&js.includes("data-play="),"exercise cards must show the coach portrait with an animation play control");
assert.ok(!js.includes("demo-figure")&&!css.includes("demo-figure")&&!css.includes("fitness-breathe"),"generic movement characters and idle card motion must not be rendered");
assert.ok(css.includes(".fitness-demo-media{background:#eef1f5}")&&css.includes(".fitness-card-visual.is-playing{background:#eef1f5}")&&css.includes(".fitness-card-animation{object-position:center;padding:6px 8px 10px;background:#eef1f5}"),"squat media boxes must match the animation background #eef1f5");
assert.ok(css.includes("height:190px;background:#eff2f6;overflow:hidden")&&css.includes("margin:1rem 0;background:#eff2f6;border-radius:16px"),"coach portrait boxes must match the portrait background #eff2f6");
assert.ok(fs.existsSync("static/fitness/gym/index.html"),"Gym Fitness page missing");
assert.ok(html.includes('title = "Home Fitness"')||html.includes("Home Fitness"),"fitness page must be renamed to Home Fitness");
assert.ok(js.includes("data-keep-href")||fs.readFileSync("static/fitness/stats/index.html","utf8").includes("data-keep-href"),"fitness subpages must protect their back link from i18n rewrite");
assert.ok(fs.existsSync("static/fitness/support.js")&&fs.existsSync("functions/api/fitness/vote.ts")&&fs.existsSync("migrations/0008_fitness_votes.sql"),"support vote widget/API/migration missing");
assert.ok(css.includes(".fitness-support-btn")&&css.includes(".fitness-support-popup"),"support vote styles missing");
assert.ok(html.includes("/fitness/support.js")||fs.readFileSync("layouts/fitness/single.html","utf8").includes("support.js"),"support widget must load on fitness pages");
assert.ok(css.includes(".fitness-demo-media")&&css.includes(".fitness-card-play"),"exercise media and play control styles missing from fitness stylesheet");

assert.equal(catalogue.exercises.length,103,"expected 103 catalogue entries");
for (const level of ["beginner","advanced","professional"]) {
  assert.ok(catalogue.exercises.some(e=>e.level===level),`missing level: ${level}`);
}
const ids=catalogue.exercises.map(e=>e.id);
assert.equal(new Set(ids).size,ids.length,"exercise IDs must be unique");
for (const e of catalogue.exercises) {
  for (const key of ["id","name","level","category","muscles","movement","description","description_nl"]) {
    assert.ok(typeof e[key]==="string"&&e[key].trim(),`${e.id}: missing ${key}`);
  }
  for (const key of ["setup","sequence","visual"]) {
    assert.ok(typeof e.motion?.[key]==="string"&&e.motion[key].trim(),`${e.id}: missing motion.${key}`);
  }
}
for (const id of ["fitness-banner-count","fitness-banner-remaining","fitness-player","fitness-player-image","fitness-player-count","fitness-player-name","fitness-player-instruction","fitness-player-progress","fitness-player-pause","fitness-player-skip","fitness-exit"]) {
  assert.ok(html.includes(`id="${id}"`),`missing player element ${id}`);
}
for (const feature of ["function makeSteps()","function demoMarkup(e)","function cueFor(e)","function tick()","function finish()","transition=true;beginTimer(5)","navigator.wakeLock","SpeechSynthesisUtterance"]) {
  assert.ok(js.includes(feature),`missing player feature: ${feature}`);
}
assert.ok(css.includes("@media(max-width:560px)"),"mobile layout media query missing");
assert.ok(js.includes('["Easy march"')&&js.includes('["Hip hinges"'),"guided warm-up movements missing");
assert.ok(js.includes('["Standing quadriceps stretch"')&&js.includes('["Calf stretch"'),"guided cool-down movements missing");
assert.ok(js.includes("split(warmup(),4)")&&js.includes("split(cooldown(),4)"),"warm-up and cool-down must allocate time across all four movements");
assert.ok(html.includes('id="fitness-warmup">4 min')&&html.includes('id="fitness-main-time">12 min')&&html.includes('id="fitness-cooldown">4 min'),"initial 20-minute breakdown must match the default 4/12/4 allocation");
assert.ok(css.includes("prefers-reduced-motion"),"reduced-motion support missing");
const syntax=spawnSync(process.execPath,["--check","static/fitness/selection.js"],{encoding:"utf8"});
assert.equal(syntax.status,0,syntax.stderr||"JavaScript syntax check failed");
console.log("Fitness validation passed: 103 exercises, unique IDs, required player elements, player features, mobile CSS and JavaScript syntax.");
