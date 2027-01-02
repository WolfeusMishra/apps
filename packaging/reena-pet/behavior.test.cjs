const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Pet, WIDTH, HEIGHT } = require("./behavior.cjs");
const area = {x:-1200, y:10, width:1200, height:830};

test("stays above the taskbar and drinks once at a screen edge", () => {
  const pet = new Pet(area);
  pet.x = pet.right - 1;
  pet.tick(0.1);
  assert.equal(pet.mode, "water");
  assert.deepEqual(pet.position(), [-WIDTH, 840 - HEIGHT]);
  pet.tick(5);
  assert.equal(pet.mode, "walk");
  pet.tick(0.1);
  assert.equal(pet.facing, -1);
  assert.ok(pet.x < pet.right);
});

test("single clicks toggle following and food interrupts it", () => {
  const pet = new Pet(area);
  pet.click();
  pet.tick(0.1, { x: -300, y: 100 });
  assert.equal(pet.mode, "follow");
  assert.ok(pet.y < pet.bottom);
  pet.click();
  assert.equal(pet.mode, "walk");
  pet.click();
  pet.change("food");
  pet.tick(7);
  assert.equal(pet.mode, "walk");
});

test("sleeps and wakes after walking", () => {
  const pet = new Pet(area);
  pet.awake = 54.9;
  pet.tick(0.1);
  assert.equal(pet.mode, "sleep");
  pet.tick(18);
  assert.equal(pet.mode, "walk");
  assert.equal(pet.awake, 0);
});
