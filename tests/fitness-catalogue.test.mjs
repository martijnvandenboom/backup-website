import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const catalogue = JSON.parse(await readFile(new URL("../static/fitness/exercises.json", import.meta.url), "utf8"));
const specification = await readFile(new URL("../docs/fitness/EXERCISE_TECHNIQUE_SPEC.md", import.meta.url), "utf8");
const translations = await readFile(new URL("../static/fitness/i18n.js", import.meta.url), "utf8");
const byId = new Map(catalogue.exercises.map(exercise => [exercise.id, exercise]));

test("every exercise has its own complete, bilingual visual definition", () => {
  assert.equal(catalogue.total, 104);
  assert.equal(byId.size, catalogue.total);
  for (const field of ["description", "description_nl"]) {
    const descriptions = catalogue.exercises.map(exercise => exercise[field]);
    assert.ok(descriptions.every(value => typeof value === "string" && value.trim().length > 40), field);
    assert.equal(new Set(descriptions).size, catalogue.total, `${field} must not reuse descriptions`);
  }
  const executions = new Set();
  for (const exercise of catalogue.exercises) {
    const { setup, sequence, visual } = exercise.motion;
    assert.ok([setup, sequence, visual].every(value => typeof value === "string" && value.trim()), exercise.id);
    assert.equal(exercise.description, `${setup} ${sequence} ${visual}`, exercise.id);
    executions.add(`${setup.toLowerCase()} ${sequence.toLowerCase()}`);
    assert.ok(specification.includes(`| ${exercise.id} | ${exercise.name} | ${setup} | ${sequence} | ${visual} |`), exercise.id);
  }
  assert.equal(executions.size, catalogue.total, "identical written executions need editorial review");
});

test("replaced exercises have new IDs and the catalogue retains every difficulty level", () => {
  for (const id of ["BW025", "BW044", "BW053"]) assert.ok(!byId.has(id), id);
  for (const [id, level] of [["BW107", "beginner"], ["BW105", "advanced"], ["BW106", "advanced"]]) {
    assert.equal(byId.get(id)?.level, level);
  }
  assert.deepEqual(new Set(catalogue.exercises.map(exercise => exercise.level)), new Set(["beginner", "advanced", "professional"]));
});

test("previously ambiguous pairs have concrete, different visual stages", () => {
  assert.match(byId.get("BW014").motion.sequence, /without changing foot/);
  assert.match(byId.get("BW106").motion.setup, /hands behind/);
  assert.match(byId.get("BW045").motion.sequence, /both|straight arms/i);
  assert.match(byId.get("BW105").motion.sequence, /left arm and right leg/i);
  assert.match(byId.get("BW038").motion.visual, /hands stay apart/i);
  assert.match(byId.get("BW039").motion.setup, /forming diamond/i);
  assert.match(byId.get("BW051").motion.sequence, /step one foot sideways/i);
  assert.match(byId.get("BW059").motion.sequence, /foot flat/i);
  assert.match(byId.get("BW102").motion.sequence, /lift its toes/i);
  assert.match(byId.get("BW065").motion.visual, /without an airborne/i);
  assert.match(byId.get("BW097").motion.visual, /both feet airborne/i);
  assert.match(byId.get("BW103").motion.visual, /wall-supported/i);
  assert.match(byId.get("BW104").motion.visual, /pike/i);
});

test("new and renamed exercises have Dutch names in the actual language module", () => {
  const document = {
    cookie: "vdb-language=nl",
    documentElement: {},
    querySelector: () => null,
    querySelectorAll: () => [],
    dispatchEvent: () => {},
    addEventListener: () => {},
  };
  const window = { addEventListener: () => {} };
  vm.runInNewContext(translations, {
    document,
    window,
    localStorage: { getItem: () => "nl" },
    CustomEvent: class {},
  });
  assert.equal(window.FitnessI18n.language, "nl");
  for (const id of ["BW105", "BW106", "BW107", "BW099", "BW104"]) {
    assert.notEqual(window.FitnessI18n.name(byId.get(id)), byId.get(id).name, id);
  }
});
