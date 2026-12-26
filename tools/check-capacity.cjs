'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const context = vm.createContext({});
context.window = context;
for (const file of ['capacity.js', 'routes.js', 'routes48.js', 'ch48.js', 'speed48.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, {filename: file});
}
const {CH48, RouteFit: fit} = context;
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'catalog-info.json'), 'utf8'));
assert.ok(CH48.loaded);
const skill = fit.skillFrom({...fit.skillDefaults, tank:10, hunt:10, strict37:true});
const ms = 8715 + skill.bonus;
assert.equal(ms, 10170);
assert.equal(fit.pressure(ms, skill).ms, 10845);
assert.equal(fit.tickText('Topaz', ms), '10.32');
assert.equal(fit.tickText('Ruby', ms), '7.37');
assert.equal(fit.tickText('Jade', ms), '8.85');
const list = Array.from(CH48.index.values()).filter(r => r.zone === 'MF');
const eligible = list.filter(r => fit.computeCycle(r, ms, 0, skill).ok);
assert.equal(eligible.length, catalog.passed.high);
assert.ok(eligible.some(r => r.padBounds[1][1] === 63));
for (const bits of [0, 1, 2, 3]) {
  const restored = CH48.unpack(64 + bits);
  assert.equal(CH48.flags(restored), 64 + bits);
  assert.ok(eligible.every(r => CH48.allowed(r, restored)));
}
assert.ok(!CH48.allowed({zone:'MF', padBounds:[[0,0],[63,64]]}, skill));
console.log('Verified MF heights, legacy flags, fractional ticks and', eligible.length, 'strict routes');
