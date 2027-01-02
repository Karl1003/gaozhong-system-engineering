'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
global.window = global;
global.FullLab3DCore = require(path.join(__dirname, '..', '3d', 'fulllab-3d-core.js'));
global.FullLab3DVessels = require(path.join(__dirname, '..', '3d', 'fulllab-3d-vessels.js'));
function load(rel) { vm.runInThisContext(fs.readFileSync(path.join(__dirname, rel), 'utf8'), { filename: rel }); }
load('bench-models.js');
load('bench-readout.js');
load('bench-geom.js');
const dir = path.join(__dirname, 'models');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.js')).sort();
for (const f of files) load('models/' + f);
const M = global.LabBenchModels;
const samples = {
  beaker: [{ level: 0.5, liquidColor: [120, 180, 230], precip: 'blue', gas: true, bubbles: true, steam: true, glow: true, oil: true }],
  reagentBottle: [{ color: [120, 180, 230], glass: 'amber', tagColor: [200, 80, 60], level: 0.6 }, { wide: true, powder: true, powderColor: [238, 236, 226], stopper: 'glass', level: 0.4 }, { stopper: 'glass', empty: true }],
  glassRod: [{}, { tipColor: [58, 108, 54] }], alcoholLamp: [{ lit: true }], tripod: [{}], roundFlask: [{ level: 0.5, liquidColor: [220, 200, 150], chips: true, boiling: true, steam: true }],
  deliveryTube: [{ dip: 'in' }], weighPaper: [{ lift: 0.05, powder: true, powderColor: [240, 240, 238] }], sampleDish: [{ color: [230, 230, 230], liquid: true }],
  dropperBottle: [{ color: [180, 100, 40], glass: 'amber', level: 0.5 }, { glass: 'clear', empty: true }], washBottle: [{ alcohol: true }, { empty: true, flow: true }], balance: [{ leveled: true, display: '2.35' }], phMeter: [{ calibrated: true, display: '7.00' }],
  phElectrode: [{ in: true }], electrodeStrip: [{ metal: 'zn', coated: true, deposit: true, bubbles: true, lead: true }, { metal: 'c', kind: 'graphite', bubbles: true, bubbleIntensity: 1.1 }], galvanometer: [{ needle: 30 }],
  graduatedCylinder: [{ capacityMl: 100, volumeMl: 20, liquidColor: [206, 228, 238] }, { capacityMl: 10, volumeMl: 5, parallax: 'down' }],
  powerSupply: [{ on: true }], waterBath: [{ running: true, tubeColor: [150, 170, 240], noTubes: true, tubeCount: 0 }, { running: true, tubeCount: 1 }], slideKit: [{ liquid: true, sample: true, flattened: true, covered: true }],
  microscope: [{ slide: true, objective: 40, light: 1 }], petriDish: [{ colonies: 6, lid: true }], inoculationLoop: [{ sterilized: true, glowing: true, hasSample: true }],
  pcrMachine: [{ tubes: true, running: true }], pcrTube: [{ color: [180, 210, 240] }], electrophoresis: [{ loaded: 2, on: true, ran: true }],
  incubator: [{ running: true, plate: true }], autoclave: [{ doorClosed: true, set: true, running: true }], airTrack: [{ leveled: true, running: true, dt: 0.05, gliderPos: 0.5 }],
  resistorBox: [{ r: 10 }], switchBox: [{ closed: true }], meterBox: [{ kind: 'A', angle: 30 }], circuitBoard: [{ wires: [{ pts: [[-0.3, 0], [0.2, 0]] }], flow: true }],
  laser: [{ on: true, lambda: 632.8 }], opticsPlate: [{ type: 'double-slit' }], mirror: [{ kind: 'movable', pos: 0.6 }], screen: [{ fringes: 7, spacing: 0.016, intensity: 1, color: [255, 70, 56] }],
  calorimeter: [{ level: 0.06, temp: 45, liquidColor: [140, 190, 220], lid: true }], lightSource: [{ on: true, lambda: 500 }], phototube: [{ metal: 'zn', lit: true }],
  opticsRail: [{}], absorbPaper: [{ used: true }, { used: false }], testTube: [{ liquidColor: [150, 44, 22], level: 0.5, precip: [158, 86, 56], gas: true }, { level: 0.42, liquidColor: [242, 232, 170], turbid: true }],
  springStand: [{ load: 4, k: 24.5 }], hookWeight: [{ count: 3 }], volumetricFlask: [{ level: 0.42, liquidColor: [162, 208, 228], mixed: false, stopper: true }, { level: 1, liquidColor: [162, 208, 228], mixed: true }],
  titrationStand: [{}], burette: [{ reading: 19.5, bubble: false, dripAt: 1 }, { reading: 20.04, liquidColor: [172, 210, 216] }],
  erlenmeyerFlask: [{ level: 0.44, liquidColor: [242, 184, 198], drops: 2 }], testTubeRack: [{ holes: 4 }, { holes: 5 }],
  stopwatch: [{ seconds: 8, max: 20, running: true }, {}], mortar: [{ leaf: true, ethanol: true, caco3: true, sio2: true, grind: true }, { leaf: true }],
  carbonRod: [{ bubbles: true, bubbleIntensity: 1.4, coated: true, lead: [196, 62, 52] }], testPaper: [{ wet: true, blue: true }, {}],
  phPaper: [{ a: true, aAt: 1, b: true, bAt: 1 }],
  spatula: [{ powder: true, powderColor: [42, 44, 50] }],
  ironWire: [{}], copperPieces: [{}], zincGranules: [{}], sodiumPiece: [{}],
  flameLamp: [{ lit: true, flameKey: 'na', flameColor: [255, 206, 70] }],
  platinumWire: [{ sample: true, sampleColor: [240, 238, 228], wet: false }],
  cobaltGlass: [{ viewing: false }],
  uTube: [{ level: 0.72, pinkLeft: 1, bubblesLeft: true, bubblesRight: true }],
  copperWire: [{ oxidized: true, inFlame: true, inTube: false, vapor: false }, { oxidized: false, raiseY: 0.06 }],
  combustionDish: [{ liquid: true, lit: true }, { burned: true, liquid: false }],
  tubeClampStand: [{}],
  esterDeliveryTube: [{ rig: false }, { rig: true, dip: false, flow: true }, { rig: true, dip: true }],
  chromatographyStrip: [{ origin: true, developed: true }, { origin: false, developed: false }]
};
let total = 0, bad = 0;
for (const id of M.ids()) {
  try {
    const out = M.get(id).build(samples[id] ? samples[id][0] : {}, 1.2, true);
    if (!Array.isArray(out) || !out.length) throw new Error('empty items');
    for (const it of out) {
      if (!it.mesh || !Array.isArray(it.pos) || !Array.isArray(it.color)) throw new Error('bad item');
      if (Number.isNaN(it.pos[0]) || Number.isNaN(it.pos[1]) || Number.isNaN(it.pos[2])) throw new Error('NaN pos');
    }
    total += out.length;
  } catch (e) { bad++; console.error('BUILD FAIL', id, e.stack || e.message); }
}
console.log('MODELS ' + JSON.stringify({ models: M.count(), files: files.length, totalItems: total, bad }));

const detailFails = [];
const variants = [
  ['reagentBottle', { color: [120, 180, 230], glass: 'amber', level: 0.3 }],
  ['reagentBottle', { wide: true, powder: true, powderColor: [238, 236, 226], stopper: 'glass', level: 0.5 }],
  ['reagentBottle', { stopper: 'glass', empty: true }],
  ['dropperBottle', { color: [180, 100, 40], glass: 'amber', level: 0.5 }],
  ['dropperBottle', { glass: 'clear', empty: true }],
  ['washBottle', { alcohol: true, flow: true }],
  ['washBottle', { empty: true }],
  ['testTube', { level: 0.42, liquidColor: [242, 232, 170], turbid: true, turbidAt: 0.2, turbidDur: 1.8 }],
  ['testTube', { level: 0.36, liquidColor: [150, 198, 170], metal: 'fe', metalCoatedAt: 0.2, metalCoatedDur: 2.2 }],
  ['testTube', { level: 0.42, liquidColor: [66, 152, 140], metal: 'cu', metalDissolveAt: 0.2, metalDissolveDur: 2.6 }],
  ['testTube', { level: 0.42, liquidColor: [204, 226, 214], metal: 'zn', metalDissolveAt: 0.2, metalDissolveDur: 2.6, iodine: true, iodineAt: 0.2, iodineDur: 1.4 }],
  ['testTubeRack', { holes: 5 }],
  ['testTube', { level: 0.36, liquidColor: [232, 238, 242], silver: true, silverAt: 0.2, silverDur: 2.8 }],
  ['testTube', { level: 0.46, liquidColor: [232, 240, 242], precip: [190, 74, 42], precipKind: 'brick', precipAt: 0.2, precipDur: 2.3 }],
  ['sampleDish', { liquid: true, liquidColor: [22, 40, 114], iodine: true, iodineAt: 0.2, iodineDur: 1.6 }],
  ['waterBath', { running: true, temp: 80, tubeCount: 3, tubeSlots: [{ uid: 't1', color: [92, 164, 222], turbid: true, turbidColor: [92, 164, 222], precip: [190, 74, 42], precipAt: 0.2, precipDur: 2.3 }, { uid: 't3', color: [92, 164, 222], turbid: true, turbidColor: [92, 164, 222], precip: [190, 74, 42], precipAt: 0.2, precipDur: 2.3 }, { uid: 't4', color: [92, 164, 222], turbid: true, turbidColor: [92, 164, 222] }] }],
  ['waterBath', { running: true, temp: 65, tubeCount: 2, tubeSlots: [{ uid: 't2', color: [232, 238, 242], silver: true, silverAt: 0.2, silverDur: 2.8 }, { uid: 't5', color: [232, 238, 242], silver: true, silverAt: 0.2, silverDur: 2.8 }] }],
  ['testTube', { level: 0.38, liquidColor: [226, 238, 242], metal: 'na', metalDissolveAt: 0.2, metalDissolveDur: 2.8, gas: true, gasAt: 0.2, gasDur: 3.8, gasIntensity: 1.35, foam: false }],
  ['sodiumPiece', {}],
  ['flameLamp', { lit: true, flameKey: 'k', flameColor: [172, 82, 220], flameColorFrom: [255, 180, 64], flameColorAt: 10, flameColorDur: 0.7 }],
  ['flameLamp', { lit: false }],
  ['platinumWire', { inFlame: true, sample: true, sampleColor: [86, 154, 220] }],
  ['platinumWire', { wet: true }],
  ['cobaltGlass', { viewing: true }],
  ['cobaltGlass', { viewing: false }],
  ['uTube', { level: 0.72, pinkLeft: 1, bubblesLeft: true, bubblesRight: true }],
  ['uTube', { level: 0.72, pinkLeft: 0.6, bubblesLeft: true, bubblesRight: true }],
  ['carbonRod', { bubbles: true, raiseY: 0.06, bubbleRise: 0.052, bubbleIntensity: 1.5 }],
  ['testTube', { lift: 0.085, level: 0.42, liquidColor: [212, 226, 232], chips: true, boiling: true, boilAt: 0.2, boilDur: 1.4, ester: true, esterAt: 0.2, esterDur: 3.4 }],
  ['beaker', { level: 0.18, liquidColor: [236, 238, 230], mist: true, mistAt: 0.2, mistDur: 1.1, turbid: true, turbidAt: 0.2, turbidDur: 1.3 }],
  ['copperWire', { oxidized: true, inFlame: true }],
  ['copperWire', { oxidized: false, inTube: true, vapor: true, raiseY: 0.058 }],
  ['combustionDish', { liquid: true, lit: true }],
  ['combustionDish', { liquid: false, burned: true }],
  ['tubeClampStand', {}],
  ['esterDeliveryTube', { rig: false }],
  ['esterDeliveryTube', { rig: true, dip: false, flow: true }],
  ['esterDeliveryTube', { rig: true, dip: true }],
  ['graduatedCylinder', { capacityMl: 100, volumeMl: 20, liquidColor: [206, 228, 238] }],
  ['testTube', { level: 0.42, liquidColor: [236, 236, 220], extract: true, extractColor: [104, 38, 130] }]
];
for (const [id, data] of variants) {
  try {
    const out = M.get(id).build(data, 0.8, true);
    if (out.length < 8) detailFails.push(id + ' too few items ' + out.length);
    for (const item of out) {
      global.FullLab3DCore.prepare(item);
      if (!item._wv || item._wv.some(p => p.some(v => !Number.isFinite(v)))) detailFails.push(id + ' bad prepared vertex');
    }
  } catch (e) { detailFails.push(id + ' threw ' + e.message); }
}
console.log('MODEL_DETAIL ' + JSON.stringify({ variants: variants.length, fails: detailFails }));

const animFails = [];
const animSamples = [
  ['beaker', { level: 0.5, levelFrom: 0.1, levelAt: 10, levelDur: 0.9, liquidColor: [220, 120, 80], liquidFrom: [200, 220, 230], liquidAt: 10, liquidDur: 1.2, precip: [170, 80, 50], precipFrom: [230, 230, 220], precipAt: 10, precipDur: 1.9, gas: true, gasAt: 10, gasDur: 2.6, gasIntensity: 1.4, fume: true, fumeAt: 10, fumeDur: 4.4, oil: true, oilAt: 10, oilDur: 2.6, warm: true, warmAt: 10, warmDur: 2.4, swirlAt: 10, swirlDur: 1.5, turbid: true, turbidColor: [226, 200, 180], turbidAt: 10, turbidDur: 1.8, powder: true, powderAt: 10, powderDur: 1.2, powderColor: [238, 242, 242], powderColorFrom: [220, 220, 220], powderColorAt: 10, powderColorDur: 1 }],
  ['testTube', { level: 0.5, levelFrom: 0.2, levelAt: 10, levelDur: 0.8, liquidColor: [160, 60, 40], liquidFrom: [220, 230, 235], liquidAt: 10, liquidDur: 1.1, precip: [148, 72, 44], precipFrom: [232, 226, 206], precipAt: 10, precipDur: 1.4, gas: true, gasAt: 10, gasDur: 2.8, gasKind: 'cl2', gasIntensity: 1.3, turbid: true, turbidColor: [244, 234, 170], turbidAt: 10, turbidDur: 1.7, swirlAt: 10, swirlDur: 1.5 }],
  ['testTube', { level: 0.52, liquidColor: [20, 64, 166], liquidFrom: [128, 182, 224], liquidAt: 10, liquidDur: 1.9, precip: [70, 146, 212], precipFrom: [150, 200, 236], precipAt: 8, precipDur: 1.8, dissolveAt: 10, dissolveDur: 1.9, swirlAt: 10, swirlDur: 1.7 }],
  ['erlenmeyerFlask', { level: 0.44, levelFrom: 0.1, levelAt: 10, levelDur: 0.9, liquidColor: [242, 184, 198], liquidFrom: [230, 236, 238], liquidAt: 10, liquidDur: 1.4, plumeAt: 10, plumeDur: 1.7, plumeColor: [242, 150, 188], swirlAt: 10, swirlDur: 1.6 }],
  ['roundFlask', { lift: 0.18, liftFrom: 0, liftAt: 10, liftDur: 0.8, level: 0.42, levelFrom: 0.1, levelAt: 10, levelDur: 0.8, liquidColor: [220, 200, 150], liquidFrom: [230, 236, 238], liquidAt: 10, liquidDur: 1.4, boiling: true, boilAt: 10, boilDur: 1.4, steam: true, oil: true, oilAt: 10, oilDur: 3.2 }],
  ['roundFlask', { level: 0.3, liquidColor: [220, 200, 150], steam: false, steamFadeAt: 10, steamFadeDur: 2.2, turbid: true, turbidColor: [240, 230, 190], turbidAt: 10, turbidDur: 2 }],
  ['waterBath', { running: true, temp: 92, tubeColor: [242, 232, 176], tubeColorFrom: [180, 220, 240], tubeColorAt: 10, tubeColorDur: 1.7, turbid: true, turbidColor: [242, 232, 176], turbidAt: 10, turbidDur: 1.7 }],
  ['evaporatingDish', { lift: 0.18, liftFrom: 0, liftAt: 10, liftDur: 0.8, solution: true, solutionAt: 10, solutionDur: 1.1, liquidColor: [208, 234, 244], liquidFrom: [220, 228, 232], liquidAt: 10, liquidDur: 1.1, heating: true, heatAt: 10, heatDur: 1.4, steam: true }],
  ['evaporatingDish', { lift: 0.18, solution: false, liquidColor: [208, 234, 244], steam: false, steamFadeAt: 10, steamFadeDur: 2.6, solid: true, solidAt: 10, solidDur: 2.3 }],
  ['funnel', { wet: true, wetAt: 10, wetDur: 1.4, residue: true, residueAt: 10, residueDur: 1.6, resColor: [156, 132, 100], resColorFrom: [216, 219, 208], resColorAt: 10, resColorDur: 1.2, dripping: true, dripAt: 10, dripDur: 3.6 }],
  ['electrodeStrip', { metal: 'cu', anodeDissolve: true, dissolveAt: 10, dissolveDur: 2.4, bubbles: true, bubbleIntensity: 1.2 }],
  ['electrodeStrip', { metal: 'c', kind: 'graphite', in: true, bubbles: true, bubbleIntensity: 1.1 }],
  ['graduatedCylinder', { capacityMl: 100, volumeMl: 20, volumeFrom: 0, volumeAt: 10, volumeDur: 0.6 }],
  ['electrodeStrip', { metal: 'fe', kind: 'nail', coated: true, coatedAt: 10, coatedDur: 3.0, deposit: true, depositAt: 10, depositDur: 3.0 }],
  ['galvanometer', { needleFrom: 0, needle: 36, needleAt: 10, needleDur: 1.35 }],
  ['weighPaper', { lift: 0.143, liftFrom: 0, liftAt: 10, liftDur: 0.7, powder: true, powderAt: 10, powderDur: 1.4, powderColor: [236, 238, 238], powderColorFrom: [200, 220, 235], powderColorAt: 10, powderColorDur: 1 }],
  ['volumetricFlask', { level: 0.9, levelFrom: 0.42, levelAt: 10, levelDur: 1.1, liquidColor: [162, 208, 228], liquidFrom: [160, 200, 220], liquidAt: 10, liquidDur: 1.2, mixed: true, mixedAt: 10, mixedDur: 1.4, swirlAt: 10, swirlDur: 1.5 }],
  ['dropperBottle', { color: [180, 100, 40], glass: 'amber', level: 0.5, levelFrom: 0.4, levelAt: 10, levelDur: 0.8, dripAt: 10, dripDur: 0.9 }],
  ['sampleDish', { color: [236, 238, 240], taken: true, takenAt: 10, takenDur: 0.9, liquid: true, liquidAt: 10, liquidDur: 1, liquidColor: [220, 230, 235], liquidColorFrom: [236, 238, 240], liquidColorAt: 10, liquidColorDur: 1 }],
  ['washBottle', { flow: true, flowAt: 10, flowDur: 1.5 }],
  ['alcoholLamp', { lit: true }],
  ['glassRod', { stirAt: 10, stirDur: 1.6, tipColor: [224, 238, 244] }],
  ['burette', { reading: 19, dripAt: 10, dripMode: 'slow', dripCount: 5, dripDur: 1.1 }],
  ['burette', { reading: 20.04, dripAt: 10, dripMode: 'half', dripCount: 1, dripDur: 1.3 }],
  ['powerSupply', { on: true, voltage: 2.5, current: 0.18, onAt: 10, onDur: 1.15 }],
  ['carbonRod', { bubbles: true, bubbleIntensity: 1.5, coated: true, coatedAt: 10, coatedDur: 2.6 }],
  ['testPaper', { wet: true, wetAt: 10, wetDur: 0.6, blue: true, blueAt: 10, blueDur: 1.6 }],
  ['phPaper', { a: true, aAt: 10, aDur: 1.3, b: true, bAt: 10, bDur: 1.3 }],
  ['beaker', { lift: 0.18, level: 0.42, liquidColor: [150, 64, 32], liquidFrom: [210, 234, 240], liquidAt: 10, liquidDur: 2.2, colloid: true, colloidAt: 10, colloidDur: 2.0, bubbles: true, steam: true, swirlAt: 10, swirlDur: 1.6 }],
  ['beaker', { lift: 0.18, level: 0.42, liquidColor: [206, 230, 236], oil: true, oilAt: 8, oilFadeAt: 10, oilFadeDur: 2.2 }],
  ['testTube', { level: 0.38, liquidColor: [206, 230, 236], oil: true, oilAt: 8, oilFadeAt: 10, oilFadeDur: 2.2 }],
  ['waterBath', { running: true, temp: 80, tubeCount: 1, tubeColor: [206, 230, 236], oil: true, oilAt: 8, oilFadeAt: 10, oilFadeDur: 2.2 }],
  ['testTube', { level: 0.36, levelFrom: 0, levelAt: 10, levelDur: 0.7, liquidColor: [222, 232, 232], liquidFrom: [208, 230, 238], liquidAt: 10, liquidDur: 1.0, powder: true, powderAt: 10, powderDur: 1.15, powderColor: [42, 44, 50], foam: true, foamAt: 10, foamDur: 0.95, gas: true, gasIntensity: 2.35, gasKind: 'o2', swirlAt: 10, swirlDur: 1.35 }],
  ['spatula', { powder: true, powderAt: 10, powderDur: 0.7, powderColor: [42, 44, 50] }],
  ['testTube', { level: 0.36, liquidColor: [150, 198, 170], liquidFrom: [74, 152, 214], liquidAt: 10, liquidDur: 2.6, metal: 'fe', metalCoatedAt: 10, metalCoatedDur: 2.2, swirlAt: 10, swirlDur: 1.6 }],
  ['testTube', { level: 0.42, liquidColor: [66, 152, 140], liquidFrom: [232, 198, 86], liquidAt: 10, liquidDur: 2.8, metal: 'cu', metalDissolveAt: 10, metalDissolveDur: 2.6, swirlAt: 10, swirlDur: 1.8 }],
  ['testTube', { level: 0.42, liquidColor: [204, 226, 214], liquidFrom: [168, 206, 174], liquidAt: 10, liquidDur: 2.8, metal: 'zn', metalDissolveAt: 10, metalDissolveDur: 2.6, swirlAt: 10, swirlDur: 1.7 }],
  ['testTube', { level: 0.39, liquidColor: [42, 58, 160], liquidFrom: [188, 146, 62], liquidAt: 10, liquidDur: 1.8, iodine: true, iodineAt: 10, iodineDur: 1.4, swirlAt: 10, swirlDur: 1.6 }],
  ['testTube', { level: 0.36, liquidColor: [232, 238, 242], silver: true, silverAt: 10, silverDur: 2.8, swirlAt: 10, swirlDur: 1.6 }],
  ['testTube', { level: 0.46, liquidColor: [232, 240, 242], liquidFrom: [92, 164, 222], liquidAt: 10, liquidDur: 2.0, precip: [190, 74, 42], precipFrom: [92, 164, 222], precipKind: 'brick', precipAt: 10, precipDur: 2.3, swirlAt: 10, swirlDur: 1.8 }],
  ['sampleDish', { liquid: true, liquidColor: [22, 40, 114], liquidColorFrom: [214, 232, 238], liquidColorAt: 10, liquidColorDur: 1.8, iodine: true, iodineAt: 10, iodineDur: 1.6 }],
  ['waterBath', { running: true, temp: 80, tubeCount: 3, tubeSlots: [{ uid: 't1', color: [92, 164, 222], turbid: true, turbidColor: [92, 164, 222], precip: [190, 74, 42], precipAt: 10, precipDur: 2.3 }, { uid: 't3', color: [92, 164, 222], turbid: true, turbidColor: [92, 164, 222], precip: [190, 74, 42], precipAt: 10, precipDur: 2.3 }, { uid: 't4', color: [92, 164, 222], turbid: true, turbidColor: [92, 164, 222] }] }],
  ['waterBath', { running: true, temp: 65, tubeCount: 2, tubeSlots: [{ uid: 't2', color: [232, 238, 242], silver: true, silverAt: 10, silverDur: 2.8 }, { uid: 't5', color: [232, 238, 242], silver: true, silverAt: 10, silverDur: 2.8 }] }],
  ['testTube', { level: 0.38, liquidColor: [226, 238, 242], metal: 'na', metalDissolveAt: 10, metalDissolveDur: 2.8, gas: true, gasAt: 10, gasDur: 3.8, gasIntensity: 1.35, foam: false, swirlAt: 10, swirlDur: 1.8 }],
  ['flameLamp', { lit: true, flameKey: 'na', flameColor: [255, 206, 70], flameColorFrom: [255, 180, 64], flameColorAt: 10, flameColorDur: 0.7 }],
  ['flameLamp', { lit: true, flameKey: 'k', flameColor: [172, 82, 220], flameColorFrom: [255, 196, 88], flameColorAt: 10, flameColorDur: 0.7 }],
  ['platinumWire', { inFlame: true, sample: true, sampleColor: [240, 238, 228], sampleAt: 10, sampleDur: 0.6, wet: false }],
  ['cobaltGlass', { viewing: true }],
  ['cobaltGlass', { viewing: false }],
  ['uTube', { level: 0.72, levelFrom: 0, levelAt: 10, levelDur: 0.95, pinkLeft: 1, pinkLeftFrom: 0, pinkLeftAt: 10, pinkLeftDur: 1.8, bubblesLeft: true, bubblesLeftIntensity: 1.55, bubblesRight: true, bubblesRightIntensity: 0.85 }],
  ['uTube', { level: 0.72, pinkLeft: 0.6, pinkLeftFrom: 1, pinkLeftAt: 10, pinkLeftDur: 2.2, bubblesLeft: true, bubblesLeftIntensity: 0.58, bubblesRight: true, bubblesRightIntensity: 0.3 }],
  ['carbonRod', { bubbles: true, raiseY: 0.06, bubbleRise: 0.052, bubbleIntensity: 1.5 }],
  ['testTube', { level: 0.42, liquidColor: [212, 226, 232], lift: 0.085, chips: true, boiling: true, boilAt: 10, boilDur: 1.4, ester: true, esterAt: 10, esterDur: 3.4 }],
  ['beaker', { level: 0, liquidColor: [236, 238, 230], mist: true, mistAt: 10, mistDur: 1.1, turbid: true, turbidAt: 10, turbidDur: 1.3 }],
  ['copperWire', { oxidized: true, oxidizedFrom: false, oxidizedAt: 10, oxidizedDur: 0.8, inFlame: true }],
  ['copperWire', { oxidized: false, oxidizedFrom: true, oxidizedAt: 10, oxidizedDur: 0.8, inTube: true, vapor: true, raiseY: 0.058 }],
  ['combustionDish', { liquid: true, lit: true, burned: false }],
  ['esterDeliveryTube', { rig: true, dip: false, flow: true }],
  ['esterDeliveryTube', { rig: true, dip: true, flow: false }],
  ['dropperBottle', { color: [214, 232, 238], glass: 'clear', level: 0.68, dripAt: 10, dripCount: 24, dripDur: 2.4 }],
  ['testTube', { level: 0.58, liquidColor: [214, 232, 238], precip: [245, 199, 26], precipFrom: [240, 227, 153], precipColorAt: 10, precipColorDur: 2.4, precipAt: 8, precipDur: 1.8, turbid: true, turbidFrom: [240, 227, 153], turbidColor: [245, 199, 26], turbidColorAt: 10, turbidColorDur: 2.4, turbidAt: 8, turbidDur: 1.0 }],
  ['testTube', { level: 0.66, liquidColor: [214, 232, 238], precip: [13, 13, 10], precipFrom: [245, 199, 26], precipColorAt: 10, precipColorDur: 2.0, precipAt: 8, precipDur: 1.8, turbid: true, turbidColor: [13, 13, 10], turbidFrom: [245, 199, 26], turbidColorAt: 10, turbidColorDur: 2.0, turbidAt: 8, turbidDur: 1.0 }],
  ['waterBath', { running: true, temp: 80, actualTemp: 80, noTubes: false, tubeCount: 1, tubeColor: [224, 96, 132], oil: true, oilAt: 10, oilDur: 0.6, oilFadeAt: 11.2, oilFadeDur: 6.0, bubbles: true }],
  ['testTube', { level: 0.42, liquidColor: [236, 236, 220], liquidFrom: [232, 160, 58], liquidAt: 10, liquidDur: 1.6, extract: true, extractColor: [194, 68, 32], extractAt: 10, extractDur: 1.8, swirlAt: 10, swirlDur: 1.6 }]
];
for (const [id, data] of animSamples) {
  for (const t of [10, 10.35, 11.2, 12.6, 16, 30]) {
    try {
      const out = M.get(id).build(data, t, true);
      if (!Array.isArray(out) || !out.length) throw new Error('empty items');
      for (const it of out) {
        if (!it.mesh || !Array.isArray(it.pos) || !Array.isArray(it.color)) throw new Error('bad item');
        if (it.pos.some(v => !Number.isFinite(v)) || it.color.some(v => !Number.isFinite(v))) throw new Error('non-finite');
        if (Number.isFinite(it.alpha) && (it.alpha < 0 || it.alpha > 1.01)) throw new Error('alpha out of range ' + it.alpha);
      }
    } catch (e) { animFails.push(id + '@' + t + ': ' + e.message); }
  }
}
(function () {
  try {
    const dd = { level: 0.52, liquidColor: [20, 64, 166], precip: [70, 146, 212], precipAt: 8, precipDur: 1.8, dissolveAt: 10, dissolveDur: 1.9 };
    const cnt = t => M.get('testTube').build(dd, t, true).filter(it => Array.isArray(it.color) && it.color.join() === '70,146,212').length;
    const c0 = cnt(10), c1 = cnt(11.2), c2 = cnt(13);
    if (!(c0 > 0 && c1 > 0 && c2 === 0)) animFails.push('testTube dissolve progress wrong ' + [c0, c1, c2].join('/'));
  } catch (e) { animFails.push('testTube dissolve threw ' + e.message); }
})();
(function () {
  try {
    const tb = M.get('testTube');
    const de = { level: 0.42, liquidColor: [236, 236, 220], extract: true, extractColor: [104, 38, 130], extractAt: 10, extractDur: 1.8 };
    const ex = t => tb.build(de, t, true).filter(x => x.color && x.color.join() === '104,38,130');
    const e0 = ex(10), e1 = ex(11.2), e2 = ex(14);
    if (!(e0.length === 0 && e1.length > 0 && e2.length === 2 && e2.every(x => x.pos[1] < 0.05))) animFails.push('testTube extract layer progress wrong ' + [e0.length, e1.length, e2.length].join('/'));
    const dn = { level: 0.42, liquidColor: [216, 232, 236] };
    if (tb.build(dn, 14, true).some(x => x.decal >= 3.06 && x.decal <= 3.08)) animFails.push('testTube extract layer leaked without extract flag');
  } catch (e) { animFails.push('testTube extract threw ' + e.message); }
})();
(function () {
  try {
    const tb = M.get('testTube');
    const d2 = { level: 0.36, liquidColor: [226, 220, 172], gas: true, gasIntensity: 1.35, gasKind: 'o2' };
    const d3 = { level: 0.36, liquidColor: [222, 232, 232], powder: true, powderColor: [42, 44, 50], powderAt: 10, powderDur: 1.15, foam: true, foamAt: 10, foamDur: 0.95, gas: true, gasIntensity: 2.35, gasKind: 'o2' };
    const bcnt = o => o.filter(x => x.color && x.color.join() === '249,252,255').length;
    const b2 = bcnt(tb.build(d2, 12, true)), b3 = bcnt(tb.build(d3, 12, true));
    if (!(b3 > b2 && b2 >= 4)) animFails.push('catalyst gas intensity order wrong ' + [b2, b3].join('/'));
    if (!tb.build(d3, 12, true).some(x => x.color && x.color.join() === '250,251,249')) animFails.push('catalyst foam cap missing');
    const pc = o => o.filter(x => x.color && x.color.join() === '42,44,50').length;
    const pm = pc(tb.build(d3, 10.4, true)), ps = pc(tb.build(d3, 12, true));
    if (!(pm > 0 && ps > 0 && ps !== pm)) animFails.push('catalyst powder fall/settle wrong ' + [pm, ps].join('/'));
  } catch (e) { animFails.push('catalyst anim threw ' + e.message); }
})();
(function () {
  try {
    const tb = M.get('testTube');
    const df = { level: 0.36, liquidColor: [150, 198, 170], metal: 'fe', metalCoatedAt: 10, metalCoatedDur: 2.2 };
    const gcnt = t => tb.build(df, t, true).filter(x => x.color && x.color.join() === '204,110,62').length;
    if (!(gcnt(10) === 0 && gcnt(13) === 6)) animFails.push('iron coated copper grains wrong ' + gcnt(10) + '/' + gcnt(13));
    const dc = { level: 0.42, liquidColor: [66, 152, 140], metal: 'cu', metalDissolveAt: 10, metalDissolveDur: 2.6 };
    const plate = t => tb.build(dc, t, true).filter(x => x.color && x.color.join() === '188,100,58')[0];
    const p0 = plate(10), p1 = plate(12.6), p2 = plate(30);
    if (!(p0 && p1 && p2 && p0.scale === 1 && p1.scale < 0.7 && p2.scale < 0.2 && p2.alpha < 0.4)) animFails.push('copper dissolve shrink wrong ' + [p0 && p0.scale, p1 && p1.scale, p2 && p2.scale].join('/'));
    const dz = { level: 0.42, liquidColor: [204, 226, 214], metal: 'zn', metalDissolveAt: 10, metalDissolveDur: 2.6 };
    const z0 = tb.build(dz, 10, true).filter(x => x.color && x.color.join() === '74,78,84').length;
    const z1 = tb.build(dz, 13, true).filter(x => x.color && x.color.join() === '74,78,84').length;
    const znp = t => tb.build(dz, t, true).filter(x => x.decal === 3.12);
    const zn0 = znp(10), zn2 = znp(30);
    if (!(zn0.length === 5 && zn0[0].alpha === 0.95 && zn2.length === 5 && zn2.every(x => x.alpha <= 0.53) && zn2[0].scale < 0.5)) animFails.push('zinc dissolve/deposit wrong ' + z0 + '/' + z1 + ' ' + zn0.length + '/' + zn2.length);
    const di = { level: 0.39, liquidColor: [42, 58, 160], iodine: true, iodineAt: 10, iodineDur: 1.4 };
    const i0 = tb.build(di, 10, true).filter(x => x.color && x.color.join() === '28,42,128').length;
    const i1 = tb.build(di, 12, true).filter(x => x.color && x.color.join() === '28,42,128').length;
    if (!(i0 === 0 && i1 === 8)) animFails.push('iodine starch dots wrong ' + i0 + '/' + i1);
  } catch (e) { animFails.push('iron conversion anim threw ' + e.message); }
})();
(function () {
  try {
    const tb = M.get('testTube'), ds = M.get('sampleDish'), wb = M.get('waterBath');
    const ag = { level: 0.36, liquidColor: [232, 238, 242], silver: true, silverAt: 10, silverDur: 2.8 };
    const silverSpark = t => tb.build(ag, t, true).filter(x => Array.isArray(x.color) && (x.color.join() === '248,251,253' || x.color.join() === '246,250,252')).length;
    const s0 = tb.build(ag, 10, true).length, sm = silverSpark(12.8), s1 = silverSpark(30), send = tb.build(ag, 30, true).length;
    if (!(sm === 8 && s1 === 8 && send >= s0 + 11 && send === tb.build(ag, 12.8, true).length)) animFails.push('silver mirror progress wrong ' + [s0, sm, s1, send].join('/'));
    const br = { level: 0.46, liquidColor: [232, 240, 242], precip: [190, 74, 42], precipKind: 'brick', precipAt: 10, precipDur: 2.3 };
    const bcount = t => tb.build(br, t, true).filter(x => Array.isArray(x.color) && ['204,88,48', '182,66,36', '214,104,58'].indexOf(x.color.join()) >= 0).length;
    if (!(bcount(10) === 0 && bcount(30) === 11)) animFails.push('brick red cu2o grains wrong ' + bcount(10) + '/' + bcount(30));
    const di = { liquid: true, liquidColor: [22, 40, 114], iodine: true, iodineAt: 10, iodineDur: 1.6 };
    const dcount = t => ds.build(di, t, true).filter(x => Array.isArray(x.color) && (x.color.join() === '18,34,106' || x.color.join() === '26,46,126')).length;
    if (!(dcount(10) === 0 && dcount(30) === 7)) animFails.push('sample dish iodine dots wrong ' + dcount(10) + '/' + dcount(30));
    const wb3 = { running: true, temp: 80, tubeCount: 3, tubeSlots: [{ uid: 't1', color: [92, 164, 222], turbid: true, turbidColor: [92, 164, 222], precip: [190, 74, 42], precipAt: 10, precipDur: 2.3 }, { uid: 't3', color: [92, 164, 222], turbid: true, turbidColor: [92, 164, 222], precip: [190, 74, 42], precipAt: 10, precipDur: 2.3 }, { uid: 't4', color: [92, 164, 222], turbid: true, turbidColor: [92, 164, 222] }] };
    const w3 = t => wb.build(wb3, t, true), redAt = (o) => o.filter(x => Array.isArray(x.color) && x.color.join() === '190,74,42').length;
    const w0 = w3(10), w1 = w3(30);
    if (!(redAt(w0) === 0 && redAt(w1) >= 2)) animFails.push('water bath 3-slot brick sediment wrong ' + redAt(w0) + '/' + redAt(w1));
    const blueLiquid = w1.filter(x => Array.isArray(x.color) && x.color.join() === '92,164,222').length;
    if (blueLiquid < 1) animFails.push('water bath 3-slot blue control missing');
    if (!w1.some(x => x.pos && Math.abs(x.pos[0] + 0.02) < 0.0001)) animFails.push('water bath 3-slot center position missing');
    const wb2 = { running: true, temp: 65, tubeCount: 2, tubeSlots: [{ uid: 't2', color: [232, 238, 242], silver: true, silverAt: 10, silverDur: 2.8 }, { uid: 't5', color: [232, 238, 242], silver: true, silverAt: 10, silverDur: 2.8 }] };
    const wsil = t => wb.build(wb2, t, true).filter(x => Array.isArray(x.color) && x.color.join() === '232,238,242' && x.pos[0] !== 0).length;
    if (!(wsil(10) < wsil(30) && wsil(30) >= 4)) animFails.push('water bath silver mirror slots wrong ' + wsil(10) + '/' + wsil(30));
  } catch (e) { animFails.push('sugar anim threw ' + e.message); }
})();
(function () {
  try {
    const ut = M.get('uTube'), col = x => Array.isArray(x.color) ? x.color.join() : '';
    const du = { level: 0.72, levelFrom: 0, levelAt: 10, levelDur: 0.95, pinkLeft: 1, pinkLeftFrom: 0, pinkLeftAt: 10, pinkLeftDur: 1.8, bubblesLeft: true, bubblesLeftIntensity: 1.5, bubblesRight: true, bubblesRightIntensity: 0.8 };
    const u0 = ut.build(du, 10, true), uMid = ut.build(du, 11.2, true), uEnd = ut.build(du, 30, true);
    const clear = ut.build({ level: 0.72, pinkLeft: 0 }, 10, true).some(x => col(x) === '204,228,237');
    const fillGrew = ut.build({ level: 0.72 }, 10, true).length > ut.build({ level: 0, levelFrom: 0, levelAt: 10, levelDur: 0.95 }, 10, true).length;
    const b0 = u0.filter(x => x.decal === 3.26).length, bm = uMid.filter(x => x.decal === 3.26).length;
    const mid = uMid.some(x => x.alpha === 0.84 && col(x) && col(x) !== '204,228,237' && col(x) !== '222,78,132');
    const final = uEnd.some(x => col(x) === '222,78,132');
    if (!(clear && fillGrew && b0 === 0 && bm >= 8 && mid && final)) animFails.push('uTube fill/pink/bubbles wrong ' + [clear, fillGrew, b0, bm, mid, final].join('/'));
    const utMinY = Math.min.apply(null, ut.build({ level: 0.72, pinkLeft: 1 }, 30, true).map(it => FullLab3DCore.itemBounds(it).min[1]));
    if (utMinY < -0.001) animFails.push('uTube bottom bend not horizontal minY=' + utMinY.toFixed(3));
    const dd = { level: 0.72, pinkLeft: 0.6, pinkLeftFrom: 1, pinkLeftAt: 10, pinkLeftDur: 2.2, bubblesLeft: true, bubblesLeftIntensity: 0.58, bubblesRight: true, bubblesRightIntensity: 0.3 };
    const d0 = ut.build(dd, 10, true).some(x => col(x) === '222,78,132');
    const dm = ut.build(dd, 11.1, true).some(x => col(x) === '218,108,153');
    const de = ut.build(dd, 14, true).some(x => col(x) === '215,138,174');
    if (!(d0 && dm && de)) animFails.push('uTube discharge fade wrong ' + [d0, dm, de].join('/'));
    const cr = M.get('carbonRod');
    const c0 = cr.build({ bubbles: true }, 12, true)[0].pos[1], c1 = cr.build({ bubbles: true, raiseY: 0.06 }, 12, true)[0].pos[1];
    if (Math.abs((c1 - c0) - 0.06) > 1e-6) animFails.push('carbonRod raiseY wrong ' + (c1 - c0));
  } catch (e) { animFails.push('fuel cell anim threw ' + e.message); }
})();
(function () {
  try {
    const tb = M.get('testTube'), bk = M.get('beaker'), cw = M.get('copperWire'), cd = M.get('combustionDish'), ed = M.get('esterDeliveryTube'), cs = M.get('tubeClampStand');
    const col = x => Array.isArray(x.color) ? x.color.join() : '';
    const base = { level: 0.42, liquidColor: [212, 226, 232] };
    const y0 = tb.build(base, 10, true)[0].pos[1], y1 = tb.build(Object.assign({}, base, { lift: 0.085 }), 10, true)[0].pos[1];
    if (Math.abs((y1 - y0) - 0.085) > 1e-6) animFails.push('testTube lift wrong ' + (y1 - y0));
    const dchips = { level: 0.42, liquidColor: [212, 226, 232], chips: true };
    if (tb.build(base, 10, true).filter(x => x.decal === 3.14).length !== 0 || tb.build(dchips, 10, true).filter(x => x.decal === 3.14).length !== 5) animFails.push('testTube chips wrong');
    const dboil = { level: 0.42, liquidColor: [212, 226, 232], chips: true, boiling: true, boilAt: 10, boilDur: 1.4 };
    const bPre = tb.build(dboil, 8, true).filter(x => x.decal === 3.24).length, bMid = tb.build(dboil, 10.5, true).filter(x => x.decal === 3.24).length, bEnd = tb.build(dboil, 12, true).filter(x => x.decal === 3.24).length;
    const vMid = tb.build(dboil, 10.5, true).filter(x => x.decal === 3.22).length;
    if (!(bPre === 0 && bMid >= 5 && bEnd >= 6 && vMid === 4)) animFails.push('testTube boiling wrong ' + [bPre, bMid, bEnd, vMid].join('/'));
    const dest = { level: 0.42, liquidColor: [212, 226, 232], ester: true, esterAt: 10, esterDur: 3.4 };
    const ePre = tb.build(dest, 8, true).filter(x => x.decal === 3.16).length, eMid = tb.build(dest, 11.2, true).filter(x => x.decal === 3.16).length, eEnd = tb.build(dest, 30, true).filter(x => x.decal === 3.16).length;
    const eTop = tb.build(dest, 30, true).filter(x => x.decal === 3.17).length, eDrop = tb.build(dest, 11.2, true).filter(x => x.decal === 3.18).length, eNone = tb.build({ level: 0.42, liquidColor: [212, 226, 232] }, 30, true).filter(x => x.decal === 3.16 || x.decal === 3.17 || x.decal === 3.18).length;
    const eEndItem = tb.build(dest, 30, true).find(x => x.decal === 3.16);
    if (!(ePre === 0 && eMid >= 1 && eEnd === 1 && eTop >= 5 && eDrop === 5 && eNone === 0 && eEndItem && eEndItem.alpha >= 0.87)) animFails.push('testTube ester wrong ' + [ePre, eMid, eEnd, eTop, eDrop, eNone, eEndItem && eEndItem.alpha].join('/'));
    const dm = { level: 0, mist: true, mistAt: 10, mistDur: 1.1 };
    const mPre = bk.build(dm, 8, true).filter(x => x.decal === 3.08).length, mEnd = bk.build(dm, 30, true).filter(x => x.decal === 3.08).length, mSoft = bk.build(dm, 30, true).filter(x => x.decal === 3.07).length;
    if (!(mPre === 0 && mEnd === 9 && mSoft === 3)) animFails.push('beaker mist wrong ' + [mPre, mEnd, mSoft].join('/'));
    const cOx = { oxidized: true, oxidizedFrom: false, oxidizedAt: 10, oxidizedDur: 0.8, inFlame: true };
    const c0 = cw.build(cOx, 10, true), cM = cw.build(cOx, 10.4, true), c1 = cw.build(cOx, 30, true);
    const copperStart = c0.some(x => col(x) === '192,106,62'), copperEnd = c1.some(x => col(x) === M.mix([192, 106, 62], [34, 35, 39], 0.94).join());
    const glow = c0.filter(x => x.soft).length;
    if (!(copperStart && copperEnd && c0.length >= cM.length && glow >= 2)) animFails.push('copperWire oxidize/flame wrong ' + [copperStart, copperEnd, c0.length, cM.length, glow].join('/'));
    const cTube = { oxidized: false, oxidizedFrom: true, oxidizedAt: 10, oxidizedDur: 0.8, inTube: true, vapor: true, raiseY: 0.058 };
    const t0 = cw.build(cTube, 10, true), tMid = cw.build(cTube, 10.4, true), tEnd = cw.build(cTube, 30, true);
    const stem = o => o.find(x => Math.abs(x.pos[0] - 0.010) < 1e-6);
    const blackEnd = M.mix([192, 106, 62], [34, 35, 39], 0.94).join();
    const s0 = stem(t0), sM = stem(tMid), sE = stem(tEnd);
    if (!(s0 && sM && sE && s0.color.join() === blackEnd && sE.color.join() === '192,106,62' && sM.color.join() !== blackEnd && sM.color.join() !== '192,106,62' && tEnd.filter(x => x.decal === 3.22).length === 4)) animFails.push('copperWire inTube vapor/reduce wrong ' + [s0 && s0.color.join(), sM && sM.color.join(), sE && sE.color.join(), tEnd.filter(x => x.decal === 3.22).length].join('/'));
    const cdOff = cd.build({ liquid: true, lit: false }, 30, true), cdOn = cd.build({ liquid: true, lit: true }, 30, true), cdBurn = cd.build({ liquid: false, burned: true }, 30, true);
    if (!(cdOn.length > cdOff.length + 2 && cdOn.some(x => x.emissive && x.alpha > 0.5) && cdBurn.length >= 8 && cdBurn.length <= cdOff.length + 2)) animFails.push('combustionDish lit/burned wrong ' + [cdOff.length, cdOn.length, cdBurn.length].join('/'));
    const edIdle = ed.build({ rig: false }, 10, true), edUp = ed.build({ rig: true, dip: false, flow: false }, 10, true), edDip = ed.build({ rig: true, dip: true, flow: false }, 10, true), edFlow = ed.build({ rig: true, dip: false, flow: true }, 10, true);
    const minY = o => Math.min.apply(null, o.map(x => x.pos[1]));
    if (!(edUp.length > edIdle.length && minY(edDip) < minY(edUp) && edFlow.length > edUp.length && edUp.every(x => Number.isFinite(x.pos[0])))) animFails.push('esterDeliveryTube rig/dip/flow wrong ' + [edIdle.length, edUp.length, edFlow.length, minY(edUp), minY(edDip)].join('/'));
    const csItems = cs.build({}, 10, true); const csMin = Math.min.apply(null, csItems.map(x => FullLab3DCore.itemBounds(x).min[1]));
    if (csItems.length < 8 || csMin < -0.001) animFails.push('tubeClampStand geometry wrong ' + csItems.length + '/' + csMin);
  } catch (e) { animFails.push('ethanol acetic anim threw ' + e.message); }
})();
(function () {
  try {
    const tb = M.get('testTube'), db = M.get('dropperBottle'), wb = M.get('waterBath'), col = x => Array.isArray(x.color) ? x.color.join() : '';
    const dp = { color: [214, 232, 238], glass: 'clear', level: 0.68, dripAt: 10, dripCount: 24, dripDur: 2.4 };
    const d10 = db.build(dp, 8, true), dMid = db.build(dp, 10.8, true), dEnd = db.build(dp, 13.2, true);
    const stream = o => o.filter(x => x.pos && x.pos[1] > 0.08).length;
    if (!(dMid.length > d10.length && dEnd.length >= d10.length && stream(dMid) > 0)) animFails.push('dropper continuous stream wrong ' + [d10.length, dMid.length, dEnd.length].join('/'));
    const dOld = db.build({ color: [180, 100, 40], glass: 'amber', level: 0.5, dripAt: 10, dripDur: 0.9 }, 10.4, true);
    if (!(dOld.length !== d10.length || dOld.some(x => x.pos && x.pos[1] < 0.08))) animFails.push('dropper legacy single drop changed');
    const tr = { level: 0.58, liquidColor: [214, 232, 238], precip: [245, 199, 26], precipFrom: [240, 227, 153], precipColorAt: 10, precipColorDur: 2.4, precipAt: 8, precipDur: 1.8 };
    const tPre = tb.build(tr, 10, true), tMid = tb.build(tr, 11.2, true), tEnd = tb.build(tr, 30, true);
    const solid = o => o.filter(x => x.decal === 3.0 || x.decal === 3.02 || x.decal === 3.04);
    const hasCol = (o, c) => o.some(x => col(x) === c);
    const midCol = tMid.some(x => col(x) && col(x) !== '240,227,153' && col(x) !== '245,199,26');
    if (!(hasCol(tPre, '240,227,153') && midCol && hasCol(tEnd, '245,199,26') && !hasCol(tEnd, '240,227,153') && solid(tEnd).length >= solid(tPre).length)) animFails.push('testTube precipColor gradient wrong ' + [hasCol(tPre, '240,227,153'), midCol, hasCol(tEnd, '245,199,26'), solid(tEnd).length, solid(tPre).length].join('/'));
    const dk = { level: 0.66, liquidColor: [214, 232, 238], precip: [13, 13, 10], precipFrom: [245, 199, 26], precipColorAt: 10, precipColorDur: 2.0, precipAt: 8, precipDur: 1.8 };
    if (!(hasCol(tb.build(dk, 10, true), '245,199,26') && hasCol(tb.build(dk, 30, true), '13,13,10'))) animFails.push('testTube precipColor to black wrong');
    const wbOil = { running: true, temp: 80, actualTemp: 80, noTubes: false, tubeCount: 1, tubeColor: [224, 96, 132], oil: true, oilAt: 10, oilDur: 0.6, oilFadeAt: 11.2, oilFadeDur: 6.0, bubbles: true };
    const oilCount = t => wb.build(wbOil, t, true).filter(x => col(x) === '236,200,108' || col(x) === '244,214,128').length;
    const o12 = oilCount(12), o14 = oilCount(14), o18 = oilCount(18), o18b = oilCount(18.4);
    if (!(o12 > 0 && o14 > 0 && o14 <= o12 && o18 === 0 && wb.build(wbOil, 14, true).some(x => col(x) === '224,96,132') && wb.build(Object.assign({}, wbOil, { oil: false }), 14, true).length < wb.build(wbOil, 14, true).length)) animFails.push('waterBath oilFadeDur 6.0 wrong ' + [o12, o14, o18, o18b].join('/'));
  } catch (e) { animFails.push('precip/hydrolysis anim threw ' + e.message); }
})();
(function () {
  try {
    const C = global.FullLab3DCore, gc = M.get('graduatedCylinder');
    const gD = { capacityMl: 100, volumeMl: 20, volumeFrom: 0, volumeAt: 10, volumeDur: 0.6 };
    const g0 = gc.build(gD, 10, true), gMid = gc.build(gD, 10.3, true), gEnd = gc.build(gD, 12, true);
    const liqTop = o => { const a = o.filter(x => Array.isArray(x.color) && x.color.join() === '206,228,238'); return a.length ? Math.max.apply(null, a.map(x => C.itemBounds(x).max[1])) : -1; };
    if (!(liqTop(g0) < 0 && liqTop(gMid) > 0 && liqTop(gEnd) > liqTop(gMid))) animFails.push('graduatedCylinder volume rise wrong ' + [liqTop(g0), liqTop(gMid), liqTop(gEnd)].join('/'));
    const ring = gEnd.filter(x => Array.isArray(x.color) && x.color.join() === '230,252,255').length, dish = gEnd.filter(x => Array.isArray(x.color) && x.color.join() === '194,216,226').length;
    if (!(ring >= 1 && dish >= 1)) animFails.push('graduatedCylinder meniscus missing ' + ring + '/' + dish);
    if (gc.build({ capacityMl: 100, volumeMl: 20, parallax: 'down' }, 30, true).some(x => x.pos.some(v => !Number.isFinite(v)))) animFails.push('graduatedCylinder parallax non-finite');
    const mb = M.get('meterBox'), mD = { kind: 'A', angleFrom: 0, angle: 32, angleAt: 10, angleDur: 0.45 };
    const nx = o => o.find(x => Array.isArray(x.color) && x.color.join() === '192,44,40').pos[0];
    const m0 = nx(mb.build(mD, 10, true)), mMid = nx(mb.build(mD, 10.2, true)), mEnd = nx(mb.build(mD, 30, true));
    if (!(mEnd < mMid && mMid < m0 && Math.abs(m0) < 0.002)) animFails.push('meterBox angle tween wrong ' + [m0, mMid, mEnd].join('/'));
  } catch (e) { animFails.push('readout anim threw ' + e.message); }
})();
console.log('ANIM ' + JSON.stringify({ samples: animSamples.length, fails: animFails.slice(0, 8), count: animFails.length }));
if (animFails.length) process.exitCode = 1;

const rdFails = [];
(function () {
  try {
    const RD = global.LabBenchReadout;
    if (!RD || RD.VERSION !== '1.0.0') { rdFails.push('missing LabBenchReadout'); return; }
    if (RD.fmt(20, 1, 'mL') !== '20.0 mL' || RD.fmt(80, 1, '℃') !== '80.0℃' || RD.fmt(36, 0, '°') !== '36°' || RD.fmt(null, 2, 'A') !== '-- A' || RD.fmt(2.5, 2, 'V', { empty: '--' }) !== '2.50 V') rdFails.push('RD.fmt mismatch');
    if (RD.time(8) !== '00:08.0' || RD.time(59.96) !== '01:00.0' || RD.time(65.3) !== '01:05.3' || RD.time(-1) !== '00:00.0') rdFails.push('RD.time mismatch ' + [RD.time(8), RD.time(59.96), RD.time(65.3), RD.time(-1)].join(','));
    const tw = { display: '5.85', displayFrom: '0.00', displayAt: 10, displayDur: 0.9 };
    const mid = RD.tween(tw, 10.45, 'display', 5.85, 2, 0.9);
    if (!(mid > 0 && mid < 5.85 && RD.tween(tw, 30, 'display', 5.85, 2, 0.9) === 5.85 && RD.tween({ display: 5.85 }, 30, 'display', 5.85, 2, 0.9) === 5.85)) rdFails.push('RD.tween basic wrong ' + mid);
    if (RD.tween(tw, 10.899, 'display', 5.85, 2, 0.9) !== 5.85) rdFails.push('RD.tween snap wrong ' + RD.tween(tw, 10.899, 'display', 5.85, 2, 0.9));
    const g20 = RD.read('graduatedCylinder', { capacityMl: 100, volumeMl: 20 }, 30);
    const gDown = RD.read('graduatedCylinder', { capacityMl: 100, volumeMl: 20, parallax: 'down' }, 30);
    const gUp = RD.read('graduatedCylinder', { capacityMl: 100, volumeMl: 20, parallax: 'up' }, 30);
    const g10 = RD.read('graduatedCylinder', { capacityMl: 10, volumeMl: 5 }, 30);
    if (g20.text !== '20.0 mL' || g20.state !== 'steady' || gDown.text !== '20.8 mL' || gDown.state !== 'biased' || gUp.text !== '19.2 mL' || g10.text !== '5.0 mL') rdFails.push('RD graduated read wrong ' + [g20.text, gDown.text, gUp.text, g10.text].join('/'));
    if (RD.state('graduatedCylinder', { capacityMl: 100, volumeMl: 120 }, 30) !== 'over' || RD.state('graduatedCylinder', { capacityMl: 10, volumeMl: 50 }, 30) !== 'over' || RD.state('graduatedCylinder', { capacityMl: 100, volumeMl: 0 }, 30) !== 'off') rdFails.push('RD graduated states wrong');
    if (RD.state('stopwatch', { seconds: 8, running: false }, 30) !== 'steady' || RD.state('stopwatch', { seconds: 2.5, running: true }, 30) !== 'tweening' || RD.state('stopwatch', { seconds: 0 }, 30) !== 'off') rdFails.push('RD stopwatch states wrong');
    const swT = RD.read('stopwatch', { seconds: 5, secondsFrom: 0, secondsAt: 10, secondsDur: 1 }, 10.5);
    if (!(swT.text > '00:00.0' && swT.text < '00:05.0' && RD.read('stopwatch', { seconds: 5, secondsFrom: 0, secondsAt: 10, secondsDur: 1 }, 30).text === '00:05.0')) rdFails.push('RD stopwatch tween wrong ' + swT.text);
    if (RD.read('galvanometer', { needle: 36 }, 30).text !== '右偏 36°' || RD.read('galvanometer', { needle: 0 }, 30).text !== '不偏转 0°' || RD.read('galvanometer', { needle: -20 }, 30).text !== '左偏 20°') rdFails.push('RD galvanometer text wrong');
    const mA = RD.read('meterBox', { kind: 'A', angle: 32 }, 30), mV = RD.read('meterBox', { kind: 'V', angle: 50 }, 30), mOver = RD.read('meterBox', { kind: 'A', angle: 60 }, 30), mRev = RD.read('meterBox', { kind: 'A', angle: -12 }, 30), mV2 = RD.read('meterBox', { kind: 'V', angle: 0, voltage: 1.8 }, 30), mV15 = RD.read('meterBox', { kind: 'V', angle: 0, range: 15 }, 30);
    if (mA.text !== '0.32 A' || mA.state !== 'steady' || RD.meterLabel({ kind: 'A', angle: 32 }) !== '量程 0.6 A · 分度 0.02 A') rdFails.push('RD meter A wrong ' + mA.text + ' / ' + RD.meterLabel({ kind: 'A' }));
    if (mV.text !== '2.50 V' || mOver.text !== '0.60 A' || mOver.state !== 'over' || mRev.text !== '-0.12 A' || mRev.state !== 'reverse' || mV2.text !== '1.80 V' || mV15.text !== '0.0 V' || RD.meterLabel({ kind: 'V', range: 15 }) !== '量程 15 V · 分度 0.5 V') rdFails.push('RD meter V/neg wrong ' + [mV.text, mOver.text, mRev.text, mV2.text, mV15.text].join('/'));
    const mTw = RD.read('meterBox', { kind: 'A', angle: 32, angleFrom: 0, angleAt: 10, angleDur: 0.45 }, 10.2);
    if (mTw.state !== 'tweening' || !(mTw.value > 0 && mTw.value < 0.32)) rdFails.push('RD meter tween wrong ' + mTw.value + '/' + mTw.state);
  } catch (e) { rdFails.push('exception: ' + e.message); }
})();
console.log('UNIT-RD ' + JSON.stringify({ fails: rdFails }));
if (rdFails.length) process.exitCode = 1;

const screenFails = [];
(function () {
  try {
    const ph = M.get('phMeter').screen, bal = M.get('balance').screen, ps = M.get('powerSupply').screen, bu = M.get('burette').screen, wb = M.get('waterBath').screen;
    if (typeof ph !== 'function' || typeof bal !== 'function' || typeof ps !== 'function' || typeof bu !== 'function' || typeof wb !== 'function') { screenFails.push('missing screen fn'); return; }
    const p1 = ph({ calibrated: true, display: '4.00', displayFrom: '--', displayAt: 10, displayDur: 0.7 }, 30);
    if (!p1 || p1.text !== 'pH 4.00' || !p1.glow || p1.tiltX !== -16) screenFails.push('ph 4.00 label');
    const p2 = ph({ calibrated: true, display: '1.00', displayFrom: '4.00', displayAt: 10, displayDur: 0.65 }, 10.325);
    if (!p2 || !/^pH \d\.\d\d$/.test(p2.text) || p2.text === 'pH 4.00' || p2.text === 'pH 1.00') screenFails.push('ph digit tween mid=' + (p2 && p2.text));
    const b1 = bal({ leveled: false, display: '0.00' }, 30);
    if (!Array.isArray(b1) || b1[0].text !== '0.00 g' || b1[1].text !== '!!') screenFails.push('balance idle');
    const b2 = bal({ leveled: true, display: '5.85', displayFrom: '0.00', displayAt: 10, displayDur: 0.9 }, 10.45);
    if (!Array.isArray(b2) || b2[0].text === '0.00 g' || b2[0].text === '5.85 g' || b2[1].text !== 'OK') screenFails.push('balance count-up mid=' + (b2 && b2[0] && b2[0].text));
    const b3 = bal({ leveled: true, display: '5.85', displayFrom: '0.00', displayAt: 10, displayDur: 0.9 }, 30);
    if (!b3 || b3[0].text !== '5.85 g') screenFails.push('balance final');
    const s0 = ps({ on: false }, 30), s1 = ps({ on: true, voltage: 2.5, current: 0.18, onAt: 10, onDur: 1.15 }, 10), s2 = ps({ on: true, voltage: 2.5, current: 0.18, onAt: 10, onDur: 1.15 }, 30);
    if (!Array.isArray(s0) || s0[0].text !== '-- V' || s0[1].text !== '0.00 A') screenFails.push('power off');
    if (!Array.isArray(s1) || s1[0].text !== '2.50 V' || s1[1].text !== '0.00 A') screenFails.push('power on start');
    if (!Array.isArray(s2) || s2[0].text !== '2.50 V' || s2[1].text !== '0.18 A') screenFails.push('power on final');
    const bl = bu({}, 30);
    if (!Array.isArray(bl) || bl.length !== 6 || bl.map(x => x.text).join(',') !== '50,40,30,20,10,0' || bl[0].glow !== false) screenFails.push('burette scale labels');
    const g0 = M.get('glassRod').build({ stirAt: 10, stirDur: 1.6 }, 12, true), g1 = M.get('glassRod').build({ stirAt: 10, stirDur: 1.6 }, 10.4, true);
    if (!g0.length || !g1.length || Math.abs(g1[0].pos[0] - g0[0].pos[0]) < 0.004) screenFails.push('glass rod stir motion');
    if (g0.some(x => x.pos.some(v => !Number.isFinite(v))) || g1.some(x => x.pos.some(v => !Number.isFinite(v)))) screenFails.push('glass rod non-finite');
    const base = M.get('burette').build({ reading: 19 }, 30, true).length;
    const slowMid = M.get('burette').build({ reading: 19, dripAt: 10, dripMode: 'slow', dripCount: 5, dripDur: 1.1 }, 10.6, true).length;
    const slowEnd = M.get('burette').build({ reading: 19, dripAt: 10, dripMode: 'slow', dripCount: 5, dripDur: 1.1 }, 12, true).length;
    const halfMid = M.get('burette').build({ reading: 20.04, dripAt: 10, dripMode: 'half', dripCount: 1, dripDur: 1.3 }, 10.45, true).length;
    const halfEnd = M.get('burette').build({ reading: 20.04, dripAt: 10, dripMode: 'half', dripCount: 1, dripDur: 1.3 }, 12, true).length;
    if (!(slowMid > base && slowEnd === base)) screenFails.push('burette slow drops base=' + base + ' mid=' + slowMid + ' end=' + slowEnd);
    if (!(halfMid > base && halfEnd === base)) screenFails.push('burette half drop base=' + base + ' mid=' + halfMid + ' end=' + halfEnd);
    const w0 = wb({ running: false, temp: 37 }, 30), w1 = wb({ running: true, temp: 60 }, 30);
    if (!Array.isArray(w0) || w0[0].text !== '25.0℃' || w0[1].text !== '设定 37℃ 待机') screenFails.push('waterBath idle=' + JSON.stringify(w0));
    if (!Array.isArray(w1) || w1[0].text !== '60.0℃' || w1[1].text !== '设定 60℃ 恒温') screenFails.push('waterBath running=' + JSON.stringify(w1));
    const gcS = M.get('graduatedCylinder').screen, swS = M.get('stopwatch').screen, gaS = M.get('galvanometer').screen, mbS = M.get('meterBox').screen;
    if (typeof gcS !== 'function' || typeof swS !== 'function' || typeof gaS !== 'function' || typeof mbS !== 'function') { screenFails.push('missing RD screen fn'); return; }
    const txt = o => o.map(x => x.text).join('|');
    const gc1 = gcS({ capacityMl: 100, volumeMl: 20 }, 30), gc2 = gcS({ capacityMl: 100, volumeMl: 20, parallax: 'down' }, 30), gc3 = gcS({ capacityMl: 100, volumeMl: 20, parallax: 'up' }, 30), gc4 = gcS({ capacityMl: 10, volumeMl: 5 }, 30);
    if (!(gc1.slice(0, 3).map(x => x.text).join('|') === '20.0 mL|100 mL 量筒 · 分度 1 mL|平视读数' && gc1.some(x => x.text === '100') && gc1.some(x => x.text === '20'))) screenFails.push('graduated screen 100=' + txt(gc1));
    if (!(gc2[0].text === '20.8 mL' && gc2[2].text === '俯视：读数偏大')) screenFails.push('graduated screen down=' + txt(gc2));
    if (!(gc3[0].text === '19.2 mL' && gc3[2].text === '仰视：读数偏小')) screenFails.push('graduated screen up=' + txt(gc3));
    if (!(gc4[0].text === '5.0 mL' && gc4[1].text === '10 mL 量筒 · 分度 0.1 mL')) screenFails.push('graduated screen 10=' + txt(gc4));
    const sw1 = swS({ seconds: 8, running: false }, 30), sw2 = swS({ seconds: 2.5, running: true }, 30), sw3 = swS({ seconds: 0 }, 30);
    if (!(sw1.map(x => x.text).join('|') === '00:08.0|秒表 · 分度 0.1 s|已停表' && sw2[0].text === '00:02.5' && sw2[2].text === '计时中' && sw3[0].text === '00:00.0' && sw3[2].text === '未开始')) screenFails.push('stopwatch screen=' + [txt(sw1), txt(sw2), txt(sw3)].join(';;'));
    const ga1 = gaS({ needle: 36 }, 30), ga2 = gaS({ needle: 0 }, 30), ga3 = gaS({ needle: -20 }, 30);
    if (!(ga1.map(x => x.text).join('|') === '右偏 36°|灵敏电流计 · 零位居中' && ga2[0].text === '不偏转 0°' && ga3[0].text === '左偏 20°')) screenFails.push('galvanometer screen=' + [txt(ga1), txt(ga2), txt(ga3)].join(';;'));
    const m1 = mbS({ kind: 'A', angle: 32 }, 30), m2 = mbS({ kind: 'V', angle: 50 }, 30), m3 = mbS({ kind: 'A', angle: 60 }, 30), m4 = mbS({ kind: 'A', angle: -12 }, 30), m5 = mbS({ kind: 'V', angle: 0, voltage: 1.8 }, 30), m6 = mbS({ kind: 'V', angle: 0, range: 15 }, 30);
    if (!(m1.map(x => x.text).join('|') === '0.32 A|量程 0.6 A · 分度 0.02 A|正接')) screenFails.push('meterBox A screen=' + txt(m1));
    if (!(m2[0].text === '2.50 V' && m3[0].text === '0.60 A' && m3[2].text === '超量程' && m4[0].text === '-0.12 A' && m4[2].text === '反接' && m5[0].text === '1.80 V' && m6[0].text === '0.0 V' && m6[1].text === '量程 15 V · 分度 0.5 V')) screenFails.push('meterBox V/neg screen=' + [txt(m2), txt(m3), txt(m4), txt(m5), txt(m6)].join(';;'));
  } catch (e) { screenFails.push('exception: ' + e.message); }
})();
console.log('SCREENS ' + JSON.stringify({ fails: screenFails }));
if (screenFails.length) process.exitCode = 1;

load('references/lab-references.js');
const REF = global.LabBenchReferences;
const refFails = [];
if (!REF || !REF.meta) refFails.push('missing LabBenchReferences');
else {
  const m = REF.meta, c = m.counts || {};
  if (c.experiments !== REF.experiments.length || c.vessels !== REF.vessels.length || c.images !== REF.images.length || c.videos !== REF.videos.length || c.sounds !== REF.sounds.length) refFails.push('counts mismatch');
  if (c.audioFiles !== REF.sounds.filter(x => x.file).length) refFails.push('audioFiles mismatch');
  if (REF.experiments.length < 11 || REF.vessels.length < 11 || REF.images.length < 30 || REF.videos.length < 40 || REF.sounds.length < 8) refFails.push('too few entries');
  const ids = new Set();
  for (const e of REF.experiments) { if (!e.id || ids.has(e.id) || !e.realData.length || !e.procedure.length || !e.phenomena.length || !e.media.length || !e.phenomenonRules || !e.phenomenonRules.length) refFails.push('bad experiment ' + e.id); ids.add(e.id); for (const r of e.realData) if (!r.label || !r.value || !r.source) refFails.push('bad realData ' + e.id); }
  for (const img of REF.images) { if (!fs.existsSync(path.join(__dirname, 'references', img.file))) refFails.push('missing image ' + img.file); if (!/^https?:\/\//.test(img.source)) refFails.push('bad image source ' + img.id); }
  for (const v of REF.videos) { if (!/^https?:\/\//.test(v.url) || !v.keyPoints || !ids.has(v.experiment)) refFails.push('bad video ' + v.id); }
  for (const v of REF.vessels) { if (!v.features.length || !v.specNotes.length || !v.dataHints) refFails.push('bad vessel ' + v.id); }
  for (const s of REF.sounds) {
    if (!s.file || !s.credit || !(s.duration > 0.1)) { refFails.push('bad sound ' + s.id); continue; }
    const fp = path.join(__dirname, 'references', s.file);
    if (!fs.existsSync(fp)) { refFails.push('missing sound ' + s.file); continue; }
    const buf = fs.readFileSync(fp);
    if (buf.length < 44 || buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') { refFails.push('bad wav ' + s.file); continue; }
    const dur = buf.readUInt32LE(40) / (buf.readUInt32LE(24) * 2);
    if (Math.abs(dur - s.duration) > 0.08) refFails.push('wav duration ' + s.id);
  }
  for (const e of REF.experiments) for (const md of e.media) { if (md.type === 'image' && !fs.existsSync(path.join(__dirname, 'references', md.asset))) refFails.push('missing media ' + md.asset); if (md.type === 'video' && (!/^https?:\/\//.test(md.url) || !REF.videos.some(v => v.url === md.url))) refFails.push('bad video media ' + e.id); }
  const need = ['chem-equilibrium', 'chem-electro', 'chem-volflask', 'phy-spring', 'phy-double', 'bio-plasmolysis', 'bio-slide'];
  for (const n of need) if (!ids.has(n)) refFails.push('missing new experiment ' + n);
  for (const vid of ['beaker', 'alcohol-lamp', 'test-tube-rack', 'glass-rod', 'microscope', 'galvanometer']) if (!REF.vessels.some(v => v.id === vid)) refFails.push('missing new vessel ' + vid);
}
console.log('REFERENCES ' + JSON.stringify({ entries: REF ? (REF.meta.counts || {}) : null, fails: refFails }));
if (!detailFails.length && !refFails.length) process.exitCode = bad ? 1 : 0;

load('../full-lab-data.js');
load('../full-lab-fp-data.js');
try { load('../full-lab-physics.js'); } catch (e) { console.log('physics load skipped: ' + e.message); }
load('recipes/recipe-kit.js');
load('recipes/chem.js');
load('recipes/chem-more.js');
load('recipes/chem-electrolysis.js');
load('recipes/chem-equil.js');
load('recipes/chem-titration.js');
load('recipes/chem-rate.js');
load('recipes/chem-rate-catalyst.js');
load('recipes/chem-iron.js');
load('recipes/chem-iron-conversion.js');
load('recipes/chem-halogen-displacement.js');
load('recipes/chem-sugar.js');
load('recipes/chem-functional-groups.js');
load('recipes/chem-flame-test.js');
load('recipes/chem-fuel-cell.js');
load('recipes/chem-ethanol-acetic.js');
load('recipes/chem-bench-precip.js');
load('recipes/chem-hood-ester-hydrolysis.js');
load('recipes/chem-complex.js');
load('recipes/chem-hydrolysis.js');
load('recipes/chem-bench-electro-pairs.js');
load('recipes/chem-salt.js');
load('recipes/bio.js');
load('recipes/bio-more.js');
load('recipes/bio-prep-catalase.js');
load('recipes/bio-prep-pigment.js');
load('recipes/phy.js');
load('recipes/phy-more.js');
load('../experiments-data.js');
load('bench-catalog.js');
load('bench-env.js');
load('bench-annotations.js');
load('bench-demo-plans.js');
const K = global.LabBenchRecipes;
const ENV = global.LabBenchEnv;
const ANN = global.LabBenchAnnotations;
const DPLAN = global.LabBenchDemoPlans;
let nbMem = {};
global.localStorage = { getItem: k => (k in nbMem ? nbMem[k] : null), setItem: (k, v) => { nbMem[k] = String(v); }, removeItem: k => { delete nbMem[k]; } };
load('bench-notebook.js');
const NB = global.LabBenchNotebook;
const nbFails = [];
if (!NB) nbFails.push('LabBenchNotebook missing');
else {
  try {
    NB.clear();
    if (NB.count() !== 0) nbFails.push('initial count');
    const e = NB.add({ subject: 'chem', subjectName: '化学', station: 'bench', stationName: '化学通风实验台', taskId: 't', title: '测试实验', goal: '目的', catalog: { id: 'HX-LAB-11', title: '强酸与强碱的中和滴定', relation: 'variant', relationLabel: '变式实现' }, steps: [{ text: 'a', done: true }, { text: 'b', done: false }], readouts: [{ label: 'x', value: '1' }], phenomena: ['生成沉淀'], ops: [{ time: '13:05:07', text: '半滴加入：到达滴定终点', tone: 'ok' }], conclusion: { title: 'ok', lines: ['l1'] } });
    if (NB.count() !== 1 || !e || !e.id) nbFails.push('add count');
    if (!e.ops || e.ops.length !== 1 || e.ops[0].time !== '13:05:07') nbFails.push('ops store');
    if (!e.catalog || e.catalog.id !== 'HX-LAB-11') nbFails.push('catalog store');
    NB.updateNote(e.id, '我的反思');
    if (NB.get(e.id).note !== '我的反思') nbFails.push('updateNote');
    const md = NB.markdown();
    if (md.indexOf('测试实验') < 0 || md.indexOf('我的反思') < 0 || md.indexOf('[x] a') < 0) nbFails.push('markdown');
    if (md.indexOf('操作记录') < 0 || md.indexOf('13:05:07 半滴加入') < 0) nbFails.push('markdown ops');
    if (md.indexOf('实验目录卡：HX-LAB-11') < 0) nbFails.push('markdown catalog');
    if (NB.csv().indexOf('测试实验') < 0 || NB.csv().indexOf('操作记录') < 0 || NB.csv().indexOf('半滴加入') < 0) nbFails.push('csv');
    if (NB.csv().indexOf('目录卡') < 0 || NB.csv().indexOf('HX-LAB-11') < 0) nbFails.push('csv catalog');
    NB.remove(e.id); if (NB.count() !== 0) nbFails.push('remove');
    NB.add({ title: 'A' }); NB.add({ title: 'B' });
    if (NB.list()[0].title !== 'B') nbFails.push('newest first');
    NB.clear();
  } catch (err) { nbFails.push('exception: ' + err.message); }
}
console.log('NOTEBOOK ' + JSON.stringify({ fails: nbFails }));
if (nbFails.length) process.exitCode = 1;
const phenFails = [];
try {
  const def = K.get('chem-bench-equilibrium'), S = { objs: [], flags: {}, seq: 0 }; def.setup(S);
  if (def.phenomenon(S).length) phenFails.push('equil should start without phenomena');
  def.act(S, S.objs.find(o => o.uid === 'b_fecl3'), 'dropT2');
  if (!def.phenomenon(S).some(p => p.uid === 't2' && /暗红/.test(p.text))) phenFails.push('equil t2 phenomenon');
  def.act(S, S.objs.find(o => o.uid === 'b_naoh'), 'dropT1');
  if (!def.phenomenon(S).some(p => p.uid === 't1' && /沉淀/.test(p.text))) phenFails.push('equil t1 phenomenon');
  const pd = K.get('phy-mech-spring'), S2 = { objs: [], flags: {}, seq: 0 }; pd.setup(S2);
  pd.act(S2, S2.objs.find(o => o.uid === 'spring'), 'zero');
  pd.act(S2, S2.objs.find(o => o.uid === 'spring'), 'add');
  if (!pd.phenomenon(S2).some(p => p.uid === 'spring' && /Δx/.test(p.text))) phenFails.push('spring phenomenon');
  const td = K.get('chem-bench-titration'), S3 = newState(td); td.setup(S3);
  if (td.phenomenon(S3).length) phenFails.push('titration should start without phenomena');
  D(td, S3, 'flask', 'stand'); A(td, S3, 'burette', 'check'); A(td, S3, 'burette', 'zero'); D(td, S3, 'phenol', 'flask');
  A(td, S3, 'burette', 'fast'); for (let i = 0; i < 4; i++) A(td, S3, 'burette', 'slow'); A(td, S3, 'burette', 'half');
  if (!td.phenomenon(S3).some(p => p.uid === 'flask' && /浅粉红/.test(p.text))) phenFails.push('titration endpoint pink phenomenon');
  const tr = td.result(S3); if (!tr || !tr.sum.includes('0.1002')) phenFails.push('titration result 0.1002');
  const cd = K.get('bio-prep-catalase'), S4 = newState(cd); cd.setup(S4);
  if (cd.phenomenon(S4).length) phenFails.push('catalase should start without phenomena');
  D(cd, S4, 't2', 'bath'); A(cd, S4, 't1', 'observe'); D(cd, S4, 'fe', 't3'); D(cd, S4, 'liver', 't4');
  if (!cd.phenomenon(S4).some(p => p.uid === 't4' && /大量/.test(p.text))) phenFails.push('catalase liver bubbles phenomenon');
  if (!cd.phenomenon(S4).some(p => p.uid === 'bath' && /少量/.test(p.text))) phenFails.push('catalase bath bubbles phenomenon');
  if (!cd.result(S4) || !cd.result(S4).sum.includes('高效性')) phenFails.push('catalase result');
  const rtd = K.get('chem-bench-rate'), S5 = newState(rtd);
  if (rtd.phenomenon(S5).length) phenFails.push('rate should start without phenomena');
  D(rtd, S5, 't2', 'bath'); D(rtd, S5, 'acid', 't1'); D(rtd, S5, 'acid', 't2'); D(rtd, S5, 'acid', 't3');
  if (!rtd.phenomenon(S5).some(p => p.uid === 't1' && /8\.0 s/.test(p.text))) phenFails.push('rate t1 8.0s phenomenon');
  if (!rtd.phenomenon(S5).some(p => p.uid === 'bath' && /2\.5 s/.test(p.text))) phenFails.push('rate bath 2.5s phenomenon');
  if (!rtd.phenomenon(S5).some(p => p.uid === 't3' && /16\.0 s/.test(p.text))) phenFails.push('rate t3 16.0s phenomenon');
  const rtr = rtd.result(S5); if (!rtr || !rtr.sum.includes('2.5 s') || !rtr.sum.includes('16.0 s')) phenFails.push('rate result times');
  if (O(S5, 'watch').data.seconds !== 16) phenFails.push('rate stopwatch should end at 16.0');
  const pgd = K.get('bio-prep-pigment'), S6 = newState(pgd);
  if (pgd.phenomenon(S6).length) phenFails.push('pigment should start without phenomena');
  D(pgd, S6, 'ethanol', 'mortar'); D(pgd, S6, 'caco3', 'mortar'); D(pgd, S6, 'sio2', 'mortar'); A(pgd, S6, 'mortar', 'grind');
  D(pgd, S6, 'rod', 'mortar'); D(pgd, S6, 'rod', 'strip'); D(pgd, S6, 'strip', 'beaker'); A(pgd, S6, 'strip', 'observe');
  if (!pgd.phenomenon(S6).some(p => p.uid === 'strip' && /4 条色素带/.test(p.text))) phenFails.push('pigment 4 bands phenomenon');
  if (!O(S6, 'strip').data.developed || !O(S6, 'mortar').data.grind) phenFails.push('pigment model data not updated');
  const pgr = pgd.result(S6); if (!pgr || !pgr.sum.includes('叶绿素a') || !pgr.sum.includes('叶绿素b')) phenFails.push('pigment result');
} catch (err) { phenFails.push('exception: ' + err.message); }
console.log('PHENOMENON ' + JSON.stringify({ fails: phenFails }));
if (phenFails.length) process.exitCode = 1;
const envFails = [], envSummary = {};
if (!ENV || typeof ENV.build !== 'function') envFails.push('LabBenchEnv missing');
else {
  for (const sub of ['chem', 'bio', 'phy']) for (const st of ENV.stations) {
    try {
      const r = ENV.build(sub, st);
      if (!r || !Array.isArray(r.items) || r.items.length < 30) throw new Error('too few env items');
      if (!r.bg || !r.lights || !r.fog || !Array.isArray(r.lights.dir) || !Array.isArray(r.lights.point)) throw new Error('bad scene');
      for (const it of r.items) {
        if (!it.mesh || !Array.isArray(it.pos) || !Array.isArray(it.color)) throw new Error('bad env item');
        if (it.pos.some(Number.isNaN)) throw new Error('NaN env pos');
      }
      envSummary[sub + '|' + st] = r.items.length;
    } catch (e) { envFails.push(sub + '|' + st + ': ' + e.message); }
  }
  const hood = ENV.build('chem', 'hood'), bench = ENV.build('chem', 'bench'), optics = ENV.build('phy', 'optics');
  if (hood.bg === bench.bg || hood.items.length === bench.items.length) envFails.push('chem hood should differ from bench');
  if (optics.bg !== '#161b22' || optics.fog.near >= bench.fog.near) envFails.push('optics should be dark scene');
  if (hood.lights === bench.lights) envFails.push('hood should have its own lights');
}
console.log('ENV ' + JSON.stringify({ scenes: Object.keys(envSummary).length, fails: envFails, sample: { 'chem|bench': envSummary['chem|bench'], 'chem|hood': envSummary['chem|hood'], 'phy|optics': envSummary['phy|optics'] } }));
if (envFails.length) process.exitCode = 1;
function newState(def) {
  const S = { objs: [], flags: {}, recorded: false, seq: 0, api: { memory: {} } };
  def.setup(S);
  return S;
}
const initFails = [];
for (const def of K.list.slice()) {
  let S;
  try {
    S = newState(def);
    for (const o of S.objs) {
      if (!M.get(o.model)) throw new Error('unknown model ' + o.model + ' for ' + o.uid);
    }
    if (!Array.isArray(def.steps) || !def.steps.length) throw new Error('no steps');
    for (const st of def.steps) if (typeof st.done !== 'function' || !st.text) throw new Error('bad step');
    const tgt = def.target(S);
    if (tgt && !K.obj(S, tgt)) throw new Error('target uid missing: ' + tgt);
    def.readouts(S); def.result(S); def.tag(S, S.objs[0]);
  } catch (e) { initFails.push(def.id + ': ' + e.message); }
}
function line(def, ctx) { try { return def[ctx]; } catch (e) { return null; } }
console.log('RECIPES ' + JSON.stringify({ count: K.list.length, ids: K.ids(), initFails }));
if (bad || initFails.length) process.exitCode = 1;

const annFails = [];
const annSubjects = { 化学: 0, 生物: 0, 物理: 0 };
let annSteps = 0;
if (!ANN) annFails.push('LabBenchAnnotations missing');
else {
  const seen = new Set();
  for (const def of K.list) {
    const a = ANN.get(def.id);
    if (!a) { annFails.push('missing ' + def.id); continue; }
    seen.add(def.id);
    if (!a.subject || !(a.subject in annSubjects)) annFails.push('subject ' + def.id);
    else annSubjects[a.subject]++;
    for (const key of ['core']) if (!String(a[key] || '').trim()) annFails.push('empty ' + key + ' ' + def.id);
    for (const key of ['examPoints', 'terms', 'calcs', 'answers']) if (!Array.isArray(a[key]) || !a[key].length) annFails.push('overview ' + key + ' ' + def.id);
    if (Array.isArray(a.terms)) for (const t of a.terms) if (!Array.isArray(t) || t.length < 2 || !String(t[0] || '').trim() || !String(t[1] || '').trim()) annFails.push('term pair ' + def.id);
    if (!Array.isArray(a.steps)) { annFails.push('steps missing ' + def.id); continue; }
    if (a.steps.length !== def.steps.length) annFails.push('step count ' + def.id + ' ' + a.steps.length + '/' + def.steps.length);
    annSteps += a.steps.length;
    a.steps.forEach((s, i) => {
      for (const key of ['notice', 'exam', 'term', 'answer', 'calc']) {
        if (!s || !String(s[key] || '').trim()) annFails.push('empty ' + key + ' ' + def.id + '#' + i);
      }
    });
    for (let i = 0; i < def.steps.length; i++) {
      const st = ANN.step(def.id, i);
      if (!st || !st.has || st.idx !== i || st.total !== def.steps.length || !st.notice || !st.exam || !st.term || !st.answer || !st.calc) annFails.push('step api ' + def.id + '#' + i);
    }
    const ov = ANN.overview(def.id);
    if (!ov || ov.subject !== a.subject || !ov.core || ov.examPoints.length !== a.examPoints.length || ov.terms.length !== a.terms.length || ov.calcs.length !== a.calcs.length || ov.answers.length !== a.answers.length) annFails.push('overview api ' + def.id);
    const plan = DPLAN && DPLAN[def.id];
    if (!plan || !plan.length) annFails.push('demo plan missing ' + def.id);
  }
  for (const id of ANN.ids()) if (!seen.has(id)) annFails.push('extra ' + id);
  if (ANN.countSteps() !== annSteps) annFails.push('countSteps ' + ANN.countSteps() + '/' + annSteps);
  const bogus = ANN.step('chem-bench-electro-pairs', 999);
  if (!bogus || bogus.has || bogus.total !== ANN.get('chem-bench-electro-pairs').steps.length) annFails.push('bogus step');
  const miss = ANN.step('no-such-recipe', 0);
  if (miss !== null) annFails.push('missing recipe step');
  if (ANN.overview('no-such-recipe') !== null) annFails.push('missing recipe overview');
  const htmlAnn = fs.readFileSync(path.join(__dirname, '..', '全真实验室.html'), 'utf8');
  const pAnn = htmlAnn.indexOf('bench/bench-annotations.js'), pWork = htmlAnn.indexOf('bench/bench-work.js');
  if (pAnn < 0 || pWork < 0 || pAnn > pWork) annFails.push('html script order');
  const cssAnn = fs.readFileSync(path.join(__dirname, 'bench-work.css'), 'utf8');
  for (const sel of ['.lbw-ann', '.lbw-ann-sec.warn', '.lbw-ann-sec.exam', '.lbw-ann-sec.term', '.lbw-ann-sec.ans', '.lbw-ann-sec.calc']) if (cssAnn.indexOf(sel) < 0) annFails.push('css missing ' + sel);
  const jsAnn = fs.readFileSync(path.join(__dirname, 'bench-work.js'), 'utf8');
  for (const token of ['lbwAnn', 'ann-toggle', 'ann-tab', 'syncAnnUi', 'annState()', 'lbwDemoAnn']) if (jsAnn.indexOf(token) < 0) annFails.push('work missing ' + token);
}
console.log('ANNOTATIONS ' + JSON.stringify({ recipes: ANN ? ANN.ids().length : 0, steps: annSteps, subjects: annSubjects, fails: annFails.slice(0, 12), count: annFails.length }));
if (annFails.length) process.exitCode = 1;

{
  const uxFails = [];
  const wJs = fs.readFileSync(path.join(__dirname, 'bench-work.js'), 'utf8');
  const wCss = fs.readFileSync(path.join(__dirname, 'bench-work.css'), 'utf8');
  for (const token of ['demoPrev', 'demoPrevReaction', 'uiObstacles', 'boxOverlap', 'placeFree', 'syncDemoTools', 'pauseDemoForOverlay', '演示中的结论不会写入你的实验记录本', '重播演示', '回到你自己的台面和视角继续']) {
    if (wJs.indexOf(token) < 0) uxFails.push('js missing ' + token);
  }
  const onDownSrc = (wJs.match(/function onDown[\s\S]*?\n  \}/) || [''])[0];
  if (!/V\.demo \? null : pickAt/.test(onDownSrc) || onDownSrc.indexOf('stopDemo') >= 0) uxFails.push('onDown demo rotate guard missing');
  if (!/function setPane[\s\S]{0,420}scrollTop = 0/.test(wJs)) uxFails.push('setPane scroll reset missing');
  for (const token of ['width: max-content', 'calc(100% - 314px)', 'calc(100% - 320px)', '.lbw.focus.demo-on.ann-on.pane-obj .lbw-toast', 'right: 686px', 'right: 650px', '.lbw.focus .lbw-demo.on { left: 334px; right: 82px; width: auto; }', '.lbw-ftools button:disabled']) {
    if (wCss.indexOf(token) < 0) uxFails.push('css missing ' + token);
  }
  console.log('ROUND44 ' + JSON.stringify({ fails: uxFails, count: uxFails.length }));
  if (uxFails.length) process.exitCode = 1;
}

function O(S, uid) { return K.obj(S, uid); }
function A(def, S, uid, id, now) { return def.act(S, O(S, uid), id, now == null ? 1000 : now); }
function D(def, S, srcUid, dstUid) { return def.drop(S, O(S, srcUid), O(S, dstUid)); }
function rec(def, S) { const r = def.result(S); if (!r) throw new Error('result null before record'); S.recorded = true; return r; }
function allDone(def, S) {
  const nd = def.steps.map((st, i) => st.done(S) ? null : i).filter(x => x !== null);
  if (nd.length) throw new Error('steps not done: ' + nd.join(','));
}
const solvers = {
  'chem-bench-mix': (def, S) => { A(def, S, 'b_hcl', 'pour'); A(def, S, 'b_naoh', 'pour'); A(def, S, 'rod', 'stir'); const r = rec(def, S); if (!r.exp.includes('中和')) throw new Error('wrong reaction ' + r.exp); },
  'chem-hood-mix': (def, S) => { A(def, S, 'b_naclo', 'pour'); A(def, S, 'b_hcl', 'pour'); A(def, S, 'rod', 'stir'); const r = rec(def, S); if (!r.exp.includes('次氯酸盐')) throw new Error('wrong reaction ' + r.exp); },
  'chem-bench-electro': (def, S) => { A(def, S, 'b_h2so4', 'pour'); A(def, S, 'el_zn', 'insert'); A(def, S, 'el_cu', 'insert'); A(def, S, 'galvo', 'connect'); const r = rec(def, S); if (!r.ok) throw new Error('electro should deflect'); },
  'chem-bench-electro-pairs': (def, S) => {
    const act = (uid, id, now, label) => { const r = A(def, S, uid, id, now); if (!r) throw new Error(label + ' returned null'); return r; };
    const drop = (src, dst, tone, label) => { const r = D(def, S, src, dst); if (!r || !r.handled || (tone && r.tone !== tone)) throw new Error(label + ' failed ' + (r && r.tone) + ' ' + (r && r.msg)); return r; };
    if (O(S, 'el_c').data.kind !== 'graphite' || O(S, 'el_c').data.metal !== 'c' || K.byModel(S, 'electrodeStrip').length !== 4) throw new Error('electro-pairs layout wrong');
    const rn1 = D(def, S, 'el_zn', 'beaker');
    if (!rn1 || rn1.handled || rn1.tone !== 'warn' || O(S, 'el_zn').data.in) throw new Error('N1 insert without acid should warn');
    const rn2 = act('galvo', 'connect', 1000, 'connect hollow');
    if (rn2.tone !== 'warn' || S.flags.connected) throw new Error('N2 connect without electrodes should warn');
    drop('b_h2so4', 'beaker', 'ok', 'pour acid');
    if (!S.flags.solution || O(S, 'beaker').data.contents.join() !== 'h2so4' || O(S, 'beaker').data.level !== 0.55) throw new Error('acid state wrong');
    drop('el_zn', 'beaker', '', 'zn insert');
    const rn3 = act('galvo', 'connect', 1000, 'connect one');
    if (rn3.tone !== 'warn' || S.flags.connected) throw new Error('N2 single electrode connect should warn');
    drop('el_cu', 'beaker', '', 'cu insert');
    let t = 20000;
    const doConnect = (angle, key) => {
      const r = act('galvo', 'connect', t, 'connect ' + key);
      const g = O(S, 'galvo').data;
      if (r.tone === 'warn' || r.tone === 'bad' || !S.flags.connected || g.needle !== angle || S.flags.current.key !== key) throw new Error('connect ' + key + ' wrong tone=' + r.tone + ' msg=' + r.msg + ' needle=' + g.needle);
      return r;
    };
    const doRecord = (count, key) => {
      const early = act('galvo', 'record', t, 'record too early');
      if (early.tone !== 'warn' || S.flags.trialResults.length !== count - 1) throw new Error('record before pointer stable should warn ' + key);
      t += 1600;
      const r = act('galvo', 'record', t, 'record ' + key);
      if (r.tone !== 'ok' || S.flags.trialResults.length !== count || S.flags.connected || S.flags.current || S.flags.trialResults[count - 1].key !== key) throw new Error('record ' + key + ' wrong ' + r.msg);
      return r;
    };
    doConnect(36, 'zn-cu');
    if (!O(S, 'el_zn').data.anodeDissolve || !O(S, 'el_cu').data.bubbles || O(S, 'el_zn').data.bubbles || O(S, 'el_cu').data.anodeDissolve) throw new Error('Zn-Cu electrode effects wrong');
    const ph1 = def.phenomenon(S);
    if (!ph1.some(p => p.uid === 'galvo' && /36°/.test(p.text)) || !ph1.some(p => p.uid === 'el_zn' && /Zn 片逐渐溶解/.test(p.text)) || !ph1.some(p => p.uid === 'el_cu' && /气泡/.test(p.text))) throw new Error('Zn-Cu phenomena wrong');
    const rTakeOn = act('el_cu', 'takeOut', t, 'takeOut while connected');
    if (rTakeOn.tone !== 'warn' || !O(S, 'el_cu').data.in) throw new Error('N5 takeOut before record should warn');
    const rInsOn = act('el_fe', 'insert', t, 'third insert');
    if (rInsOn.tone !== 'warn' || O(S, 'el_fe').data.in) throw new Error('N3 third electrode should be rejected');
    doRecord(1, 'zn-cu');
    if (O(S, 'galvo').data.needle !== 36 || def.result(S) != null) throw new Error('after record needle or result wrong');
    if (!act('el_cu', 'takeOut', t + 100, 'takeOut cu').tone && O(S, 'el_cu').data.in) throw new Error('Cu takeOut failed');
    if (O(S, 'el_zn').data.anodeDissolve || O(S, 'el_cu').data.bubbles || O(S, 'galvo').data.needle !== 0) throw new Error('takeOut should reset effects and needle');
    drop('el_c', 'beaker', '', 'graphite insert');
    if (!O(S, 'el_c').data.in || O(S, 'el_c').x <= O(S, 'el_zn').x) throw new Error('Zn-C layout wrong');
    doConnect(32, 'zn-c');
    if (!O(S, 'el_zn').data.anodeDissolve || !O(S, 'el_c').data.bubbles || O(S, 'el_c').data.anodeDissolve) throw new Error('Zn-C electrode effects wrong');
    if (!def.phenomenon(S).some(p => p.uid === 'el_c' && /石墨棒表面产生气泡/.test(p.text))) throw new Error('Zn-C graphite bubbles phenomenon missing');
    doRecord(2, 'zn-c');
    act('el_zn', 'takeOut', t + 100, 'takeOut zn');
    act('el_c', 'takeOut', t + 200, 'takeOut graphite');
    drop('el_cu', 'beaker', '', 'cu back'); drop('el_c', 'beaker', '', 'graphite back');
    const rNeg = doConnect(0, 'cu-c');
    if (S.flags.current.ok || rNeg.tone === 'bad' || O(S, 'el_cu').data.bubbles || O(S, 'el_c').data.bubbles || O(S, 'el_cu').data.anodeDissolve) throw new Error('Cu-C negative row wrong');
    if (!def.phenomenon(S).some(p => p.uid === 'galvo' && /不偏转/.test(p.text)) || !def.phenomenon(S).some(p => p.uid === 'el_c' && /无明显变化/.test(p.text))) throw new Error('Cu-C negative phenomena missing');
    doRecord(3, 'cu-c');
    const rRecordedAgain = act('galvo', 'connect', t + 50, 'reconnect recorded pair');
    if (rRecordedAgain.tone !== 'warn') throw new Error('reconnect recorded pair should warn');
    act('el_cu', 'takeOut', t + 100, 'takeOut cu 2'); act('el_c', 'takeOut', t + 200, 'takeOut graphite 2');
    drop('el_fe', 'beaker', '', 'fe insert'); drop('el_cu', 'beaker', '', 'cu insert 2');
    doConnect(20, 'fe-cu');
    if (!O(S, 'el_fe').data.anodeDissolve || !O(S, 'el_cu').data.bubbles) throw new Error('Fe-Cu electrode effects wrong');
    doRecord(4, 'fe-cu');
    const rTakeBeforeRecord = act('el_fe', 'takeOut', t + 50, 'takeOut after record');
    if (rTakeBeforeRecord.tone === 'warn' || O(S, 'el_fe').data.in) throw new Error('takeOut after record should work');
    const r = rec(def, S);
    if (!r.ok || r.lines.length !== 5 || !r.title.includes('HX-LAB-6') || !r.exp.includes('原电池电极组合对比') || !r.sum.includes('36°') || !r.sum.includes('32°') || !r.sum.includes('20°') || !r.sum.includes('Cu–C 不偏转') || !r.sum.includes('电子由负极')) throw new Error('electro-pairs result wrong ' + r.sum);
    const rd = def.readouts(S);
    if (!rd.some(x => x.label === 'Zn–Cu' && /36°/.test(x.value)) || !rd.some(x => x.label === 'Fe–Cu' && /20°/.test(x.value)) || !rd.some(x => x.label === '已记录' && x.value === '4 / 4')) throw new Error('electro-pairs matrix readouts wrong');
  },
  'chem-halogen-displacement': (def, S) => {
    if (O(S, 't1').data.liquidColor.join() !== '216,232,236' || O(S, 't1').data.extract) throw new Error('halogen initial state wrong');
    const warnDrop = (src, dst, label) => { const r = D(def, S, src, dst); if (!r || r.tone !== 'warn' || r.handled) throw new Error(label + ' should warn'); };
    warnDrop('b_cl2', 't2', 'cl2 to t2 before t1 extract');
    warnDrop('b_br2', 't1', 'br2 to t1');
    warnDrop('b_cl2', 't3', 'cl2 to t3');
    warnDrop('b_ccl4', 't1', 'ccl4 before cl2');
    if (O(S, 't1').data.extract) throw new Error('ccl4 before cl2 should not extract');
    const run = (uid, id, label) => { const r = A(def, S, uid, id); if (!r || r.tone !== 'ok') throw new Error(label + ' failed ' + (r && r.msg)); return r; };
    run('b_cl2', 'to-t1', 'cl2 to t1');
    if (!S.flags.t1cl || O(S, 't1').data.liquidColor.join() !== '232,160,58' || O(S, 't1').data.swirlAt == null) throw new Error('t1 water color/swirl wrong');
    if (O(S, 'b_cl2').data.dripAt == null || O(S, 'b_cl2').data.dripCount !== 2 || O(S, 'b_cl2').data.level >= 0.78) throw new Error('cl2 drip animation/level wrong');
    run('b_ccl4', 'to-t1', 'ccl4 to t1');
    if (!S.flags.t1ccl || O(S, 't1').data.extract !== true || O(S, 't1').data.extractColor.join() !== '194,68,32' || O(S, 't1').data.extractAt == null || O(S, 't1').data.liquidColor.join() !== '236,236,220') throw new Error('t1 extract state wrong');
    run('b_cl2', 'to-t2', 'cl2 to t2');
    if (!S.flags.t2cl || O(S, 't2').data.liquidColor.join() !== '190,128,48') throw new Error('t2 water color wrong');
    run('b_ccl4', 'to-t2', 'ccl4 to t2');
    if (!S.flags.t2ccl || O(S, 't2').data.extractColor.join() !== '104,38,130') throw new Error('t2 extract color wrong');
    run('b_br2', 'to-t3', 'br2 to t3');
    if (!S.flags.t3br || O(S, 't3').data.liquidColor.join() !== '190,126,44' || O(S, 'b_br2').data.level >= 0.74) throw new Error('t3 water color/br2 level wrong');
    run('b_ccl4', 'to-t3', 'ccl4 to t3');
    if (!S.flags.t3ccl || O(S, 't3').data.extractColor.join() !== '104,40,134') throw new Error('t3 extract color wrong');
    const ph = def.phenomenon(S);
    if (!ph.some(p => p.uid === 't1' && /下层橙红/.test(p.text)) || !ph.some(p => p.uid === 't2' && /下层紫红/.test(p.text)) || !ph.some(p => p.uid === 'rack' && /Cl₂ ＞ Br₂ ＞ I₂/.test(p.text))) throw new Error('halogen phenomena wrong');
    const r = rec(def, S);
    if (!r.ok || r.lines.length !== 5 || !r.title.includes('置换') || !r.sum.includes('Cl₂＞Br₂＞I₂') || !r.sum.includes('下层橙红') || !r.sum.includes('下层紫红') || !r.sum.includes('有机废液桶')) throw new Error('halogen result wrong ' + r.sum);
    const rd = def.readouts(S);
    if (!rd.some(x => /①/.test(x.label) && /橙红/.test(x.value)) || !rd.some(x => /②/.test(x.label) && /紫红/.test(x.value)) || !rd.some(x => /③/.test(x.label) && /紫红/.test(x.value)) || !rd.some(x => /氧化性/.test(x.label) && /Cl₂ ＞ Br₂ ＞ I₂/.test(x.value))) throw new Error('halogen readouts wrong');
  },
  'chem-bench-plating': (def, S) => { A(def, S, 'b_cuso4', 'pour'); A(def, S, 'el_nail', 'insert'); A(def, S, 'el_cu', 'insert'); A(def, S, 'power', 'toggle'); const r = rec(def, S); if (!r.ok) throw new Error('plating should ok'); },
  'chem-bench-electrolysis': (def, S) => { A(def, S, 'b_cucl2', 'pour'); const am0 = O(S, 'ammeter'); if (!am0 || am0.model !== 'meterBox' || am0.data.kind !== 'A' || am0.data.angle !== 0) throw new Error('ammeter initial state wrong'); if (!def.readouts(S).some(x => /电流表/.test(x.label) && /0\.00 A/.test(x.value))) throw new Error('ammeter readout missing'); const r1 = A(def, S, 'el_pos', 'insert'), r2 = A(def, S, 'el_neg', 'insert'); if (!r1 || r1.tone !== 'ok' || !r2 || r2.tone !== 'ok' || !O(S, 'el_pos').data.in || !O(S, 'el_neg').data.in) throw new Error('electrode insert failed'); if (O(S, 'beaker').data.liquidColor.join() !== '58,142,178') throw new Error('CuCl2 color wrong'); A(def, S, 'power', 'toggle'); if (!O(S, 'power').data.on || !O(S, 'el_pos').data.bubbles || !O(S, 'el_neg').data.coated || O(S, 'beaker').data.liquidColor[0] !== 198) throw new Error('electrolysis power failed'); if (O(S, 'ammeter').data.angle !== 32 || !def.readouts(S).some(x => /电流表/.test(x.label) && x.value === '0.32 A')) throw new Error('ammeter running readout wrong'); if (def.result(S) != null) throw new Error('result should wait for power off'); const rTakeOn = A(def, S, 'el_neg', 'takeOut'); if (!rTakeOn || rTakeOn.tone !== 'warn' || !O(S, 'el_neg').data.in) throw new Error('takeOut while power on should reject'); const rInsOn = A(def, S, 'el_pos', 'insert'); if (!rInsOn || rInsOn.tone !== 'warn') throw new Error('insert while power on should reject'); const rp = D(def, S, 'paper', 'el_pos'); if (!rp || !rp.handled || !O(S, 'paper').data.blue || !S.flags.tested || O(S, 'paper').x >= O(S, 'el_pos').x) throw new Error('test paper failed ' + (rp && rp.msg)); if (!def.phenomenon(S).some(p => p.uid === 'el_pos' && /Cl₂/.test(p.text)) || !def.phenomenon(S).some(p => p.uid === 'paper' && /变蓝/.test(p.text)) || !def.phenomenon(S).some(p => p.uid === 'ammeter' && /0\.32 A/.test(p.text))) throw new Error('electrolysis phenomena missing'); const off = A(def, S, 'power', 'toggle'); if (!off || off.tone !== 'ok' || O(S, 'power').data.on || O(S, 'ammeter').data.angle !== 0 || O(S, 'el_neg').data.coated !== true || O(S, 'el_pos').data.bubbles !== false) throw new Error('power off observe state wrong'); if (!S.flags.tested || !def.steps[4].done(S)) throw new Error('power off step not done'); if (!def.readouts(S).some(x => /电流表/.test(x.label) && /0\.00 A/.test(x.value))) throw new Error('ammeter off readout wrong'); if (!def.phenomenon(S).some(p => p.uid === 'ammeter' && /回零/.test(p.text))) throw new Error('ammeter off phenomenon missing'); const r = rec(def, S); if (!r.sum.includes('CuCl₂') || !r.sum.includes('Cu + Cl₂↑') || !r.sum.includes('淀粉碘化钾') || !r.sum.includes('0.32 A')) throw new Error('electrolysis result wrong ' + r.sum); },
  'chem-bench-waterbath': (def, S) => { for (let i = 0; i < 5; i++) A(def, S, 'bath', 'temp'); if (O(S, 'bath').data.temp !== 37) throw new Error('temp not 37: ' + O(S, 'bath').data.temp); A(def, S, 'bath', 'run'); D(def, S, 'iodine', 'bath'); const r = rec(def, S); if (!r.ok) throw new Error('37C should not turn blue'); },
  'chem-hood-ester': (def, S) => { A(def, S, 'b_ethanol', 'add'); A(def, S, 'chips', 'add'); A(def, S, 'b_h2so4', 'add'); A(def, S, 'b_ch3cooh', 'add'); A(def, S, 'delivery', 'up'); A(def, S, 'lamp', 'heat'); if (O(S, 'lamp').x !== O(S, 'tripod').x || O(S, 'lamp').z !== O(S, 'tripod').z) throw new Error('lamp moved after lighting'); const early = A(def, S, 'lamp', 'snuff'); if (!early || early.tone !== 'warn') throw new Error('snuff before removing tube should warn'); A(def, S, 'delivery', 'remove'); const sn = A(def, S, 'lamp', 'snuff'); if (!sn || sn.tone !== 'ok') throw new Error('snuff after removing tube should ok'); const fn = A(def, S, 'receiver', 'fanSmell'); if (!fn || fn.tone !== 'ok' || !S.flags.fanned) throw new Error('fanSmell should ok'); rec(def, S); if (!O(S, 'receiver').data.oil) throw new Error('no oil layer'); },
  'chem-instrument-ph': (def, S) => { A(def, S, 'b_hcl', 'pour'); A(def, S, 'electrode', 'toBuffer'); A(def, S, 'meter', 'calibrate'); A(def, S, 'electrode', 'rinse'); A(def, S, 'electrode', 'toSample'); const r = rec(def, S); if (!r.sum.includes('1.00')) throw new Error('ph wrong ' + r.sum); },
  'chem-instrument-balance': (def, S) => { A(def, S, 'bal', 'level'); A(def, S, 'paper', 'put'); A(def, S, 'bal', 'tare'); A(def, S, 'dish_nacl', 'take'); const r = rec(def, S); if (!r.sum.includes('2.35')) throw new Error('mass wrong'); },
  'chem-instrument-volflask': (def, S) => { A(def, S, 'bal', 'level'); A(def, S, 'paper', 'put'); A(def, S, 'bal', 'tare'); A(def, S, 'nacl', 'take'); D(def, S, 'paper', 'beaker'); A(def, S, 'wash', 'addWater'); A(def, S, 'rod', 'stir'); A(def, S, 'beaker', 'pour'); A(def, S, 'wash', 'washFlask'); A(def, S, 'wash', 'washFlask'); A(def, S, 'dropper', 'drip'); A(def, S, 'flask', 'swirl'); const r = rec(def, S); if (!r.sum.includes('1.00 mol/L') || !r.sum.includes('5.85')) throw new Error('volflask result wrong'); },
  'bio-micro-plasmolysis': (def, S) => { D(def, S, 'mslide', 'micro'); A(def, S, 'micro', 'light'); A(def, S, 'micro', 'coarseUp'); A(def, S, 'micro', 'coarseUp'); A(def, S, 'micro', 'coarseUp'); A(def, S, 'micro', 'toHigh'); A(def, S, 'micro', 'fineUp'); A(def, S, 'micro', 'fineUp'); D(def, S, 'sucrose', 'micro'); D(def, S, 'absorb', 'micro'); D(def, S, 'water', 'micro'); D(def, S, 'absorb', 'micro'); const r = rec(def, S); if (!r.sum.includes('半透膜') || !r.sum.includes('复原')) throw new Error('plasmolysis result wrong');
    const grad = { addColorStop() { } }; const ctx = new Proxy({}, { get(t, k) { if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => grad; if (k === 'measureText') return () => ({ width: 10 }); return () => { }; }, set() { return true; } });
    def.inset(ctx, 320, 210, S); if (!/质壁分离复原/.test(def.insetLabel(S))) throw new Error('plasmolysis inset label wrong'); },
  'bio-prep-slide': (def, S) => { D(def, S, 'dropper_iodine', 'slide'); D(def, S, 'sample_onion', 'slide'); A(def, S, 'slide', 'flatten'); A(def, S, 'slide', 'cover'); rec(def, S); },
  'bio-prep-pcr': (def, S) => { D(def, S, 'ptube', 'pcr'); A(def, S, 'pcr', 'cycles'); A(def, S, 'pcr', 'run', 1000); const t = def.tick(S, 5000); if (!t) throw new Error('pcr tick no finish'); rec(def, S); },
  'bio-prep-gel': (def, S) => { D(def, S, 'gtube_prod', 'gel'); D(def, S, 'gtube_marker', 'gel'); A(def, S, 'gel', 'voltage'); A(def, S, 'gel', 'time'); A(def, S, 'gel', 'run', 1000); const t = def.tick(S, 5000); if (!t) throw new Error('gel tick no finish'); rec(def, S); },
  'bio-micro': (def, S) => { D(def, S, 'mslide', 'micro'); A(def, S, 'micro', 'light'); A(def, S, 'micro', 'coarseUp'); A(def, S, 'micro', 'coarseUp'); A(def, S, 'micro', 'coarseUp'); A(def, S, 'micro', 'toHigh'); A(def, S, 'micro', 'fineUp'); rec(def, S);
    const grad = { addColorStop() { } }; const ctx = new Proxy({}, { get(t, k) { if (k === 'createRadialGradient' || k === 'createLinearGradient') return () => grad; if (k === 'measureText') return () => ({ width: 10 }); return () => { }; }, set() { return true; } });
    def.inset(ctx, 320, 210, S); },
  'bio-culture': (def, S) => { A(def, S, 'spray', 'spray'); A(def, S, 'lamp', 'ignite'); D(def, S, 'loop', 'lamp'); D(def, S, 'loop', 'broth'); D(def, S, 'loop', 'dish'); D(def, S, 'dish', 'inc'); const r = rec(def, S); if (!r.sum.includes('18')) throw new Error('colony count wrong'); },
  'bio-wash-autoclave': (def, S) => { D(def, S, 'wdish', 'auto'); A(def, S, 'auto', 'close'); A(def, S, 'auto', 'set'); A(def, S, 'auto', 'start', 1000); const t = def.tick(S, 5000); if (!t) throw new Error('autoclave tick no finish'); A(def, S, 'auto', 'open'); rec(def, S); },
  'phy-mech': (def, S) => { A(def, S, 'track', 'level'); A(def, S, 'track', 'tilt'); A(def, S, 'track', 'dist'); A(def, S, 'track', 'release', 1000); const t = def.tick(S, 3000); if (!t) throw new Error('mech tick no finish'); rec(def, S); },
  'phy-elec': (def, S) => { A(def, S, 'ps', 'u'); A(def, S, 'rb', 'r'); A(def, S, 'sw', 'toggle'); const r = rec(def, S); if (!r.sum.includes('0.27')) throw new Error('I wrong ' + r.sum); },
  'phy-optics-double': (def, S) => { A(def, S, 'laser', 'toggle'); A(def, S, 'laser', 'lambda'); A(def, S, 'slit', 'd'); A(def, S, 'screen', 'L'); const r = rec(def, S); if (!r.sum.includes('1.773')) throw new Error('dy wrong ' + r.sum); },
  'phy-optics-malus': (def, S) => { A(def, S, 'laser', 'toggle'); A(def, S, 'p2', 'rot'); const r = rec(def, S); if (!r.sum.includes('0.000')) throw new Error('malus wrong ' + r.sum); },
  'phy-optics-michelson': (def, S) => { A(def, S, 'laser', 'toggle'); A(def, S, 'mmir', 'fine'); A(def, S, 'mmir', 'coarse'); const r = rec(def, S); if (!r.sum.includes('19.0')) throw new Error('N wrong ' + r.sum); },
  'phy-thermal': (def, S) => { D(def, S, 'cold', 'cal'); D(def, S, 'hot', 'cal'); A(def, S, 'cal', 'stir'); const r = rec(def, S); if (!r.sum.includes('50.0')) throw new Error('T wrong ' + r.sum); },
  'phy-modern': (def, S) => { A(def, S, 'src', 'toggle'); A(def, S, 'src', 'up'); A(def, S, 'tube', 'metal'); const r = rec(def, S); if (!r.ok || !r.sum.includes('0.66')) throw new Error('modern wrong ' + r.sum); },
  'chem-bench-equilibrium': (def, S) => { const r1 = D(def, S, 'b_fecl3', 't2'), r2 = D(def, S, 'b_kscn', 't3'), r3 = D(def, S, 'b_naoh', 't1'); if (!r1.handled || !r2.handled || !r3.handled) throw new Error('equil drop not handled'); const r = rec(def, S); if (!r.sum.includes('勒夏特列') || !O(S, 't1').data.precip) throw new Error('equil result wrong'); },
  'phy-mech-spring': (def, S) => { const r0 = A(def, S, 'spring', 'zero'); if (!S.flags.zeroed) throw new Error('zero failed ' + (r0 && r0.msg)); for (let i = 0; i < 4; i++) { const d = D(def, S, 'weights', 'spring'); if (!d || !d.handled) throw new Error('hang ' + i + ' failed'); } if (O(S, 'spring').data.load !== 4) throw new Error('load not 4'); const r = rec(def, S); if (!r.sum.includes('24.5')) throw new Error('spring k wrong ' + r.sum); },
  'chem-bench-titration': (def, S) => { const r0 = D(def, S, 'flask', 'stand'); if (!r0 || !r0.handled) throw new Error('flask place failed'); A(def, S, 'burette', 'check'); A(def, S, 'burette', 'zero'); const r1 = D(def, S, 'phenol', 'flask'); if (!r1 || !r1.handled) throw new Error('phenol drop failed'); A(def, S, 'burette', 'fast'); for (let i = 0; i < 4; i++) A(def, S, 'burette', 'slow'); const rh = A(def, S, 'burette', 'half'); if (!S.flags.endpoint || O(S, 'burette').data.reading !== 20.04) throw new Error('endpoint failed ' + (rh && rh.msg)); const r = rec(def, S); if (!r.sum.includes('0.1002') || !r.sum.includes('+0.2%')) throw new Error('titration result wrong ' + r.sum); },
  'bio-prep-catalase': (def, S) => { const r0 = D(def, S, 't2', 'bath'); if (!r0 || !r0.handled || !O(S, 't2').hidden || !O(S, 'bath').data.running) throw new Error('t2 bath failed'); if (O(S, 'bath').data.noTubes || O(S, 'bath').data.tubeCount !== 1) throw new Error('catalase bath should show exactly 1 tube'); A(def, S, 't1', 'observe'); D(def, S, 'fe', 't3'); D(def, S, 'liver', 't4'); if (!O(S, 't3').data.gas || !O(S, 't4').data.gas) throw new Error('catalase gas not set'); const r = rec(def, S); if (!r.sum.includes('高效性')) throw new Error('catalase result wrong ' + r.sum); },
  'chem-bench-iron': (def, S) => { A(def, S, 'b_fecl3', 'to-t1'); A(def, S, 'b_fecl3', 'to-t2'); A(def, S, 'b_feso4', 'to-t3'); A(def, S, 'b_feso4', 'to-t4'); const r1 = A(def, S, 'b_kscn', 'to-t1'); if (!O(S, 't1').data.liquidColor.join().startsWith('176')) throw new Error('t1 red fail ' + (r1 && r1.msg)); A(def, S, 'b_naoh', 'to-t2'); A(def, S, 'b_naoh', 'to-t3'); const r2 = A(def, S, 't3', 'observe'); if (S.flags.ox3 !== 1) throw new Error('t3 stage1 fail ' + (r2 && r2.msg)); A(def, S, 't3', 'observe'); if (S.flags.ox3 !== 2 || O(S, 't3').data.precip.join() !== '148,72,44') throw new Error('t3 brown fail'); A(def, S, 'b_kscn', 'to-t4'); if (!S.flags.kscn4 || S.flags.red4) throw new Error('t4 kscn should not red'); A(def, S, 'b_cl2', 'to-t4'); if (!S.flags.red4) throw new Error('t4 cl2 fail'); const r = rec(def, S); if (!r.sum.includes('Fe(OH)₂') || !r.sum.includes('血红色') || !r.sum.includes('灰绿')) throw new Error('iron result wrong ' + r.sum); },
  'chem-iron-conversion': (def, S) => {
    const run = (src, dst, label) => { const r = D(def, S, src, dst); if (!r || !r.handled || r.tone !== 'ok') throw new Error(label + ' failed ' + (r && r.msg)); return r; };
    run('ironWire', 't1', 'iron wire to t1');
    if (!S.flags.wire || !O(S, 'ironWire').hidden || O(S, 't1').data.metal !== 'fe' || O(S, 't1').data.metalCoatedAt == null || O(S, 't1').data.liquidColor.join() !== '150,198,170') throw new Error('t1 iron conversion state wrong');
    run('copperPieces', 't2', 'copper to t2');
    if (!S.flags.copper || !O(S, 'copperPieces').hidden || O(S, 't2').data.metal !== 'cu' || O(S, 't2').data.metalDissolveAt == null || O(S, 't2').data.liquidColor.join() !== '66,152,140') throw new Error('t2 copper conversion state wrong');
    run('b_fecl3', 't3', 'FeCl3 to t3');
    if (!S.flags.t3Fe || O(S, 't3').data.liquidColor.join() !== '232,198,86') throw new Error('t3 FeCl3 state wrong');
    run('b_ki', 't3', 'KI to t3');
    if (!S.flags.t3Ki || O(S, 't3').data.liquidColor.join() !== '188,146,62') throw new Error('t3 KI state wrong');
    run('b_starch', 't3', 'starch to t3');
    if (!S.flags.t3Starch || !O(S, 't3').data.iodine || O(S, 't3').data.iodineAt == null || O(S, 't3').data.liquidColor.join() !== '42,58,160' || O(S, 'b_starch').data.dripAt == null) throw new Error('t3 starch state wrong');
    run('zincGranules', 't4', 'zinc to t4');
    if (!S.flags.zinc || !O(S, 'zincGranules').hidden || O(S, 't4').data.metal !== 'zn' || O(S, 't4').data.metalDissolveAt == null || O(S, 't4').data.liquidColor.join() !== '204,226,214') throw new Error('t4 zinc state wrong');
    run('b_feso4', 't5', 'FeSO4 to t5');
    if (!S.flags.t5Feso4 || O(S, 't5').data.liquidColor.join() !== '232,220,188') throw new Error('t5 FeSO4 state wrong');
    run('b_kscn', 't5', 'KSCN to t5');
    if (!S.flags.t5Kscn || O(S, 't5').data.liquidColor.join() !== '176,28,22') throw new Error('t5 KSCN state wrong');
    const ph = def.phenomenon(S);
    if (!ph.some(p => p.uid === 't1' && /红色铜/.test(p.text)) || !ph.some(p => p.uid === 't2' && /蓝绿色/.test(p.text)) || !ph.some(p => p.uid === 't3' && /深蓝/.test(p.text)) || !ph.some(p => p.uid === 't4' && /锌粒溶解/.test(p.text)) || !ph.some(p => p.uid === 't5' && /血红色/.test(p.text)) || !ph.some(p => p.uid === 'rack' && /五组转化完成/.test(p.text))) throw new Error('iron conversion phenomena missing');
    const r = rec(def, S);
    if (!r.ok || !r.sum.includes('血红色') || !r.sum.includes('Fe+Cu²⁺=Fe²⁺+Cu') || !r.sum.includes('2Fe³⁺+2I⁻=2Fe²⁺+I₂') || !r.sum.includes('Zn+Fe²⁺=Zn²⁺+Fe') || !r.sum.includes('5Fe²⁺+MnO₄⁻+8H⁺=5Fe³⁺+Mn²⁺+4H₂O') || !r.sum.includes('Zn＞Fe＞Cu＞Fe²⁺') || !r.sum.includes('MnO₄⁻(H⁺)＞Cl₂＞Fe³⁺＞Cu²⁺＞Fe²⁺')) throw new Error('iron conversion result wrong ' + r.sum);
  },
  'chem-sugar': (def, S) => {
    const run = (src, dst, label) => { const r = D(def, S, src, dst); if (!r || !r.handled || r.tone !== 'ok') throw new Error(label + ' failed ' + (r && r.msg)); return r; };
    const act = (uid, id, label) => { const r = A(def, S, uid, id); if (!r || r.tone === 'warn' || r.tone === 'bad') throw new Error(label + ' failed ' + (r && r.msg)); return r; };
    run('b_iodine', 'dish', 'iodine to starch dish');
    if (!S.flags.dishIodine || !O(S, 'dish').data.iodine || O(S, 'dish').data.liquidColor.join() !== '22,40,114' || O(S, 'b_iodine').data.dripAt == null) throw new Error('dish iodine state wrong');
    run('b_h2so4', 't1', 'acid t1'); run('b_h2so4', 't5', 'acid t5');
    if (!S.flags.t1Acid || !S.flags.t5Acid || O(S, 't1').data.liquidColor.join() !== '242,236,214' || O(S, 't5').data.liquidColor.join() !== '242,236,214') throw new Error('acidification state wrong');
    run('t1', 'bath', 't1 into bath'); run('t5', 'bath', 't5 into bath');
    if (!S.flags.t1Bath || !S.flags.t5Bath || !O(S, 't1').hidden || O(S, 'bath').data.tubeCount !== 2 || O(S, 'bath').data.noTubes) throw new Error('hydrolysis bath load wrong');
    act('bath', 'hydrolyze', 'hydrolyze');
    if (!S.flags.hydrolyzed || !O(S, 't1').data.hydrolyzed || !O(S, 't5').data.hydrolyzed || O(S, 't1').data.liquidColor.join() !== '242,235,206' || O(S, 'bath').data.tubeSlots.length !== 2 || O(S, 'bath').data.tubeSlots.some(s => s.color.join() !== '242,235,206')) throw new Error('hydrolysis state wrong');
    act('bath', 'takeOut', 'take out cooled');
    if (!S.flags.cooled || S.flags.t1Bath || O(S, 't1').hidden || O(S, 'bath').data.tubeCount !== 0) throw new Error('cooled takeout wrong ' + JSON.stringify({ cooled: S.flags.cooled, t1Bath: S.flags.t1Bath, hidden: O(S, 't1').hidden }));
    run('b_iodine', 't1', 'iodine t1 hydrolyzed');
    if (!S.flags.t1Iodine || O(S, 't1').data.iodine || O(S, 't1').data.liquidColor.join() !== '240,232,198') throw new Error('t1 iodine state wrong');
    run('b_naoh', 't1', 'neutralize t1'); run('b_cuoh2', 't1', 'CuOH2 t1');
    if (!S.flags.t1Neutral || !S.flags.t1Cu || O(S, 't1').data.liquidColor.join() !== '92,164,222' || !O(S, 't1').data.turbid) throw new Error('t1 CuOH2 state wrong');
    run('b_cuoh2', 't3', 'CuOH2 t3'); run('b_cuoh2', 't4', 'CuOH2 t4');
    if (!S.flags.t3Cu || !S.flags.t4Cu || !O(S, 't3').data.turbid || !O(S, 't4').data.turbid) throw new Error('t3/t4 CuOH2 state wrong');
    run('t1', 'bath', 't1 brick bath'); run('t3', 'bath', 't3 brick bath'); run('t4', 'bath', 't4 brick bath');
    if (O(S, 'bath').data.tubeCount !== 3) throw new Error('brick bath tube count wrong');
    act('bath', 'brickHeat', 'brick heat');
    if (!S.flags.brickHeated || O(S, 't1').data.precipKind !== 'brick' || O(S, 't3').data.precip.join() !== '190,74,42' || O(S, 't4').data.precip) throw new Error('brick heat tube state wrong');
    if (O(S, 'bath').data.tubeSlots.length !== 3 || !O(S, 'bath').data.tubeSlots[0].precip || !O(S, 'bath').data.tubeSlots[1].precip || O(S, 'bath').data.tubeSlots[2].precip) throw new Error('brick bath slots wrong');
    act('bath', 'takeOut', 'take out brick');
    if (!S.flags.brickTaken || O(S, 't1').hidden || O(S, 't4').hidden) throw new Error('brick takeout wrong');
    run('b_agnh3', 't2', 'Ag t2'); run('b_naoh', 't5', 'neutralize t5'); run('b_agnh3', 't5', 'Ag t5');
    if (!S.flags.t2Ag || !S.flags.t5Neutral || !S.flags.t5Ag) throw new Error('silver prep state wrong');
    act('bath', 'temp65', 'temp 65');
    if (Number(O(S, 'bath').data.temp) !== 65) throw new Error('bath temp 65 wrong');
    run('t2', 'bath', 't2 silver bath'); run('t5', 'bath', 't5 silver bath');
    if (!S.flags.silverIn || O(S, 'bath').data.tubeCount !== 2) throw new Error('silver bath load wrong');
    act('bath', 'silverHeat', 'silver heat');
    if (!S.flags.silverHeated || !O(S, 't2').data.silver || !O(S, 't5').data.silver || O(S, 't2').data.silverAt == null || !O(S, 'bath').data.tubeSlots[0].silver) throw new Error('silver heat state wrong');
    act('bath', 'takeOut', 'take out silver');
    if (!S.flags.silverTaken || O(S, 't2').hidden) throw new Error('silver takeout wrong');
    act('rack', 'tidy', 'tidy');
    const ph = def.phenomenon(S);
    if (!ph.some(p => p.uid === 'dish' && /深蓝/.test(p.text)) || !ph.some(p => p.uid === 't1' && /砖红色/.test(p.text)) || !ph.some(p => p.uid === 't3' && /砖红色/.test(p.text)) || !ph.some(p => p.uid === 't4' && /非还原糖/.test(p.text)) || !ph.some(p => p.uid === 't2' && /银镜/.test(p.text)) || !ph.some(p => p.uid === 't5' && /银镜/.test(p.text)) || !ph.some(p => p.uid === 'rack' && /糖类性质检验完成/.test(p.text))) throw new Error('sugar phenomena missing');
    const r = rec(def, S);
    if (!r.ok || !r.sum.includes('深蓝色') || !r.sum.includes('砖红色') || !r.sum.includes('银镜') || !r.sum.includes('NaOH 中和') || !r.sum.includes('非还原糖') || !r.sum.includes('葡萄糖和果糖') || !r.sum.includes('完全水解')) throw new Error('sugar result wrong ' + r.sum);
  },
  'chem-functional-groups': (def, S) => {
    const run = (src, dst, label) => { const r = D(def, S, src, dst); if (!r || !r.handled || r.tone !== 'ok') throw new Error(label + ' failed ' + (r && r.msg)); return r; };
    const act = (uid, id, label) => { const r = A(def, S, uid, id); if (!r || r.tone === 'warn' || r.tone === 'bad') throw new Error(label + ' failed ' + (r && r.msg)); return r; };
    run('b_bromine', 't1', 'bromine t1');
    if (!S.flags.t1Bromine || O(S, 't1').data.precip.join() !== '244,243,236' || !O(S, 't1').data.turbid || O(S, 'b_bromine').data.dripAt == null) throw new Error('t1 bromine state wrong');
    run('b_fecl3', 't2', 'FeCl3 t2');
    if (!S.flags.t2Fe || O(S, 't2').data.liquidColor.join() !== '132,62,158') throw new Error('t2 FeCl3 state wrong');
    run('b_agnh3', 't3', 'Ag t3');
    if (!S.flags.t3Ag || O(S, 't3').data.liquidColor.join() !== '232,238,242' || O(S, 't3').data.silver) throw new Error('t3 silver prep wrong');
    run('t3', 'bath', 't3 silver bath');
    if (!S.flags.t3Bath || !O(S, 't3').hidden || O(S, 'bath').data.tubeCount !== 1 || O(S, 'bath').data.tubeSlots[0].uid !== 't3') throw new Error('silver bath load wrong');
    act('bath', 'silverHeat', 'silver heat');
    if (!S.flags.silverHeated || !O(S, 't3').data.silver || O(S, 't3').data.silverAt == null || !O(S, 'bath').data.tubeSlots[0].silver) throw new Error('silver heat state wrong');
    act('bath', 'takeOut', 'take out silver');
    if (!S.flags.silverTaken || O(S, 't3').hidden || O(S, 'bath').data.tubeCount !== 0 || !O(S, 'bath').data.noTubes) throw new Error('silver takeout wrong');
    run('b_cuoh2', 't4', 'CuOH2 t4');
    if (!S.flags.t4Cu || O(S, 't4').data.liquidColor.join() !== '92,164,222' || !O(S, 't4').data.turbid) throw new Error('t4 CuOH2 state wrong');
    act('bath', 'temp80', 'temp 80');
    if (Number(O(S, 'bath').data.temp) !== 80) throw new Error('bath temp 80 wrong');
    run('t4', 'bath', 't4 brick bath');
    if (!S.flags.t4Bath || !O(S, 't4').hidden || O(S, 'bath').data.tubeCount !== 1 || O(S, 'bath').data.tubeSlots[0].uid !== 't4') throw new Error('brick bath load wrong');
    act('bath', 'brickHeat', 'brick heat');
    if (!S.flags.brickHeated || O(S, 't4').data.precipKind !== 'brick' || O(S, 't4').data.precip.join() !== '190,74,42' || !O(S, 'bath').data.tubeSlots[0].precip || O(S, 'bath').data.tubeSlots[0].precip.join() !== '190,74,42') throw new Error('brick heat state wrong');
    act('bath', 'takeOut', 'take out brick');
    if (!S.flags.brickTaken || O(S, 't4').hidden || O(S, 't4').data.precipKind !== 'brick' || O(S, 'bath').data.tubeCount !== 0) throw new Error('brick takeout wrong');
    run('b_litmus', 't5', 'litmus t5');
    if (!S.flags.t5Litmus || O(S, 't5').data.liquidColor.join() !== '208,72,76') throw new Error('t5 litmus state wrong');
    run('b_na2co3', 't5', 'Na2CO3 t5');
    if (!S.flags.t5Na2co3 || !O(S, 't5').data.gas || O(S, 't5').data.gasIntensity !== 1.55 || O(S, 't5').data.foam) throw new Error('t5 carbonate state wrong');
    run('na_piece', 't6', 'Na into ethanol');
    if (!S.flags.naAdded || !O(S, 'na_piece').hidden || O(S, 't6').data.metal !== 'na' || !O(S, 't6').data.gas || O(S, 't6').data.metalDissolveAt == null || O(S, 't6').data.liquidColor.join() !== '226,238,242') throw new Error('t6 sodium state wrong');
    act('rackA', 'tidy', 'tidy');
    const ph = def.phenomenon(S);
    if (!ph.some(p => p.uid === 't1' && /白色沉淀/.test(p.text)) || !ph.some(p => p.uid === 't2' && /紫色/.test(p.text)) || !ph.some(p => p.uid === 't3' && /银镜/.test(p.text)) || !ph.some(p => p.uid === 't4' && /砖红色/.test(p.text)) || !ph.some(p => p.uid === 't5' && /气泡/.test(p.text)) || !ph.some(p => p.uid === 't6' && /气泡/.test(p.text)) || !ph.some(p => p.uid === 'rackA' && /官能团检验完成/.test(p.text))) throw new Error('functional group phenomena missing');
    const r = rec(def, S);
    if (!r.ok || r.lines.length !== 8 || !r.sum.includes('2,4,6-三溴苯酚') || !r.sum.includes('紫色') || !r.sum.includes('银镜') || !r.sum.includes('砖红色 Cu₂O') || !r.sum.includes('CO₂') || !r.sum.includes('H₂') || !r.sum.includes('官能团的检验')) throw new Error('functional group result wrong ' + r.sum);
  },
  'chem-flame-test': (def, S) => {
    const run = (src, dst, label) => { const r = D(def, S, src, dst); if (!r || !r.handled || r.tone === 'warn' || r.tone === 'bad') throw new Error(label + ' failed ' + (r && r.msg)); return r; };
    const act = (uid, id, label) => { const r = A(def, S, uid, id); if (!r || r.tone === 'warn' || r.tone === 'bad') throw new Error(label + ' failed ' + (r && r.msg)); return r; };
    act('burner', 'ignite', 'ignite');
    if (!O(S, 'burner').data.lit || !S.flags.everLit) throw new Error('ignite state wrong');
    run('wire', 'wash', 'wire wash');
    if (!S.flags.wireWet || O(S, 'wire').data.wet !== true) throw new Error('wash state wrong');
    run('wire', 'burner', 'burn clean');
    if (!S.flags.cleanedOnce || !S.flags.wireClean || S.flags.wireWet || O(S, 'burner').data.flameKey !== 'base') throw new Error('clean burn state wrong');
    run('wire', 'b_na2co3', 'na load');
    if (S.flags.loaded !== 'na' || !O(S, 'wire').data.sample) throw new Error('na load state wrong');
    run('wire', 'burner', 'na burn');
    if (!S.flags.observed.na || O(S, 'burner').data.flameKey !== 'na' || O(S, 'burner').data.flameColor.join() !== '255,206,70') throw new Error('na burn state wrong');
    act('wire', 'washWire', 'wash after na');
    if (S.flags.loaded || !S.flags.wireWet || O(S, 'burner').data.flameKey !== 'base') throw new Error('wash after na wrong');
    run('wire', 'burner', 'burn clean 2');
    run('wire', 'b_k2co3', 'k load');
    act('cglass', 'view', 'glass view');
    if (!S.flags.viewing || !O(S, 'cglass').data.viewing || O(S, 'cglass').z <= O(S, 'burner').z) throw new Error('glass view wrong');
    run('wire', 'burner', 'k burn');
    if (!S.flags.observed.k || !S.flags.kGlass || O(S, 'burner').data.flameKey !== 'k' || O(S, 'burner').data.flameColor.join() !== '172,82,220') throw new Error('k burn state wrong');
    act('wire', 'washWire', 'wash after k');
    if (S.flags.viewing || O(S, 'cglass').data.viewing || O(S, 'cglass').x !== O(S, 'cglass').homeX) throw new Error('glass auto home after k wrong');
    run('wire', 'burner', 'burn clean 3');
    for (const [key, bottle, col] of [['ca', 'b_cacl2', '228,92,64'], ['sr', 'b_srcl2', '224,66,116'], ['ba', 'b_bacl2', '186,224,76'], ['cu', 'b_cuso4', '84,210,122']]) {
      run('wire', bottle, key + ' load');
      run('wire', 'burner', key + ' burn');
      if (!S.flags.observed[key] || O(S, 'burner').data.flameKey !== key || O(S, 'burner').data.flameColor.join() !== col) throw new Error(key + ' burn state wrong');
      act('wire', 'washWire', key + ' wash');
      if (!S.flags.wireWet || O(S, 'burner').data.flameKey !== 'base') throw new Error(key + ' wash state wrong');
      run('wire', 'burner', key + ' clean');
    }
    act('burner', 'tidy', 'tidy');
    if (!S.flags.tidied || O(S, 'burner').data.lit) throw new Error('tidy state wrong');
    const ph = def.phenomenon(S);
    if (!ph.some(p => /紫色/.test(p.text)) || !ph.some(p => /黄色/.test(p.text)) || !ph.some(p => /砖红色/.test(p.text)) || !ph.some(p => /洋红色/.test(p.text)) || !ph.some(p => /黄绿色/.test(p.text)) || !ph.some(p => /绿色火焰/.test(p.text)) || !ph.some(p => /焰色试验完成/.test(p.text)) || !ph.some(p => /蓝色钴玻璃/.test(p.text))) throw new Error('flame phenomena missing');
    const r = rec(def, S);
    if (!r.ok || !r.sum.includes('物理变化') || !r.sum.includes('黄色') || !r.sum.includes('紫色') || !r.sum.includes('蓝色钴玻璃') || !r.sum.includes('砖红色') || !r.sum.includes('洋红色') || !r.sum.includes('黄绿色') || !r.sum.includes('绿色')) throw new Error('flame result wrong ' + r.sum);
  },
  'chem-fuel-cell': (def, S) => {
    const run = (src, dst, label) => { const r = D(def, S, src, dst); if (!r || !r.handled || r.tone === 'warn' || r.tone === 'bad') throw new Error(label + ' failed ' + (r && r.msg)); return r; };
    const act = (uid, id, label) => { const r = A(def, S, uid, id); if (!r || !r.tone || (r.tone === 'warn' || r.tone === 'bad')) throw new Error(label + ' failed ' + (r && r.msg)); return r; };
    act('b_na2so4', 'pour', 'Na2SO4 pour');
    if (!S.flags.filled || O(S, 'utube').data.level !== 0.72) throw new Error('Na2SO4 fill state wrong');
    act('phenol', 'dropPhenol', 'phenol drop');
    if (!S.flags.phenol || S.flags.phenolDrops !== 2) throw new Error('phenol drop state wrong');
    run('rod_h2', 'utube', 'rod A insert');
    if (!S.flags.inH2 || !O(S, 'rod_h2').data.in || O(S, 'rod_h2').data.raiseY !== 0.06 || O(S, 'rod_h2').x !== O(S, 'utube').x - 0.058) throw new Error('rod A insert state wrong');
    run('rod_o2', 'utube', 'rod B insert');
    if (!S.flags.inO2 || !O(S, 'rod_o2').data.in || O(S, 'rod_o2').data.raiseY !== 0.06 || O(S, 'rod_o2').x !== O(S, 'utube').x + 0.058) throw new Error('rod B insert state wrong');
    act('power', 'toggle', 'power on');
    if (!O(S, 'power').data.on || !S.flags.electrolyzed || !S.flags.electrolyzing || O(S, 'utube').data.pinkLeft !== 1 || !O(S, 'utube').data.bubblesLeft || !O(S, 'utube').data.bubblesRight || !O(S, 'rod_h2').data.bubbles || !O(S, 'rod_o2').data.bubbles || O(S, 'rod_h2').data.bubbleRise !== 0.052) throw new Error('electrolysis state wrong');
    if (!def.phenomenon(S).some(p => p.uid === 'utube' && /阴极区溶液变红/.test(p.text))) throw new Error('electrolysis red phenomenon missing');
    act('power', 'toggle', 'power off');
    if (O(S, 'power').data.on || !S.flags.powerOffAfter || S.flags.electrolyzing || O(S, 'rod_h2').data.bubbles || O(S, 'utube').data.bubblesLeft) throw new Error('power off state wrong');
    act('sw', 'toggle', 'switch close');
    if (!O(S, 'sw').data.closed || !S.flags.discharged || !S.flags.fuelClosed || O(S, 'meter').data.needle !== 34 || O(S, 'utube').data.pinkLeft !== 0.6 || !O(S, 'utube').data.bubblesLeft || O(S, 'rod_h2').data.bubbleIntensity !== 0.55 || O(S, 'rod_o2').data.bubbleIntensity !== 0.32) throw new Error('fuel cell discharge state wrong');
    if (!def.phenomenon(S).some(p => p.uid === 'meter' && /电流计指针偏转/.test(p.text)) || !def.phenomenon(S).some(p => p.uid === 'utube' && /放电中/.test(p.text))) throw new Error('fuel cell phenomena missing');
    act('utube', 'tidy', 'tidy');
    if (!S.flags.tidied || O(S, 'sw').data.closed || S.flags.fuelClosed || O(S, 'rod_h2').data.in || O(S, 'rod_h2').data.raiseY != null || O(S, 'rod_h2').x !== O(S, 'rod_h2').homeX || O(S, 'meter').data.needle !== 0 || O(S, 'utube').data.bubblesLeft) throw new Error('tidy state wrong');
    const r = rec(def, S);
    if (!r.ok || r.lines.length !== 7 || !r.sum.includes('Na₂SO₄') || !r.sum.includes('2H₂O+2e⁻=H₂↑+2OH⁻') || !r.sum.includes('O₂+4e⁻+2H₂O=4OH⁻') || !r.sum.includes('化学能直接转化为电能') || !r.sum.includes('电流计指针明显偏转') || !r.sum.includes('实质是电解水')) throw new Error('fuel cell result wrong ' + r.sum);
  },
  'chem-ethanol-acetic': (def, S) => {
    const run = (src, dst, label) => { const r = D(def, S, src, dst); if (!r || !r.handled || r.tone === 'warn' || r.tone === 'bad') throw new Error(label + ' failed ' + (r && r.msg)); return r; };
    const act = (uid, id, label) => { const r = A(def, S, uid, id); if (!r || !r.tone || r.tone === 'warn' || r.tone === 'bad') throw new Error(label + ' failed ' + (r && r.msg)); return r; };
    act('combDish', 'observe', 'observe ethanol');
    if (!S.flags.combObserved) throw new Error('observe flag wrong');
    act('combDish', 'light', 'light ethanol');
    if (!S.flags.combLit || !O(S, 'combDish').data.lit) throw new Error('ethanol lit state wrong');
    act('combDish', 'cover', 'cover flame');
    if (!S.flags.combMist || !O(S, 'beaker').data.mist || O(S, 'beaker').data.mistAt == null) throw new Error('mist state wrong');
    run('b_caoh2', 'beaker', 'lime into beaker');
    if (!S.flags.combCO2 || !O(S, 'beaker').data.turbid || O(S, 'beaker').data.level !== 0.18 || O(S, 'b_caoh2').x !== O(S, 'b_caoh2').homeX) throw new Error('CO2 state wrong ' + O(S, 'beaker').data.level);
    act('combDish', 'putOut', 'put out ethanol');
    if (!S.flags.combOut || O(S, 'combDish').data.lit || !O(S, 'combDish').data.burned) throw new Error('combustion out state wrong');
    act('lamp', 'lightLamp', 'light lamp');
    if (!O(S, 'lamp').data.lit) throw new Error('lamp not lit');
    act('wire', 'heatWire', 'heat wire 1');
    if (!O(S, 'wire').data.inFlame || !O(S, 'wire').data.oxidized || Math.abs(O(S, 'wire').x - (O(S, 'lamp').x - 0.08)) > 1e-9) throw new Error('wire flame 1 wrong');
    run('wire', 'tOx', 'insert copper 1');
    if (S.flags.cuCycles !== 1 || !O(S, 'wire').data.inTube || O(S, 'wire').data.oxidized || !O(S, 'wire').data.inTube || O(S, 'wire').data.raiseY !== 0.058 || O(S, 'tOx').data.swirlAt == null) throw new Error('copper insert 1 wrong');
    act('wire', 'takeWire', 'take wire 1');
    if (O(S, 'wire').data.inTube || O(S, 'wire').x !== O(S, 'wire').homeX) throw new Error('take wire 1 wrong');
    act('wire', 'heatWire', 'heat wire 2');
    run('wire', 'tOx', 'insert copper 2');
    if (S.flags.cuCycles !== 2 || !O(S, 'wire').data.inTube) throw new Error('copper insert 2 wrong');
    act('wire', 'takeWire', 'take wire 2');
    if ((S.flags.cuCycles || 0) < 2 || O(S, 'wire').data.inTube || O(S, 'wire').data.inFlame) throw new Error('copper cycles not finished');
    run('b_litmus', 'tAc', 'litmus t1');
    if (!S.flags.acidLitmus || O(S, 'tAc').data.liquidColor.join() !== '212,78,92') throw new Error('litmus state wrong');
    run('b_na2co3', 'tAc', 'carbonate t1');
    if (!S.flags.acidGas || !O(S, 'tAc').data.gas || O(S, 'tAc').data.gasAt == null || O(S, 'tAc').data.gasIntensity !== 1.35) throw new Error('carbonate state wrong');
    run('b_ethanol', 'tEst', 'ethanol into tEst');
    if (S.flags.stage !== 1 || O(S, 'tEst').data.level !== 0.26) throw new Error('ester ethanol wrong ' + S.flags.stage + '/' + O(S, 'tEst').data.level);
    run('chips', 'tEst', 'chips into tEst');
    if (S.flags.stage !== 2 || !O(S, 'tEst').data.chips || !O(S, 'chips').data.taken) throw new Error('ester chips wrong');
    run('b_h2so4c', 'tEst', 'h2so4 into tEst');
    if (S.flags.stage !== 3 || O(S, 'tEst').data.level !== 0.34) throw new Error('ester h2so4 wrong');
    run('b_glacial', 'tEst', 'glacial into tEst');
    if (S.flags.stage !== 4 || O(S, 'tEst').data.level !== 0.42) throw new Error('ester glacial wrong');
    run('esterTube', 'tEst', 'mount delivery tube');
    if (!S.flags.rigged || !O(S, 'esterTube').data.rig || O(S, 'esterTube').data.dip || O(S, 'esterTube').x !== O(S, 'tEst').x || O(S, 'esterTube').z !== O(S, 'tEst').z) throw new Error('mount delivery wrong');
    const rdip = A(def, S, 'esterTube', 'dip');
    if (!rdip || rdip.tone !== 'bad' || !O(S, 'esterTube').data.dip) throw new Error('dip action should warn');
    const rup = A(def, S, 'esterTube', 'up');
    if (!rup || rup.tone !== 'ok' || O(S, 'esterTube').data.dip) throw new Error('tip up failed');
    act('lamp', 'heatEster', 'heat ester');
    if (!S.flags.esterified || !O(S, 'lamp').data.lit || O(S, 'lamp').x !== O(S, 'tEst').x || O(S, 'lamp').z !== O(S, 'tEst').z || !O(S, 'tEst').data.boiling || O(S, 'tEst').data.boilAt == null || !O(S, 'esterTube').data.flow || !O(S, 'recv').data.ester || O(S, 'recv').data.esterAt == null || O(S, 'recv').data.esterDur !== 3.4) throw new Error('heat ester state wrong');
    if (!def.phenomenon(S).some(p => p.uid === 'recv' && /油状乙酸乙酯层/.test(p.text)) || !def.phenomenon(S).some(p => p.uid === 'tEst' && /沸腾/.test(p.text))) throw new Error('ester phenomena missing');
    act('tEst', 'tidy', 'tidy');
    if (!S.flags.tidied || O(S, 'lamp').data.lit || O(S, 'lamp').x !== O(S, 'lamp').homeX || O(S, 'tEst').data.boiling || O(S, 'esterTube').data.flow) throw new Error('tidy state wrong');
    for (const uid of ['b_ethanol', 'b_acetic', 'b_glacial', 'b_h2so4c', 'b_na2co3', 'b_caoh2', 'b_litmus', 'beaker', 'combDish', 'wire', 'lamp', 'chips']) {
      const o = O(S, uid); if (o.x !== o.homeX || o.z !== o.homeZ) throw new Error('tidy not home ' + uid);
    }
    if (!O(S, 'tEst').data.chips || !O(S, 'recv').data.ester) throw new Error('tidy should keep chips and ester');
    const ph = def.phenomenon(S);
    if (!ph.some(p => p.uid === 'combDish' && /淡蓝色火焰/.test(p.text)) || !ph.some(p => p.uid === 'beaker' && /水雾/.test(p.text)) || !ph.some(p => p.uid === 'beaker' && /变浑浊/.test(p.text)) || !ph.some(p => p.uid === 'tAc' && /气泡/.test(p.text)) || !ph.some(p => p.uid === 'recv' && /果香/.test(p.text))) throw new Error('ethanol-acetic phenomena missing');
    const r = rec(def, S);
    if (!r.ok || r.lines.length !== 8 || !r.sum.includes('C₂H₅OH+3O₂') || !r.sum.includes('2Cu+O₂') || !r.sum.includes('CH₃CHO') || !r.sum.includes('乙酸酸性强于碳酸') || !r.sum.includes('导管口在饱和 Na₂CO₃ 液面上方') || !r.sum.includes('CH₃COOC₂H₅') || !r.sum.includes('不能用 NaOH')) throw new Error('ethanol-acetic result wrong ' + r.sum);
  },
  'chem-bench-precip': (def, S) => {
    const drop = (src, dst, tone, label) => { const r = D(def, S, src, dst); if (!r || !r.handled || (tone && r.tone !== tone)) throw new Error(label + ' failed ' + (r && r.tone) + ' ' + (r && r.msg)); return r; };
    drop('b_nabr', 't1', 'warn', 'NaBr before AgCl complete should warn');
    drop('b_nacl', 't2', 'warn', 'NaCl to T2 before T1 conversion should warn');
    drop('b_nacl', 't1', 'ok', 'NaCl to T1');
    const t1 = O(S, 't1').data;
    if (S.flags.s1 || t1.solids.agcl !== 0.1 || !t1.turbid || t1.precip.join() !== '245,245,240' || O(S, 'b_nacl').data.dripCount !== 24 || t1.volumeMl !== 2.2 || t1.level !== 0.42 || t1.settleAt != null) throw new Error('T1 AgCl state wrong ' + JSON.stringify({ turbid: t1.turbid, vol: t1.volumeMl, lvl: t1.level, drip: O(S, 'b_nacl').data.dripCount, settle: t1.settleAt }));
    drop('d_clean', 't1', 'warn', 'sample before settle should warn');
    let r = A(def, S, 't1', 'settle'); if (!r || r.tone !== 'ok' || t1.settleAt == null || t1.settled) throw new Error('settle action failed ' + (r && r.msg));
    let tk = def.tick(S, (K.nowSec() + 3.2) * 1000);
    if (!tk || !S.flags.s1 || t1.turbid || !t1.settled) throw new Error('T1 settle tick failed ' + (tk && tk.msg));
    drop('b_nabr', 't1', 'warn', 'NaBr before supernatant test should warn');
    drop('d_clean', 't1', 'ok', 'take supernatant');
    if (!S.flags.sampleTaken || !O(S, 'd_clean').data.hasSample || O(S, 'd_clean').x !== O(S, 'd_clean').homeX) throw new Error('sample state wrong');
    drop('d_clean', 't4', 'ok', 'transfer sample to T4');
    if (!S.flags.t4Filled || O(S, 't4').data.volumeMl !== 0.5 || O(S, 't4').data.level !== 0.12) throw new Error('T4 fill state wrong');
    drop('b_nacl', 't4', 'ok', 'NaCl test supernatant');
    if (!S.flags.s1v || O(S, 't4').data.testResult !== 'complete' || O(S, 't4').data.precip) throw new Error('T4 complete test wrong ' + O(S, 't4').data.testResult);
    drop('b_ki', 't1', 'warn', 'KI before NaBr should warn');
    drop('b_na2s', 't1', 'warn', 'Na2S before NaBr should warn');
    drop('b_nabr', 't1', 'ok', 'NaBr to T1');
    if (!S.flags.s2 || t1.phase !== 'agbr' || t1.solids.agbr !== 0.1 || t1.solids.agcl !== 0 || t1.volumeMl !== 3.4 || t1.level !== 0.50 || t1.precip.join() !== '240,227,153' || t1.precipColorAt == null || t1.precipColorDur !== 2.4 || t1.precipFrom.join() !== '245,245,240' || t1.turbidColor.join() !== '240,227,153' || t1.settled || t1.settleAt != null || O(S, 'b_nabr').data.dripCount !== 24) throw new Error('T1 AgBr state wrong');
    drop('b_na2s', 't1', 'warn', 'Na2S before KI should warn');
    drop('b_ki', 't1', 'ok', 'KI to T1');
    if (!S.flags.s3 || t1.phase !== 'agi' || t1.solids.agi !== 0.1 || t1.solids.agbr !== 0 || t1.volumeMl !== 4.6 || t1.level !== 0.58 || t1.precip.join() !== '245,199,26' || t1.precipFrom.join() !== '240,227,153' || t1.precipColorDur !== 2.4) throw new Error('T1 AgI state wrong');
    drop('b_ki', 't1', 'warn', 'KI again should warn');
    drop('b_na2s', 't1', 'ok', 'Na2S to T1');
    if (!S.flags.s4 || t1.phase !== 'ag2s' || t1.solids.ag2s !== 0.05 || t1.solids.agi !== 0 || t1.volumeMl !== 5.6 || t1.level !== 0.66 || t1.precip.join() !== '13,13,10' || t1.precipColorDur !== 2.0 || O(S, 'b_na2s').data.dripCount !== 20) throw new Error('T1 Ag2S state wrong');
    if (def.result(S)) throw new Error('precip result should be null before T2/T3');
    drop('b_nacl', 't2', 'ok', 'NaCl to T2');
    drop('b_nacl', 't3', 'ok', 'NaCl to T3');
    const t2 = O(S, 't2').data, t3 = O(S, 't3').data;
    if (t2.solids.agcl !== 0.1 || t2.volumeMl !== 2.2 || t2.level !== 0.42 || t3.solids.agcl !== 0.1 || t3.volumeMl !== 2.2) throw new Error('T2/T3 parallel prep wrong');
    drop('b_hno3', 't2', 'warn', 'HNO3 before T2 settle should warn');
    drop('b_nh3', 't3', 'warn', 'NH3 before T3 settle should warn');
    A(def, S, 't2', 'settle'); A(def, S, 't3', 'settle');
    tk = def.tick(S, (K.nowSec() + 3.2) * 1000);
    if (!tk || !S.flags.s5 || t2.turbid || !t2.settled || t3.turbid || !t3.settled) throw new Error('T2/T3 settle tick failed ' + (tk && tk.msg));
    drop('b_hno3', 't3', 'warn', 'HNO3 to T3 should warn');
    drop('b_nh3', 't2', 'warn', 'NH3 to T2 should warn');
    drop('b_hno3', 't2', 'ok', 'HNO3 to T2');
    if (!S.flags.hno3Added || !S.flags.s6 || t2.solids.agcl !== 0.1 || t2.dissolveAt != null || t2.dissolveDur != null || t2.pH !== 1.1 || t2.volumeMl !== 2.4 || t2.level !== 0.45 || t2.precip.join() !== '245,245,240' || O(S, 'b_hno3').data.dripCount !== 4 || O(S, 'b_hno3').data.dripDur !== 0.4) throw new Error('T2 HNO3 state wrong ' + JSON.stringify({ dissolveAt: t2.dissolveAt, vol: t2.volumeMl, lvl: t2.level }));
    drop('b_hno3', 't2', '', 'duplicate HNO3 message');
    drop('b_nh3', 't3', 'ok', 'NH3 to T3');
    if (!S.flags.nh3Added || !S.flags.s7 || t3.dissolveAt == null || t3.dissolveDur !== 2.5 || t3.solids.agcl !== 0.002 || t3.dissolvedAgCl !== 0.098 || t3.volumeMl !== 3.2 || t3.level !== 0.50 || t3.precip.join() !== '245,245,240' || O(S, 'b_nh3').data.dripCount !== 20 || O(S, 'b_nh3').data.dripDur !== 2.0) throw new Error('T3 NH3 state wrong');
    const ph = def.phenomenon(S);
    if (!ph.some(p => p.uid === 't1' && /黑色 Ag₂S 沉淀/.test(p.text)) || !ph.some(p => p.uid === 't2' && /不溶解/.test(p.text)) || !ph.some(p => p.uid === 't3' && /溶解/.test(p.text)) || !ph.some(p => p.uid === 't4' && /沉淀完全/.test(p.text)) || !ph.some(p => p.uid === 'rack' && /AgCl→AgBr→AgI→Ag₂S/.test(p.text))) throw new Error('precip phenomena missing');
    const rd = def.readouts(S);
    if (!rd.some(x => /Ag₂S/.test(x.value)) || !rd.some(x => /Ksp/.test(x.label)) || !rd.some(x => /1.8×10⁻¹⁰/.test(x.value))) throw new Error('precip readouts missing');
    r = A(def, S, 'waste', 'dispose');
    if (!r || r.tone !== 'ok' || O(S, 't4').data.volumeMl !== 0 || O(S, 'waste').data.contents.indexOf('waste_silver') < 0 || O(S, 't4').data.testResult !== 'unknown' || S.flags.t4Filled) throw new Error('dispose T4 failed ' + (r && r.msg));
    const res = rec(def, S);
    if (!res.ok || res.lines.length !== 5 || !res.sum.includes('Ag₂S') || !res.sum.includes('氨水') || !res.sum.includes('Ksp') || !res.sum.includes('沉淀完全') || !res.sum.includes('不溶于稀硝酸')) throw new Error('precip result wrong ' + res.sum);
  },
  'chem-hood-ester-hydrolysis': (def, S) => {
    const drop = (src, dst, tone, label) => { const r = D(def, S, src, dst); if (!r || !r.handled || (tone && r.tone !== tone)) throw new Error(label + ' failed ' + (r && r.tone) + ' ' + (r && r.msg)); return r; };
    const act = (uid, id, tone, label) => { const r = A(def, S, uid, id); if (!r || !r.tone || (tone && r.tone !== tone)) throw new Error(label + ' failed ' + (r && r.tone) + ' ' + (r && r.msg)); return r; };
    drop('t1', 'bath', 'warn', 'T1 to bath before base');
    drop('b_naoh', 't2', 'warn', 'NaOH to T2 should warn');
    drop('wash', 't1', 'warn', 'water to T1 should warn');
    drop('b_naoh', 't1', 'ok', 'NaOH to T1');
    const t1 = O(S, 't1').data, t2 = O(S, 't2').data, bath = O(S, 'bath').data;
    if (!S.flags.s1 || t1.volumeMl !== 6.0 || t1.level !== 0.55 || t1.liquidColor.join() !== '224,96,132' || t1.oil !== true || O(S, 'b_naoh').data.dripAt == null || O(S, 'b_naoh').data.dripCount !== 18 || O(S, 'b_naoh').data.dripDur !== 0.9) throw new Error('T1 NaOH state wrong');
    drop('t1', 'bath', 'warn', 'T1 to bath before bath start');
    drop('wash', 't2', 'ok', 'water to T2');
    if (!S.flags.s2 || t2.volumeMl !== 6.0 || t2.level !== 0.55 || t2.liquidColor.join() !== '214,232,238' || t2.oil !== true || O(S, 'wash').data.flowAt == null) throw new Error('T2 water state wrong');
    drop('t2', 'bath', 'warn', 'T2 to bath should warn');
    act('bath', 'start', 'ok', 'start bath');
    if (!bath.running || bath.actualTemp !== 80 || bath.bubbles !== true || !S.flags.s3) throw new Error('bath start state wrong');
    drop('t1', 'bath', 'ok', 'T1 into bath');
    if (!S.flags.inBath || !O(S, 't1').hidden || bath.noTubes !== false || bath.tubeCount !== 1 || bath.tubeColor.join() !== '224,96,132' || bath.oil !== true || bath.oilFadeAt == null || bath.oilFadeDur !== 6.0 || !S.flags.hydrolyzeAt) throw new Error('T1 bath state wrong');
    const hydAt = S.flags.hydrolyzeAt;
    let tk = def.tick(S, (hydAt - 1.0) * 1000);
    if (tk || S.flags.hydrolyzed || bath.oil !== true) throw new Error('premature hydrolysis');
    tk = def.tick(S, (hydAt + 0.1) * 1000);
    if (!tk || !S.flags.hydrolyzed || S.flags.s4 !== true || bath.oil !== false || O(S, 't1').data.oil !== false || O(S, 't1').data.hydrolysis !== 1) throw new Error('hydrolysis tick failed ' + (tk && tk.msg));
    if (def.phenomenon(S).length < 3 || !def.phenomenon(S).some(p => /油层消失/.test(p.text)) || !def.phenomenon(S).some(p => /油层仍在/.test(p.text))) throw new Error('hydrolysis phenomena missing');
    const ph = def.phenomenon(S);
    if (!ph.some(p => p.uid === 'bath' && /油层消失/.test(p.text)) || !ph.some(p => p.uid === 't2' && /[油酯]层/.test(p.text))) throw new Error('hydrolysis phenomena wrong');
    const rd = def.readouts(S);
    if (!rd.some(x => /酯层消失/.test(x.value)) || !rd.some(x => /酚酞/.test(x.label)) || !rd.some(x => /CH₃COOC₂H₅/.test(x.value))) throw new Error('hydrolysis readouts missing');
    act('bath', 'stop', 'ok', 'stop bath');
    if (bath.running || bath.actualTemp !== 25 || bath.bubbles) throw new Error('bath stop state wrong');
    const res = rec(def, S);
    if (!res.ok || res.lines.length !== 5 || !res.sum.includes('油层消失') || !res.sum.includes('CH₃COOC₂H₅') || !res.sum.includes('NaOH') || !res.sum.includes('酚酞') || !res.sum.includes('油层仍在')) throw new Error('hydrolysis result wrong ' + res.sum);
  },
  'chem-bench-complex': (def, S) => { const r0 = D(def, S, 'b_cuso4', 't1'); if (!r0 || !r0.handled || !S.flags.c1) throw new Error('t1 cuso4 failed'); D(def, S, 'b_cuso4', 't2'); D(def, S, 'b_naoh', 't2'); if (!O(S, 't2').data.precip || O(S, 't2').data.precip.join() !== '70,146,212') throw new Error('Cu(OH)2 precip wrong'); const rw = D(def, S, 'b_etoh', 't2'); if (!rw || rw.tone !== 'warn' || S.flags.etoh2) throw new Error('ethanol before ammonia deep should warn'); const rk = D(def, S, 'b_kscn', 't3'); if (!rk || rk.tone !== 'warn' || S.flags.red4) throw new Error('kscn on control t3 should warn'); D(def, S, 'b_nh3', 't2'); if (!S.flags.deep2 || O(S, 't2').data.liquidColor.join() !== '20,64,166' || O(S, 't2').data.dissolveAt == null) throw new Error('deep blue ammonia dissolve failed'); D(def, S, 'b_fecl3', 't3'); D(def, S, 'b_fecl3', 't4'); D(def, S, 'b_kscn', 't4'); if (!S.flags.red4 || O(S, 't4').data.liquidColor.join() !== '176,28,22') throw new Error('FeSCN blood red failed'); D(def, S, 'b_nh3', 't2'); if (!S.flags.extra2) throw new Error('extra ammonia failed'); D(def, S, 'b_etoh', 't2'); if (!S.flags.etoh2 || O(S, 't2').data.precip.join() !== '24,62,174' || O(S, 't2').data.dissolveAt != null) throw new Error('deep blue crystal failed'); if (!D(def, S, 't2', 'rack').handled) throw new Error('tube back to rack failed'); const ph = def.phenomenon(S); if (!ph.some(p => p.uid === 't2' && /深蓝色晶体/.test(p.text)) || !ph.some(p => p.uid === 't4' && /血红色/.test(p.text))) throw new Error('complex phenomena missing'); const r = rec(def, S); if (!r.ok || !r.sum.includes('[Cu(NH₃)₄]²⁺') || !r.sum.includes('配位数') || !r.sum.includes('血红色')) throw new Error('complex result wrong ' + r.sum); },
  'chem-bench-hydrolysis': (def, S) => { const r0 = D(def, S, 'wash', 'beaker'); if (!r0 || !r0.handled || !S.flags.water || O(S, 'beaker').data.level < 0.4) throw new Error('hydrolysis water failed ' + (r0 && r0.msg)); const rb = D(def, S, 'b_fecl3sat', 'beaker'); if (!rb || rb.tone !== 'warn' || S.flags.colloid) throw new Error('FeCl3 colloid before boiling should warn'); const rh = A(def, S, 'lamp', 'heat'); if (!rh || rh.tone !== 'ok' || !O(S, 'lamp').data.lit || S.flags.boiling) throw new Error('hydrolysis heat failed ' + (rh && rh.msg)); if (O(S, 'lamp').x !== O(S, 'tripod').x || O(S, 'lamp').z !== O(S, 'tripod').z) throw new Error('lamp moved after lighting'); def.tick(S, (K.nowSec() + 1.5) * 1000); if (!S.flags.boiling || !O(S, 'beaker').data.steam || !O(S, 'beaker').data.bubbles) throw new Error('hydrolysis boiling gate failed'); const r1 = D(def, S, 'b_fecl3sat', 'beaker'); if (!r1 || r1.tone !== 'ok' || !S.flags.colloid || !O(S, 'beaker').data.colloid || O(S, 'beaker').data.liquidColor.join() !== '150,64,32') throw new Error('hydrolysis colloid failed ' + (r1 && r1.msg)); const rs = A(def, S, 'lamp', 'snuff'); if (!rs || rs.tone !== 'ok' || !S.flags.colloidDone || O(S, 'lamp').data.lit || O(S, 'beaker').data.steam) throw new Error('hydrolysis snuff failed ' + (rs && rs.msg)); const ra = D(def, S, 'b_h2so4c', 't3'); if (!ra || !ra.handled || !S.flags.acidAdded || O(S, 't3').data.liquidColor.join() !== '238,226,164' || !O(S, 't2').data.turbid) throw new Error('hydrolysis acid failed ' + (ra && ra.msg)); const rBadPh = D(def, S, 'b_na2co3', 'phPaper'); if (!rBadPh || rBadPh.tone !== 'warn' || S.flags.phA) throw new Error('direct bottle drop on pH paper should warn'); const rd1 = D(def, S, 'rod', 'b_na2co3'); const rp1 = D(def, S, 'rod', 'phPaper'); if (!rd1 || !rp1 || !rp1.handled || !S.flags.phA || !O(S, 'phPaper').data.a) throw new Error('hydrolysis ph A failed'); const rd2 = D(def, S, 'rod', 'b_fecl3'); const rp2 = D(def, S, 'rod', 'phPaper'); if (!rd2 || !rp2 || !rp2.handled || !S.flags.phB || !O(S, 'phPaper').data.b) throw new Error('hydrolysis ph B failed'); const rw = D(def, S, 't4', 'bath'); if (!rw || rw.tone !== 'warn' || S.flags.sodaHot) throw new Error('cold contrast tube should not enter bath'); const rhot = D(def, S, 't5', 'bath'); if (!rhot || !rhot.handled || !S.flags.sodaHot || !O(S, 't5').hidden || O(S, 'bath').data.noTubes || O(S, 'bath').data.tubeCount !== 1 || !O(S, 'bath').data.oil || O(S, 'bath').data.oilFadeAt == null) throw new Error('hydrolysis hot bath failed ' + (rhot && rhot.msg)); const ph = def.phenomenon(S); if (!ph.some(p => p.uid === 'beaker' && /胶体/.test(p.text)) || !ph.some(p => p.uid === 't3' && /变浅/.test(p.text)) || !ph.some(p => p.uid === 'phPaper' && /pH≈11/.test(p.text)) || !ph.some(p => p.uid === 'bath' && /油污/.test(p.text))) throw new Error('hydrolysis phenomena missing'); const r = rec(def, S); if (!r.ok || !r.sum.includes('Fe(OH)₃ 胶体') || !r.sum.includes('Fe₂(SO₄)₃') || !r.sum.includes('浓硫酸') || !r.sum.includes('pH≈11') || !r.sum.includes('pH≈2') || !r.sum.includes('热纯碱') || !r.sum.includes('去油污') || !r.sum.includes('吸热') || !r.sum.includes('明矾')) throw new Error('hydrolysis result wrong ' + r.sum); },
  'chem-bench-salt': (def, S) => { if (!D(def, S, 'sample', 'beaker').handled || !S.flags.saltIn) throw new Error('salt add failed'); D(def, S, 'beaker', 'funnel'); if (S.flags.filtered) throw new Error('should not filter before dissolve'); if (!D(def, S, 'wash', 'beaker').handled || !S.flags.water || O(S, 'beaker').data.level < 0.4) throw new Error('salt water failed'); if (!D(def, S, 'rod', 'beaker').handled || !S.flags.stirred || !O(S, 'rod').data.tipColor) throw new Error('salt stir failed'); if (!D(def, S, 'beaker', 'funnel').handled || !S.flags.filtered || !O(S, 'funnel').data.residue || O(S, 'beaker2').data.level < 0.3) throw new Error('salt filter failed'); if (!def.phenomenon(S).some(p => p.uid === 'funnel' && /泥沙/.test(p.text))) throw new Error('salt filter phenomenon missing'); if (!D(def, S, 'beaker2', 'evap').handled || !O(S, 'evap').data.solution || O(S, 'beaker2').data.level !== 0) throw new Error('salt pour filtrate failed'); D(def, S, 'lamp', 'evap'); if (S.flags.heating) throw new Error('should not heat before evap on tripod'); if (!D(def, S, 'evap', 'tripod').handled || !S.flags.onTripod || !O(S, 'evap').fixed || O(S, 'evap').x !== O(S, 'tripod').x) throw new Error('salt place evap failed'); if (!D(def, S, 'lamp', 'tripod').handled || !O(S, 'lamp').data.lit || !O(S, 'evap').data.steam) throw new Error('salt heat failed'); A(def, S, 'evap', 'stop'); if (!S.flags.stopped || !O(S, 'evap').data.solid || O(S, 'evap').data.steam || O(S, 'lamp').data.lit) throw new Error('salt stop failed'); if (!def.phenomenon(S).some(p => p.uid === 'evap' && /精盐/.test(p.text))) throw new Error('salt crystal phenomenon missing'); const r = rec(def, S); if (!r.sum.includes('一贴二低三靠') || !r.sum.includes('精盐')) throw new Error('salt result wrong ' + r.sum); },
  'chem-bench-rate': (def, S) => { const r0 = D(def, S, 't2', 'bath'); if (!r0 || !r0.handled || !O(S, 't2').hidden || !O(S, 'bath').data.running) throw new Error('t2 preheat failed'); if (O(S, 'bath').data.noTubes || O(S, 'bath').data.tubeCount !== 1) throw new Error('rate bath should show exactly 1 tube'); const r1 = D(def, S, 'acid', 't1'); if (!r1 || !r1.handled || !O(S, 't1').data.turbid || O(S, 'watch').data.seconds !== 8) throw new Error('t1 acid drop failed'); const r2 = D(def, S, 'acid', 't2'); if (!r2 || !r2.handled || O(S, 'watch').data.seconds !== 2.5) throw new Error('t2 acid drop failed'); const r3 = D(def, S, 'acid', 't3'); if (!r3 || !r3.handled || !O(S, 't3').data.turbid || O(S, 'watch').data.seconds !== 16) throw new Error('t3 acid drop failed'); const r = rec(def, S); if (!r.sum.includes('2.5 s') || !r.sum.includes('16.0 s') || !r.sum.includes('升温')) throw new Error('rate result wrong ' + r.sum); },
  'chem-rate-catalyst': (def, S) => { if (def.phenomenon(S).length) throw new Error('catalyst should start without phenomena'); for (const uid of ['t1', 't2', 't3']) { const r = D(def, S, 'b_h2o2', uid); if (!r || !r.handled || O(S, uid).data.level !== 0.36 || !S.flags.filled[uid]) throw new Error('H2O2 add ' + uid + ' failed ' + (r && r.msg)); } if (!S.flags.h2o2Done || O(S, 'b_h2o2').data.level >= 0.78) throw new Error('H2O2 volumes or bottle level wrong'); const rc = A(def, S, 't1', 'observe'); if (!rc || rc.tone !== 'ok' || !S.flags.ctrlObs || O(S, 't1').data.gas) throw new Error('blank control observe failed ' + (rc && rc.msg)); const rf = D(def, S, 'b_fecl3', 't2'); if (!rf || !rf.handled || !S.flags.feAdded || !O(S, 't2').data.gas || O(S, 't2').data.gasIntensity !== 1.35) throw new Error('FeCl3 drop failed ' + (rf && rf.msg)); const rt = D(def, S, 'b_mno2', 'spatula'); if (!rt || !rt.handled || !O(S, 'spatula').data.powder) throw new Error('MnO2 take failed ' + (rt && rt.msg)); const rp = D(def, S, 'spatula', 't3'); if (!rp || !rp.handled || !S.flags.mnAdded || !O(S, 't3').data.powder || !O(S, 't3').data.foam || O(S, 't3').data.gasIntensity < 2 || O(S, 'spatula').data.powder) throw new Error('MnO2 put failed ' + (rp && rp.msg)); const ph = def.phenomenon(S); if (!ph.some(p => p.uid === 't3' && /泡沫/.test(p.text)) || !ph.some(p => p.uid === 'rack' && /气泡快慢：③＞②＞①/.test(p.text))) throw new Error('catalyst phenomena missing'); const r = rec(def, S); if (!r.ok || !r.sum.includes('③号＞②号＞①号') || !r.sum.includes('Fe³⁺') || !r.sum.includes('MnO₂') || !r.sum.includes('活化能') || !r.sum.includes('质量和化学性质不变')) throw new Error('catalyst result wrong ' + r.sum); },
  'bio-prep-pigment': (def, S) => { if (!D(def, S, 'ethanol', 'mortar').handled) throw new Error('ethanol drop failed'); if (!D(def, S, 'caco3', 'mortar').handled) throw new Error('caco3 drop failed'); if (!D(def, S, 'sio2', 'mortar').handled) throw new Error('sio2 drop failed'); const rg = A(def, S, 'mortar', 'grind'); if (!S.flags.grind) throw new Error('grind failed ' + (rg && rg.msg)); if (!D(def, S, 'rod', 'mortar').handled || !O(S, 'rod').data.tipColor) throw new Error('rod dip failed'); if (!D(def, S, 'rod', 'strip').handled || !O(S, 'strip').data.origin) throw new Error('rod draw failed'); if (!D(def, S, 'strip', 'beaker').handled || !S.flags.soaked) throw new Error('strip soak failed'); A(def, S, 'strip', 'observe'); if (!O(S, 'strip').data.developed) throw new Error('observe failed'); const r = rec(def, S); if (!r.sum.includes('叶绿素a') || !r.sum.includes('叶绿素b')) throw new Error('pigment result wrong ' + r.sum); }
};
const solveFails = [];
for (const def of K.list) {
  try {
    const S = newState(def);
    if (!solvers[def.id]) throw new Error('no solver');
    solvers[def.id](def, S);
    allDone(def, S);
    const rd = def.readouts(S); if (!Array.isArray(rd) || !rd.length) throw new Error('no readouts');
  } catch (e) { solveFails.push(def.id + ': ' + e.message); }
}
console.log('SOLVE ' + JSON.stringify({ solved: K.list.length - solveFails.length, total: K.list.length, solveFails }));
if (solveFails.length) process.exitCode = 1;

const negFails = [];
(function () {
  try {
    let def = K.get('chem-bench-mix'), S = newState(def);
    A(def, S, 'b_cuso4', 'pour'); A(def, S, 'b_naoh', 'pour'); const r = A(def, S, 'rod', 'stir');
    if (!r || !O(S, 'beaker').data.reaction) negFails.push('bench mix cuso4+naoh should react'); def = null;
  } catch (e) { negFails.push('bench mix negative: ' + e.message); }
  try {
    let def = K.get('chem-bench-electro'), S = newState(def);
    A(def, S, 'b_h2so4', 'pour'); A(def, S, 'el_cu', 'insert'); A(def, S, 'el_cu2', 'insert'); A(def, S, 'galvo', 'connect');
    if (def.result(S).ok) negFails.push('Cu-Cu should not deflect');
  } catch (e) { negFails.push('electro negative: ' + e.message); }
  try {
    let def = K.get('chem-bench-electro-pairs'), S = newState(def);
    const r1 = D(def, S, 'el_zn', 'beaker');
    if (!r1 || r1.handled || r1.tone !== 'warn' || O(S, 'el_zn').data.in) negFails.push('electro-pairs N1 insert without acid');
    D(def, S, 'b_h2so4', 'beaker'); D(def, S, 'el_zn', 'beaker'); D(def, S, 'el_cu', 'beaker');
    const r2 = def.act(S, O(S, 'galvo'), 'connect', 1000);
    if (!S.flags.connected || r2.tone === 'warn') negFails.push('electro-pairs setup connect failed');
    const r3 = A(def, S, 'el_fe', 'insert');
    if (!r3 || r3.tone !== 'warn' || O(S, 'el_fe').data.in || !S.flags.connected) negFails.push('electro-pairs N4 insert while connected');
    const r4 = A(def, S, 'el_cu', 'takeOut');
    if (!r4 || r4.tone !== 'warn' || !O(S, 'el_cu').data.in || !S.flags.connected) negFails.push('electro-pairs N5 takeOut before record');
    const r5 = A(def, S, 'beaker', 'empty');
    if (!r5 || r5.tone !== 'warn' || !O(S, 'beaker').data.contents.length) negFails.push('electro-pairs N7 empty with electrodes');
    const r6 = A(def, S, 'galvo', 'record', 1000);
    if (!r6 || r6.tone !== 'warn' || S.flags.trialResults.length) negFails.push('electro-pairs record before pointer stable');
    const r7 = def.blankDrop(S, O(S, 'waste'));
    if (!r7 || r7.tone !== 'bad' || O(S, 'waste').data.contents.join() !== 'waste_acid') negFails.push('electro-pairs N9 waste to sink');
    const r8 = D(def, S, 'el_fe', 'waste');
    if (!r8 || r8.handled || r8.tone !== 'warn' || O(S, 'el_fe').data.in) negFails.push('electro-pairs electrode to waste');
    if (def.result(S) != null) negFails.push('electro-pairs N8 result before four trials');
  } catch (e) { negFails.push('electro-pairs negative: ' + e.message); }
  try {
    let def = K.get('chem-bench-plating'), S = newState(def);
    A(def, S, 'b_nacl', 'pour'); A(def, S, 'el_nail', 'insert'); A(def, S, 'el_cu', 'insert'); const r = A(def, S, 'power', 'toggle');
    if (r.tone !== 'bad' || O(S, 'power').data.on) negFails.push('plating NaCl should fail');
  } catch (e) { negFails.push('plating negative: ' + e.message); }
  try {
    let def = K.get('chem-bench-electrolysis'), S = newState(def);
    A(def, S, 'b_nacl', 'pour'); A(def, S, 'el_pos', 'insert'); A(def, S, 'el_neg', 'insert');
    const rp = A(def, S, 'power', 'toggle');
    if (!rp || rp.tone !== 'bad' || O(S, 'power').data.on) negFails.push('electrolysis should reject NaCl');
    const rt = D(def, S, 'paper', 'el_pos');
    if (!rt || rt.tone !== 'warn' || S.flags.tested) negFails.push('electrolysis test before power should warn');
    const rc = A(def, S, 'beaker', 'clean');
    if (!rc || rc.tone !== 'warn') negFails.push('electrolysis clean should require taking out rods');
  } catch (e) { negFails.push('electrolysis negative: ' + e.message); }
  try {
    let def = K.get('chem-bench-electrolysis'), S = newState(def);
    A(def, S, 'b_cucl2', 'pour'); A(def, S, 'el_pos', 'insert'); A(def, S, 'el_neg', 'insert'); A(def, S, 'power', 'toggle');
    const rTakeOn = A(def, S, 'el_neg', 'takeOut'), rInsOn = A(def, S, 'el_pos', 'insert');
    if (!rTakeOn || rTakeOn.tone !== 'warn' || !O(S, 'el_neg').data.in || !O(S, 'power').data.on || !O(S, 'el_neg').data.coated || !O(S, 'el_pos').data.bubbles) negFails.push('electrolysis takeOut/insert while power on should warn without reset');
    if (!rInsOn || rInsOn.tone !== 'warn') negFails.push('electrolysis insert while power on should warn');
    const rPaperBeaker = D(def, S, 'paper', 'beaker');
    if (!rPaperBeaker || rPaperBeaker.tone !== 'warn' || S.flags.tested || O(S, 'paper').data.blue || !O(S, 'paper').data.wet) negFails.push('electrolysis paper into beaker should warn and stay unblue');
    if (def.result(S) != null) negFails.push('electrolysis result should be null while power on');
    const r = D(def, S, 'paper', 'el_neg');
    if (!r || r.tone !== 'warn' || S.flags.tested || O(S, 'paper').data.blue) negFails.push('electrolysis paper on cathode should reject');
    A(def, S, 'power', 'toggle');
    const rOffTest = D(def, S, 'paper', 'el_pos');
    if (!rOffTest || rOffTest.tone !== 'warn' || S.flags.tested || O(S, 'paper').data.blue) negFails.push('electrolysis test after power off should warn and stay unblue');
    A(def, S, 'el_pos', 'takeOut'); A(def, S, 'el_neg', 'takeOut'); A(def, S, 'beaker', 'clean');
    if (O(S, 'power').data.on || O(S, 'beaker').data.contents.length || O(S, 'ammeter').data.angle !== 0) negFails.push('electrolysis reset after taking out');
  } catch (e) { negFails.push('electrolysis S2 negative: ' + e.message); }
  try {
    let def = K.get('chem-bench-electrolysis'), S = newState(def);
    A(def, S, 'b_cucl2', 'pour'); A(def, S, 'el_pos', 'insert'); A(def, S, 'el_neg', 'insert');
    const rt0 = D(def, S, 'paper', 'el_pos');
    if (!rt0 || rt0.tone !== 'warn' || S.flags.tested || O(S, 'paper').data.blue) negFails.push('electrolysis test before power should warn');
  } catch (e) { negFails.push('electrolysis pre-power negative: ' + e.message); }
  try {
    let def = K.get('chem-bench-complex'), S = newState(def);
    const r1 = A(def, S, 'b_nh3', 'to-t2'), r2 = A(def, S, 'b_etoh', 'to-t2'), r3 = A(def, S, 'b_kscn', 'to-t4'), r4 = A(def, S, 'b_naoh', 'to-t1'), r5 = D(def, S, 'b_cuso4', 't3');
    if (!r1 || r1.tone !== 'warn' || S.flags.deep2) negFails.push('complex nh3 before precip should warn');
    if (!r2 || r2.tone !== 'warn' || S.flags.etoh2) negFails.push('complex ethanol before deep blue should warn');
    if (!r3 || r3.tone !== 'warn' || S.flags.red4) negFails.push('complex kscn before FeCl3 should warn');
    if (!r4 || r4.tone !== 'warn' || S.flags.oh2) negFails.push('complex NaOH on t1 should warn');
    if (!r5 || r5.tone !== 'warn' || S.flags.f3) negFails.push('complex CuSO4 on t3 should warn');
    if (def.result(S) != null) negFails.push('complex should not finish without steps');
  } catch (e) { negFails.push('complex negative: ' + e.message); }
  try {
    let def = K.get('chem-bench-mix'), S = newState(def);
    A(def, S, 'b_cuso4', 'pour'); A(def, S, 'b_naoh', 'pour');
    if (!O(S, 'beaker').data.precip) negFails.push('CuSO4+NaOH should give precipitate');
  } catch (e) { negFails.push('precip negative: ' + e.message); }
  try {
    let def = K.get('chem-hood-ester'), S = newState(def);
    const r = A(def, S, 'chips', 'add'); if (r.tone !== 'warn') negFails.push('ester order should reject chips first');
  } catch (e) { negFails.push('ester negative: ' + e.message); }
  try {
    let def = K.get('phy-modern'), S = newState(def);
    A(def, S, 'src', 'toggle'); A(def, S, 'src', 'up'); A(def, S, 'tube', 'metal'); // Zn -> Na with 420nm E=2.952 >2.29 photo
    const r = rec(def, S); if (!r.ok) negFails.push('modern should photo with Na at 420nm');
    let def2 = K.get('phy-modern'), S2 = newState(def2);
    A(def2, S2, 'src', 'toggle'); A(def2, S2, 'src', 'up'); A(def2, S2, 'src', 'down'); A(def2, S2, 'tube', 'metal'); A(def2, S2, 'tube', 'metal'); A(def2, S2, 'tube', 'metal'); // 400nm E=3.10 < Zn 3.30
    const r2 = def2.result(S2);
    if (r2 == null) negFails.push('modern Zn 400nm result should exist');
    else if (r2.ok) negFails.push('modern Zn 400nm should not photo');
  } catch (e) { negFails.push('modern negative: ' + e.message); }
  try {
    let def = K.get('chem-instrument-volflask'), S = newState(def);
    const r1 = A(def, S, 'dropper', 'drip');
    if (!r1 || r1.tone !== 'warn' || S.flags.exact) negFails.push('volflask should reject drip before near line');
    const r2 = A(def, S, 'beaker', 'pour');
    if (!r2 || r2.tone !== 'warn' || S.flags.poured) negFails.push('volflask should reject pouring before dissolving');
    A(def, S, 'bal', 'level'); A(def, S, 'paper', 'put'); A(def, S, 'bal', 'tare'); A(def, S, 'nacl', 'take'); D(def, S, 'paper', 'beaker'); A(def, S, 'wash', 'addWater'); A(def, S, 'rod', 'stir'); A(def, S, 'beaker', 'pour'); A(def, S, 'wash', 'washFlask');
    if (S.flags.nearLine || !S.flags.washed) negFails.push('volflask single wash should not jump to near line');
  } catch (e) { negFails.push('volflask negative: ' + e.message); }
  try {
    let def = K.get('bio-micro-plasmolysis'), S = newState(def);
    const r = D(def, S, 'sucrose', 'micro');
    if (!r || r.tone !== 'warn' || S.flags.sucroseAdded) negFails.push('plasmolysis should reject sucrose before viewing normal cells');
    D(def, S, 'mslide', 'micro'); A(def, S, 'micro', 'light'); A(def, S, 'micro', 'coarseUp'); A(def, S, 'micro', 'coarseUp'); A(def, S, 'micro', 'coarseUp'); A(def, S, 'micro', 'toHigh'); A(def, S, 'micro', 'fineUp'); A(def, S, 'micro', 'fineUp');
    D(def, S, 'sucrose', 'micro');
    const r2 = D(def, S, 'water', 'micro');
    if (!r2 || r2.tone !== 'warn' || S.flags.waterAdded) negFails.push('plasmolysis should reject water before sucrose draw');
  } catch (e) { negFails.push('plasmolysis negative: ' + e.message); }
  try {
    let def = K.get('chem-bench-equilibrium'), S = newState(def);
    const r1 = D(def, S, 'b_fecl3', 't1');
    if (!r1 || r1.tone !== 'warn' || S.flags.feAdded || O(S, 't1').data.liquidColor[0] !== 202) negFails.push('equil should reject FeCl3 onto tube 1');
    const r2 = D(def, S, 'wash', 't2');
    if (!r2 || r2.tone !== 'warn') negFails.push('equil should reject water into tube');
    const r3 = D(def, S, 't2', 'rack');
    if (!r3 || !r3.handled || Math.abs(O(S, 't2').x - O(S, 't2').homeX) > 1e-6) negFails.push('test tube should return to rack');
  } catch (e) { negFails.push('equil negative: ' + e.message); }
  try {
    let def = K.get('phy-mech-spring'), S = newState(def);
    const r1 = D(def, S, 'weights', 'spring');
    if (!r1 || r1.tone !== 'warn' || O(S, 'spring').data.load !== 0) negFails.push('spring should reject hanging before zero');
    A(def, S, 'spring', 'zero');
    for (let i = 0; i < 4; i++) D(def, S, 'weights', 'spring');
    const r2 = D(def, S, 'weights', 'spring');
    if (!r2 || r2.tone !== 'warn' || O(S, 'spring').data.load !== 4) negFails.push('spring should reject 5th weight');
    const r3 = A(def, S, 'spring', 'reset');
    if (O(S, 'spring').data.load !== 0) negFails.push('spring reset failed ' + (r3 && r3.msg));
  } catch (e) { negFails.push('spring negative: ' + e.message); }
  try {
    let def = K.get('chem-bench-titration'), S = newState(def);
    A(def, S, 'burette', 'check'); A(def, S, 'burette', 'zero'); D(def, S, 'phenol', 'flask');
    const r1 = A(def, S, 'burette', 'fast');
    if (!r1 || r1.tone !== 'warn' || S.flags.v !== 0) negFails.push('titration should reject drop before flask placed');
    D(def, S, 'flask', 'stand');
    const r2 = A(def, S, 'burette', 'half');
    if (!r2 || r2.tone !== 'warn' || S.flags.endpoint) negFails.push('titration should reject half before 20 mL');
    A(def, S, 'burette', 'fast');
    if (S.flags.v !== 19) negFails.push('titration fast should stop at 19.00: ' + S.flags.v);
  } catch (e) { negFails.push('titration negative: ' + e.message); }
  try {
    let def = K.get('bio-prep-catalase'), S = newState(def);
    const r1 = D(def, S, 'liver', 't3');
    if (!r1 || r1.tone !== 'warn' || S.flags.liver || O(S, 't3').data.gas) negFails.push('catalase should reject liver on tube 3');
    const r2 = D(def, S, 'fe', 't3');
    if (!r2 || !r2.handled || !S.flags.fe) negFails.push('catalase Fe on tube 3 should work');
    D(def, S, 't2', 'bath');
    const r3 = A(def, S, 'bath', 'takeOut');
    if (!r3 || O(S, 't2').hidden || O(S, 'bath').data.running || !S.flags.t2heated || !O(S, 'bath').data.noTubes) negFails.push('catalase takeOut failed ' + (r3 && r3.msg));
  } catch (e) { negFails.push('catalase negative: ' + e.message); }
  try {
    let def = K.get('chem-bench-rate'), S = newState(def);
    const r1 = D(def, S, 'acid', 't2');
    if (!r1 || r1.tone !== 'warn' || S.flags.t2done) negFails.push('rate should reject acid into t2 before 60C preheat');
    const r2 = D(def, S, 't1', 'bath');
    if (!r2 || r2.tone !== 'warn' || S.flags.t2bath) negFails.push('rate should reject tube 1 into water bath');
    D(def, S, 't2', 'bath');
    const r3 = D(def, S, 'acid', 't2');
    if (!r3 || r3.tone !== 'warn' || S.flags.t2done) negFails.push('rate should reject acid into t2 before tube 1 control');
    const r4 = D(def, S, 'acid', 't1');
    if (!r4 || !r4.handled) negFails.push('rate acid into t1 failed');
    const r5 = D(def, S, 'acid', 't1');
    if (!r5 || r5.tone !== 'warn') negFails.push('rate should reject second acid into t1');
    const r6 = D(def, S, 'acid', 'bath');
    if (!r6 || !r6.handled || !S.flags.t2done || O(S, 'bath').data.tubeColor[0] !== 242) negFails.push('rate should accept acid dropped onto bath with t2 inside');
  } catch (e) { negFails.push('rate negative: ' + e.message); }
  try {
    let def = K.get('bio-prep-pigment'), S = newState(def);
    const r1 = A(def, S, 'mortar', 'grind');
    if (!r1 || r1.tone !== 'warn' || S.flags.grind) negFails.push('pigment should reject grind before ethanol');
    D(def, S, 'ethanol', 'mortar');
    const r2 = A(def, S, 'mortar', 'grind');
    if (!r2 || r2.tone !== 'warn' || S.flags.grind) negFails.push('pigment should reject grind before caco3');
    const r3 = D(def, S, 'rod', 'strip');
    if (!r3 || r3.tone !== 'warn' || S.flags.origin) negFails.push('pigment should reject rod to strip before dipping');
    const r4 = D(def, S, 'strip', 'beaker');
    if (!r4 || r4.tone !== 'warn' || S.flags.soaked) negFails.push('pigment should reject strip into beaker before drawing origin');
    const r5 = D(def, S, 'ethanol', 'beaker');
    if (!r5 || r5.tone !== 'warn') negFails.push('pigment should reject ethanol into beaker');
  } catch (e) { negFails.push('pigment negative: ' + e.message); }
  try {
    let def = K.get('chem-rate-catalyst'), S = newState(def);
    const r0 = D(def, S, 'b_fecl3', 't1');
    if (!r0 || r0.tone !== 'warn' || S.flags.feAdded) negFails.push('catalyst FeCl3 on t1 should warn');
    const r1 = A(def, S, 't1', 'observe');
    if (!r1 || r1.tone !== 'warn' || S.flags.ctrlObs) negFails.push('catalyst observe before H2O2 should warn');
    D(def, S, 'b_h2o2', 't1');
    const r2 = D(def, S, 'b_h2o2', 't1');
    if (!r2 || r2.tone !== 'warn' || O(S, 't1').data.level !== 0.36) negFails.push('catalyst duplicate H2O2 should warn');
    const r3 = D(def, S, 'b_fecl3', 't2');
    if (!r3 || r3.tone !== 'warn' || S.flags.feAdded) negFails.push('catalyst FeCl3 before full H2O2 should warn');
    D(def, S, 'b_h2o2', 't2'); D(def, S, 'b_h2o2', 't3');
    const r4 = D(def, S, 'b_fecl3', 't2');
    if (!r4 || r4.tone !== 'warn' || S.flags.feAdded) negFails.push('catalyst FeCl3 before blank control should warn');
    A(def, S, 't1', 'observe');
    const r5 = D(def, S, 'b_mno2', 'spatula');
    if (!r5 || r5.tone !== 'warn' || S.flags.loaded) negFails.push('catalyst MnO2 before FeCl3 compare should warn');
    D(def, S, 'b_fecl3', 't2');
    const r6 = D(def, S, 'b_mno2', 't3');
    if (!r6 || r6.tone !== 'warn' || S.flags.mnAdded) negFails.push('catalyst wide bottle on tube should warn');
    const r7 = D(def, S, 'spatula', 't3');
    if (!r7 || r7.tone !== 'warn' || S.flags.mnAdded) negFails.push('catalyst empty spatula should warn');
    D(def, S, 'b_mno2', 'spatula');
    const r8 = D(def, S, 'spatula', 't2');
    if (!r8 || r8.tone !== 'warn' || S.flags.mnAdded) negFails.push('catalyst MnO2 on t2 should warn');
    if (def.result(S) != null) negFails.push('catalyst should not finish before MnO2 reaches t3');
  } catch (e) { negFails.push('catalyst negative: ' + e.message); }
  try {
    let def = K.get('chem-bench-hydrolysis'), S = newState(def);
    const rc = A(def, S, 'b_fecl3sat', 'to-beaker'); if (!rc || rc.tone !== 'warn' || S.flags.colloid) negFails.push('hydrolysis FeCl3 before boiling action should warn');
    const r1 = A(def, S, 'lamp', 'heat'); if (!r1 || r1.tone !== 'warn' || O(S, 'lamp').data.lit) negFails.push('hydrolysis heat before water should warn');
    D(def, S, 'wash', 'beaker'); A(def, S, 'lamp', 'heat'); def.tick(S, (K.nowSec() + 1.5) * 1000);
    const r2 = A(def, S, 'lamp', 'snuff'); if (!r2 || r2.tone !== 'warn' || S.flags.colloidDone || !O(S, 'lamp').data.lit) negFails.push('hydrolysis snuff before colloid should warn');
    const r3 = D(def, S, 'b_h2so4c', 't2'); if (!r3 || r3.tone !== 'warn' || S.flags.acidAdded) negFails.push('hydrolysis H2SO4 on t2 should warn');
    A(def, S, 'b_fecl3sat', 'to-beaker'); A(def, S, 'lamp', 'snuff'); A(def, S, 'b_h2so4c', 'to-t3');
    D(def, S, 'rod', 'b_na2co3'); A(def, S, 'rod', 'to-ph-rod'); D(def, S, 'rod', 'b_fecl3'); A(def, S, 'rod', 'to-ph-rod');
    const r4 = A(def, S, 't4', 'to-bath'); if (!r4 || r4.tone !== 'warn' || S.flags.sodaHot) negFails.push('hydrolysis cold tube action should warn');
    const r5 = D(def, S, 'b_fecl3sat', 'phPaper'); if (!r5 || r5.tone !== 'warn') negFails.push('hydrolysis FeCl3sat on phPaper should warn');
    const r6 = D(def, S, 'b_na2co3', 't1'); if (!r6 || r6.tone !== 'warn') negFails.push('hydrolysis Na2CO3 on tube should warn');
    if (def.result(S) != null) negFails.push('hydrolysis should not finish without bath');
  } catch (e) { negFails.push('hydrolysis negative: ' + e.message); }
  try {
    let def = K.get('chem-sugar'), S = newState(def);
    const r1 = D(def, S, 'b_iodine', 't1');
    if (!r1 || r1.tone !== 'warn' || S.flags.t1Iodine) negFails.push('sugar iodine on t1 before hydrolysis should warn');
    const r2 = D(def, S, 'b_h2so4', 't2');
    if (!r2 || r2.tone !== 'warn' || S.flags.t2Acid) negFails.push('sugar acid on t2 should warn');
    const r3 = D(def, S, 't1', 'bath');
    if (!r3 || r3.tone !== 'warn' || S.flags.t1Bath || O(S, 't1').hidden) negFails.push('sugar t1 into bath before acid should warn');
    const r4 = D(def, S, 'b_naoh', 't1');
    if (!r4 || r4.tone !== 'warn' || S.flags.t1Neutral) negFails.push('sugar NaOH before hydrolysis should warn');
    D(def, S, 'b_iodine', 'dish'); D(def, S, 'b_h2so4', 't1'); D(def, S, 'b_h2so4', 't5');
    const r5 = D(def, S, 't2', 'bath');
    if (!r5 || r5.tone !== 'warn' || S.flags.t2Bath) negFails.push('sugar t2 into hydrolysis bath should warn');
    D(def, S, 't1', 'bath'); D(def, S, 't5', 'bath'); A(def, S, 'bath', 'hydrolyze');
    const r6 = A(def, S, 'bath', 'temp65');
    if (!r6 || r6.tone !== 'warn' || Number(O(S, 'bath').data.temp) !== 80) negFails.push('sugar temp change with tubes should warn');
    A(def, S, 'bath', 'takeOut');
    const r7 = D(def, S, 'b_naoh', 't1');
    if (!r7 || r7.tone !== 'warn' || S.flags.t1Neutral) negFails.push('sugar NaOH before iodine test should warn');
    const r8 = D(def, S, 'b_cuoh2', 't1');
    if (!r8 || r8.tone !== 'warn' || S.flags.t1Cu) negFails.push('sugar Cu(OH)2 before neutralizing t1 should warn');
    D(def, S, 'b_iodine', 't1');
    const r9 = D(def, S, 'b_agnh3', 't5');
    if (!r9 || r9.tone !== 'warn' || S.flags.t5Ag) negFails.push('sugar Ag(NH3)2OH on t5 before NaOH should warn');
    const r10 = D(def, S, 'b_cuoh2', 't2');
    if (!r10 || r10.tone !== 'warn' || S.flags.t2Cu) negFails.push('sugar Cu(OH)2 on t2 should warn');
    const r11 = D(def, S, 'b_iodine', 't2');
    if (!r11 || r11.tone !== 'warn') negFails.push('sugar iodine on t2 should warn');
    const r12 = D(def, S, 'b_agnh3', 't1');
    if (!r12 || r12.tone !== 'warn') negFails.push('sugar Ag(NH3)2OH on t1 should warn');
    D(def, S, 'b_naoh', 't1'); D(def, S, 'b_cuoh2', 't1'); D(def, S, 'b_cuoh2', 't3'); D(def, S, 'b_cuoh2', 't4');
    const r13 = D(def, S, 't2', 'bath');
    if (!r13 || r13.tone !== 'warn' || S.flags.t2Bath) negFails.push('sugar t2 into 80C brick bath should warn');
    D(def, S, 't1', 'bath'); D(def, S, 't3', 'bath'); D(def, S, 't4', 'bath');
    const r14 = A(def, S, 'bath', 'temp65');
    if (!r14 || r14.tone !== 'warn' || Number(O(S, 'bath').data.temp) !== 80) negFails.push('sugar temp65 with brick tubes should warn');
    if (def.result(S) != null) negFails.push('sugar should not finish before brick heat');
    A(def, S, 'bath', 'brickHeat'); A(def, S, 'bath', 'takeOut');
    const r15 = A(def, S, 'bath', 'silverHeat');
    if (!r15 || r15.tone !== 'warn' || S.flags.silverHeated) negFails.push('sugar silverHeat without silver tubes should warn');
    const r16 = D(def, S, 'b_agnh3', 't5');
    if (!r16 || r16.tone !== 'warn' || S.flags.t5Ag) negFails.push('sugar Ag(NH3)2OH on t5 after brick before NaOH should warn');
    D(def, S, 'b_agnh3', 't2'); D(def, S, 'b_naoh', 't5'); D(def, S, 'b_agnh3', 't5'); A(def, S, 'bath', 'temp65');
    D(def, S, 't2', 'bath');
    const r17 = A(def, S, 'bath', 'silverHeat');
    if (!r17 || r17.tone !== 'warn' || S.flags.silverHeated) negFails.push('sugar silverHeat with only t2 should warn');
    D(def, S, 't5', 'bath'); A(def, S, 'bath', 'silverHeat'); A(def, S, 'bath', 'takeOut');
    const r18 = D(def, S, 't1', 't3');
    if (!r18 || r18.tone !== 'warn') negFails.push('sugar tube-to-tube pour should warn');
    const r19 = D(def, S, 'b_naoh', 'bath');
    if (!r19 || r19.tone !== 'warn' || O(S, 'b_naoh').x !== O(S, 'b_naoh').homeX || O(S, 'b_naoh').z !== O(S, 'b_naoh').homeZ) negFails.push('sugar reagent onto bath should warn and home');
    if (def.result(S) == null) negFails.push('sugar should finish after full flow');
  } catch (e) { negFails.push('sugar negative: ' + e.message); }
  try {
    let def = K.get('chem-functional-groups'), S = newState(def);
    const r1 = D(def, S, 'b_bromine', 't2');
    if (!r1 || r1.tone !== 'warn' || S.flags.t1Bromine || O(S, 't1').data.liquidColor.join() !== '238,234,226') negFails.push('fg bromine on t2 should warn');
    const r2 = D(def, S, 'b_fecl3', 't1');
    if (!r2 || r2.tone !== 'warn' || S.flags.t2Fe) negFails.push('fg FeCl3 on t1 should warn');
    const r3 = D(def, S, 't3', 'bath');
    if (!r3 || r3.tone !== 'warn' || S.flags.t3Bath || O(S, 't3').hidden) negFails.push('fg t3 into bath before Ag should warn');
    const r4 = A(def, S, 'bath', 'silverHeat');
    if (!r4 || r4.tone !== 'warn' || S.flags.silverHeated) negFails.push('fg silverHeat without t3 in bath should warn');
    const r5 = A(def, S, 'bath', 'temp80');
    if (!r5 || r5.tone !== 'warn' || Number(O(S, 'bath').data.temp) !== 65) negFails.push('fg temp80 before silverTaken should warn');
    const r6 = D(def, S, 'b_cuoh2', 't4');
    if (!r6 || r6.tone !== 'warn' || S.flags.t4Cu) negFails.push('fg CuOH2 t4 before Ag should warn');
    const r7 = D(def, S, 'b_agnh3', 't4');
    if (!r7 || r7.tone !== 'warn' || S.flags.t3Ag) negFails.push('fg Ag(NH3)2OH on t4 should warn');
    D(def, S, 'b_agnh3', 't3');
    const r8 = D(def, S, 't4', 'bath');
    if (!r8 || r8.tone !== 'warn' || S.flags.t4Bath) negFails.push('fg t4 into bath before silverTaken should warn');
    D(def, S, 't3', 'bath'); A(def, S, 'bath', 'silverHeat');
    const r9 = D(def, S, 't4', 'bath');
    if (!r9 || r9.tone !== 'warn' || S.flags.t4Bath) negFails.push('fg t4 into bath during silver heating should warn');
    const r10 = A(def, S, 'bath', 'brickHeat');
    if (!r10 || r10.tone !== 'warn' || S.flags.brickHeated) negFails.push('fg brickHeat during silver should warn');
    A(def, S, 'bath', 'takeOut');
    D(def, S, 'b_cuoh2', 't4');
    const r11 = D(def, S, 't4', 'bath');
    if (!r11 || r11.tone !== 'warn' || S.flags.t4Bath) negFails.push('fg t4 into 65C bath should warn');
    A(def, S, 'bath', 'temp80'); D(def, S, 't4', 'bath'); A(def, S, 'bath', 'brickHeat');
    const r12 = A(def, S, 'bath', 'temp65');
    if (!r12 || r12.tone !== 'warn' || Number(O(S, 'bath').data.temp) !== 80) negFails.push('fg temp65 with brick tube should warn');
    const r13 = A(def, S, 'bath', 'silverHeat');
    if (!r13 || r13.tone !== '' || !/已经完成/.test(r13.msg) || !S.flags.silverHeated) negFails.push('fg duplicate silverHeat should be no-op');
    A(def, S, 'bath', 'takeOut');
    const r14 = D(def, S, 'b_litmus', 't6');
    if (!r14 || r14.tone !== 'warn' || S.flags.t5Litmus) negFails.push('fg litmus on t6 should warn');
    const r15 = D(def, S, 'b_na2co3', 't5');
    if (!r15 || r15.tone !== 'warn' || S.flags.t5Na2co3) negFails.push('fg Na2CO3 before litmus should warn');
    D(def, S, 'b_litmus', 't5'); D(def, S, 'b_na2co3', 't5');
    const r16 = D(def, S, 'b_litmus', 't5');
    if (!r16 || r16.tone !== 'warn') negFails.push('fg litmus after Na2CO3 should warn');
    const r17 = D(def, S, 'na_piece', 't5');
    if (!r17 || r17.tone !== 'warn' || S.flags.naAdded || O(S, 'na_piece').hidden || O(S, 'na_piece').x !== O(S, 'na_piece').homeX) negFails.push('fg Na on t5 should warn and home');
    const r18 = D(def, S, 'b_ethanol', 't6');
    if (!r18 || r18.tone !== 'warn' || O(S, 'b_ethanol').x !== O(S, 'b_ethanol').homeX) negFails.push('fg ethanol bottle onto t6 should warn and home');
    const r19 = D(def, S, 'b_phenol', 't1');
    if (!r19 || r19.tone !== 'warn') negFails.push('fg phenol bottle onto t1 should warn');
    const r20 = D(def, S, 't1', 't2');
    if (!r20 || r20.tone !== 'warn' || O(S, 't1').x !== O(S, 't1').homeX) negFails.push('fg tube-to-tube should warn');
    const r21 = D(def, S, 'b_na2co3', 'bath');
    if (!r21 || r21.tone !== 'warn' || O(S, 'b_na2co3').x !== O(S, 'b_na2co3').homeX || O(S, 'b_na2co3').z !== O(S, 'b_na2co3').homeZ) negFails.push('fg reagent onto bath should warn and home');
    const r22 = D(def, S, 'b_phenol', 'na_piece');
    if (!r22 || r22.tone !== 'warn' || O(S, 'b_phenol').x !== O(S, 'b_phenol').homeX) negFails.push('fg reagent onto sodium should warn and home');
    if (def.result(S) != null) negFails.push('fg should not finish before sodium and FeCl3');
    D(def, S, 'b_bromine', 't1');
    D(def, S, 'na_piece', 't6');
    const r23 = D(def, S, 'na_piece', 't6');
    if (!r23 || r23.tone !== '' || O(S, 't6').data.liquidColor.join() !== '226,238,242') negFails.push('fg duplicate Na should be no-op');
    D(def, S, 'b_fecl3', 't2');
    if (def.result(S) == null) negFails.push('fg should finish after full flow');
    const r24 = A(def, S, 'bath', 'temp65');
    if (!r24 || r24.tone !== 'warn') negFails.push('fg temp65 after brickTaken should warn');
    const r25 = A(def, S, 'rackA', 'tidy');
    if (!r25 || r25.tone !== 'ok') negFails.push('fg rack tidy should work');
  } catch (e) { negFails.push('fg negative: ' + e.message); }
  try {
    let def = K.get('chem-flame-test'), S = newState(def);
    const r1 = D(def, S, 'wire', 'b_na2co3');
    if (!r1 || r1.tone !== 'warn' || S.flags.loaded || O(S, 'wire').data.sample) negFails.push('flame load before clean should warn');
    A(def, S, 'burner', 'ignite');
    const r2 = D(def, S, 'wire', 'burner');
    if (!r2 || r2.tone !== 'warn' || S.flags.cleanedOnce || S.flags.inFlame) negFails.push('flame dry dirty wire on burner should warn');
    const r3 = D(def, S, 'wire', 'wash');
    if (!r3 || r3.tone !== 'ok' || !S.flags.wireWet) negFails.push('flame wash should work');
    const r4 = D(def, S, 'wire', 'b_na2co3');
    if (!r4 || r4.tone !== 'warn' || S.flags.loaded) negFails.push('flame load while wet should warn');
    D(def, S, 'wire', 'burner');
    if (!S.flags.wireClean || S.flags.wireWet || !S.flags.cleanedOnce || !S.flags.inFlame) negFails.push('flame clean burn state wrong');
    const r5 = D(def, S, 'wire', 'b_na2co3');
    if (!r5 || r5.tone !== 'ok' || S.flags.loaded !== 'na' || S.flags.inFlame) negFails.push('flame Na load after clean should work');
    D(def, S, 'wire', 'burner');
    if (!S.flags.observed.na || O(S, 'burner').data.flameKey !== 'na') negFails.push('flame Na burn state wrong');
    const r6 = D(def, S, 'wire', 'b_k2co3');
    if (!r6 || r6.tone !== 'warn' || S.flags.loaded !== 'na' || S.flags.observed.k) negFails.push('flame load K with Na residue should warn');
    const r7 = A(def, S, 'burner', 'tidy');
    if (!r7 || r7.tone !== 'warn' || S.flags.tidied) negFails.push('flame tidy early should warn');
    D(def, S, 'wire', 'wash'); D(def, S, 'wire', 'burner'); D(def, S, 'wire', 'b_k2co3');
    const r8 = D(def, S, 'wire', 'burner');
    if (!r8 || r8.tone !== 'warn' || S.flags.observed.k || !S.flags.kMasked || O(S, 'burner').data.flameKey !== 'kMask' || O(S, 'burner').data.flameColor.join() !== '255,196,88') negFails.push('flame K without cobalt glass should warn and mask purple');
    const r9 = D(def, S, 'cglass', 'burner');
    if (!r9 || r9.tone !== 'ok' || !S.flags.observed.k || O(S, 'burner').data.flameKey !== 'k' || O(S, 'burner').data.flameColor.join() !== '172,82,220') negFails.push('flame cobalt glass should reveal K purple');
    const r10 = A(def, S, 'cglass', 'removeGlass');
    if (!r10 || r10.tone !== 'warn' || O(S, 'burner').data.flameKey !== 'kMask' || !S.flags.observed.k) negFails.push('flame remove glass should mask K again but keep observed');
    A(def, S, 'cglass', 'view'); D(def, S, 'wire', 'wash');
    if (S.flags.viewing || O(S, 'cglass').data.viewing || O(S, 'cglass').x !== O(S, 'cglass').homeX) negFails.push('flame glass should home after K wire washed');
    const r11 = D(def, S, 'cglass', 'wash');
    if (!r11 || r11.tone !== 'warn' || O(S, 'cglass').x !== O(S, 'cglass').homeX) negFails.push('flame glass on wash should warn and home');
    const r12 = D(def, S, 'wire', 'cglass');
    if (!r12 || r12.tone !== 'warn' || O(S, 'wire').x !== O(S, 'wire').homeX) negFails.push('flame wire on glass should warn and home');
    if (def.result(S) != null) negFails.push('flame should not finish early');
    let def2 = K.get('chem-flame-test'), S2 = newState(def2);
    A(def2, S2, 'burner', 'ignite');
    D(def2, S2, 'wire', 'wash'); D(def2, S2, 'wire', 'burner'); D(def2, S2, 'wire', 'b_na2co3'); D(def2, S2, 'wire', 'burner');
    const b1 = def2.blankDrop(S2, O(S2, 'wire'));
    if (!b1 || !b1.handled || b1.tone !== 'warn' || S2.flags.inFlame || O(S2, 'wire').data.inFlame || O(S2, 'burner').data.flameKey !== 'base' || !S2.flags.loaded || !S2.flags.observed.na) negFails.push('flame blankDrop wire extract wrong');
    D(def2, S2, 'wire', 'wash'); D(def2, S2, 'wire', 'burner'); D(def2, S2, 'wire', 'b_k2co3');
    A(def2, S2, 'cglass', 'view'); D(def2, S2, 'wire', 'burner');
    if (!S2.flags.observed.k || !S2.flags.viewing || O(S2, 'burner').data.flameKey !== 'k') negFails.push('flame blankDrop K setup failed');
    const b2 = def2.blankDrop(S2, O(S2, 'cglass'));
    if (!b2 || !b2.handled || b2.tone !== 'warn' || S2.flags.viewing || O(S2, 'cglass').data.viewing || O(S2, 'burner').data.flameKey !== 'kMask' || O(S2, 'burner').data.flameColor.join() !== '255,196,88') negFails.push('flame blankDrop glass mask wrong');
  } catch (e) { negFails.push('flame negative: ' + e.message); }
  try {
    let def = K.get('chem-fuel-cell'), S = newState(def);
    const r0 = A(def, S, 'rod_h2', 'insert');
    if (!r0 || r0.tone !== 'warn' || S.flags.inH2 || O(S, 'rod_h2').data.in || O(S, 'rod_h2').data.raiseY != null) negFails.push('fuel rod before liquid should warn');
    const r1 = A(def, S, 'sw', 'toggle');
    if (!r1 || r1.tone !== 'warn' || O(S, 'sw').data.closed) negFails.push('fuel switch before electrolysis should warn');
    const rp = D(def, S, 'b_na2so4', 'utube');
    if (!rp || !rp.handled || rp.tone !== 'ok' || !S.flags.filled) negFails.push('fuel pour drop failed');
    const r2 = A(def, S, 'rod_h2', 'insert');
    if (!r2 || r2.tone !== 'warn' || S.flags.inH2 || O(S, 'rod_h2').data.in) negFails.push('fuel rod before phenol should warn');
    D(def, S, 'phenol', 'utube');
    const rDropBad = D(def, S, 'phenol', 'power');
    if (!rDropBad || rDropBad.tone !== 'warn' || O(S, 'phenol').x !== O(S, 'phenol').homeX) negFails.push('fuel bottle onto power should warn and home');
    D(def, S, 'rod_h2', 'utube'); D(def, S, 'rod_o2', 'utube');
    const rSw = A(def, S, 'sw', 'toggle');
    if (!rSw || rSw.tone !== 'warn' || O(S, 'sw').data.closed || S.flags.discharged) negFails.push('fuel switch before electrolysis with rods should warn');
    A(def, S, 'power', 'toggle');
    if (!O(S, 'power').data.on) negFails.push('fuel power on failed');
    const rSw2 = A(def, S, 'sw', 'toggle');
    if (!rSw2 || rSw2.tone !== 'warn' || O(S, 'sw').data.closed) negFails.push('fuel switch while power on should warn');
    const rTake = A(def, S, 'rod_h2', 'takeOut');
    if (!rTake || rTake.tone !== 'warn' || !O(S, 'rod_h2').data.in) negFails.push('fuel takeOut while power on should warn');
    const sx = O(S, 'rod_h2').x, sz = O(S, 'rod_h2').z; O(S, 'rod_h2').x += 0.25; O(S, 'rod_h2').z += 0.1;
    const rb = def.blankDrop(S, O(S, 'rod_h2'));
    if (!rb || !rb.handled || rb.tone !== 'warn' || !O(S, 'rod_h2').data.in || Math.abs(O(S, 'rod_h2').x - sx) > 1e-6 || Math.abs(O(S, 'rod_h2').z - sz) > 1e-6) negFails.push('fuel blankDrop rod while power on should warn and reseat');
    A(def, S, 'power', 'toggle');
    if (O(S, 'power').data.on || !S.flags.powerOffAfter) negFails.push('fuel power off failed');
    const rb2 = def.blankDrop(S, O(S, 'rod_h2'));
    if (!rb2 || !rb2.handled || rb2.tone !== 'warn' || !O(S, 'rod_h2').data.in) negFails.push('fuel blankDrop after electrolysis should warn before discharge');
    const rt = A(def, S, 'utube', 'tidy');
    if (!rt || rt.tone !== 'warn' || S.flags.tidied) negFails.push('fuel tidy early should warn');
    if (def.result(S) != null) negFails.push('fuel cell should not finish before discharge');
    A(def, S, 'sw', 'toggle');
    const rOpen = A(def, S, 'sw', 'toggle');
    if (!rOpen || rOpen.tone !== 'ok' || O(S, 'sw').data.closed || O(S, 'meter').data.needle !== 0) negFails.push('fuel switch reopen failed');
    const rTidy = A(def, S, 'utube', 'tidy');
    if (!rTidy || rTidy.tone !== 'ok' || !S.flags.tidied || O(S, 'rod_h2').data.in) negFails.push('fuel tidy after discharge failed');
    const rRes = rec(def, S);
    if (!rRes || !rRes.ok) negFails.push('fuel result missing after full flow');
  } catch (e) { negFails.push('fuel cell negative: ' + e.message); }
  try {
    let def = K.get('chem-ethanol-acetic'), S = newState(def);
    const r0 = A(def, S, 'combDish', 'light');
    if (!r0 || r0.tone !== 'warn' || S.flags.combLit) negFails.push('ethacid light before observe should warn');
    const r1 = A(def, S, 'lamp', 'lightLamp');
    if (!r1 || r1.tone !== 'warn' || O(S, 'lamp').data.lit) negFails.push('ethacid lamp before combustion should warn');
    const r2 = A(def, S, 'wire', 'heatWire');
    if (!r2 || r2.tone !== 'warn' || O(S, 'wire').data.inFlame) negFails.push('ethacid wire before lamp should warn');
    A(def, S, 'combDish', 'observe'); A(def, S, 'combDish', 'light');
    const r3 = A(def, S, 'combDish', 'putOut');
    if (!r3 || r3.tone !== 'warn' || S.flags.combOut) negFails.push('ethacid putOut before mist/CO2 should warn');
    const r4 = D(def, S, 'b_caoh2', 'beaker');
    if (!r4 || r4.tone !== 'warn' || S.flags.combCO2 || O(S, 'b_caoh2').x !== O(S, 'b_caoh2').homeX) negFails.push('ethacid lime before mist should warn');
    A(def, S, 'combDish', 'cover');
    const r5 = D(def, S, 'b_litmus', 'beaker');
    if (!r5 || r5.tone !== 'warn' || S.flags.acidLitmus || O(S, 'b_litmus').x !== O(S, 'b_litmus').homeX) negFails.push('ethacid litmus onto beaker should warn');
    const r6 = D(def, S, 'b_na2co3', 'beaker');
    if (!r6 || r6.tone !== 'warn' || O(S, 'b_na2co3').x !== O(S, 'b_na2co3').homeX) negFails.push('ethacid carbonate onto beaker should warn');
    const r6b = D(def, S, 'b_caoh2', 'tAc');
    if (!r6b || r6b.tone !== 'warn' || S.flags.combCO2 || O(S, 'b_caoh2').x !== O(S, 'b_caoh2').homeX) negFails.push('ethacid lime onto tAc should warn');
    D(def, S, 'b_caoh2', 'beaker'); A(def, S, 'combDish', 'putOut');
    const r7 = D(def, S, 'b_ethanol', 'tEst');
    if (!r7 || r7.tone !== 'warn' || S.flags.stage !== 0 || O(S, 'b_ethanol').x !== O(S, 'b_ethanol').homeX) negFails.push('ethacid ethanol before copper/acid should warn');
    const r8 = A(def, S, 'wire', 'insertTube');
    if (!r8 || r8.tone !== 'warn' || S.flags.cuCycles !== 0 || O(S, 'wire').data.inTube) negFails.push('ethacid insert copper before oxidize should warn');
    A(def, S, 'lamp', 'lightLamp'); A(def, S, 'wire', 'heatWire'); D(def, S, 'wire', 'tOx'); A(def, S, 'wire', 'takeWire');
    A(def, S, 'wire', 'heatWire'); D(def, S, 'wire', 'tOx'); A(def, S, 'wire', 'takeWire');
    const r9 = D(def, S, 'b_na2co3', 'tAc');
    if (!r9 || r9.tone !== 'warn' || S.flags.acidGas || O(S, 'b_na2co3').x !== O(S, 'b_na2co3').homeX) negFails.push('ethacid carbonate before litmus should warn');
    D(def, S, 'b_litmus', 'tAc'); D(def, S, 'b_na2co3', 'tAc');
    const rs1 = D(def, S, 'chips', 'tEst');
    if (!rs1 || rs1.tone !== 'warn' || S.flags.stage !== 0 || O(S, 'chips').x !== O(S, 'chips').homeX) negFails.push('ethacid chips before ethanol should warn');
    const rs2 = D(def, S, 'b_glacial', 'tEst');
    if (!rs2 || rs2.tone !== 'warn' || S.flags.stage !== 0 || O(S, 'b_glacial').x !== O(S, 'b_glacial').homeX) negFails.push('ethacid glacial before ethanol should warn');
    D(def, S, 'b_ethanol', 'tEst');
    const rs3 = D(def, S, 'b_h2so4c', 'tEst');
    if (!rs3 || rs3.tone !== 'warn' || S.flags.stage !== 1 || O(S, 'b_h2so4c').x !== O(S, 'b_h2so4c').homeX) negFails.push('ethacid h2so4 before chips should warn');
    D(def, S, 'chips', 'tEst');
    const rs4 = D(def, S, 'b_glacial', 'tEst');
    if (!rs4 || rs4.tone !== 'warn' || S.flags.stage !== 2) negFails.push('ethacid glacial before h2so4 should warn');
    D(def, S, 'b_h2so4c', 'tEst');
    const rs5 = A(def, S, 'lamp', 'heatEster');
    if (!rs5 || rs5.tone !== 'warn' || S.flags.esterified || Math.abs(O(S, 'lamp').x - O(S, 'lamp').homeX) > 1e-9) negFails.push('ethacid heat before glacial should warn');
    const rs6 = D(def, S, 'esterTube', 'tEst');
    if (!rs6 || rs6.tone !== 'warn' || S.flags.rigged || O(S, 'esterTube').x !== O(S, 'esterTube').homeX) negFails.push('ethacid mount before stage4 should warn');
    const rs7 = D(def, S, 'b_acetic', 'tEst');
    if (!rs7 || rs7.tone !== 'warn' || S.flags.stage !== 3 || O(S, 'b_acetic').x !== O(S, 'b_acetic').homeX) negFails.push('ethacid dilute acetic onto tEst should warn');
    D(def, S, 'b_glacial', 'tEst');
    const rm0 = A(def, S, 'lamp', 'heatEster');
    if (!rm0 || rm0.tone !== 'warn' || S.flags.esterified) negFails.push('ethacid heat before mount should warn');
    D(def, S, 'esterTube', 'tEst');
    const rdip = A(def, S, 'esterTube', 'dip');
    if (!rdip || rdip.tone !== 'bad' || !O(S, 'esterTube').data.dip) negFails.push('ethacid dip action should warn bad');
    const rhd = A(def, S, 'lamp', 'heatEster');
    if (!rhd || rhd.tone !== 'bad' || S.flags.esterified || O(S, 'tEst').data.boiling) negFails.push('ethacid heat while dipped should refuse');
    O(S, 'esterTube').x += 0.2; O(S, 'esterTube').z += 0.1;
    const rbd = def.blankDrop(S, O(S, 'esterTube'));
    if (!rbd || !rbd.handled || rbd.tone !== 'warn' || O(S, 'esterTube').x !== O(S, 'tEst').x || O(S, 'esterTube').z !== O(S, 'tEst').z) negFails.push('ethacid blankDrop rigged delivery should reseat and warn');
    A(def, S, 'esterTube', 'up');
    const rh = A(def, S, 'lamp', 'heatEster');
    if (!rh || rh.tone !== 'ok' || !S.flags.esterified) negFails.push('ethacid heat after tip up failed');
    const rdrop = D(def, S, 'esterTube', 'tEst');
    if (!rdrop || !rdrop.handled || rdrop.tone !== 'warn' || O(S, 'esterTube').x !== O(S, 'tEst').x) negFails.push('ethacid rigged delivery drop should reseat and warn');
    const rt0 = A(def, S, 'tEst', 'tidy');
    if (!rt0 || rt0.tone !== 'ok' || !S.flags.tidied || O(S, 'lamp').data.lit) negFails.push('ethacid tidy final failed');
  } catch (e) { negFails.push('ethanol acetic negative: ' + e.message); }
  try {
    let def = K.get('chem-ethanol-acetic'), S = newState(def);
    S.flags.combOut = true; A(def, S, 'lamp', 'lightLamp'); A(def, S, 'wire', 'heatWire');
    const wx = O(S, 'wire').x + 0.3, wz = O(S, 'wire').z + 0.15; O(S, 'wire').x = wx; O(S, 'wire').z = wz;
    const rb = def.blankDrop(S, O(S, 'wire'));
    if (!rb || !rb.handled || rb.tone === 'warn' || O(S, 'wire').data.inFlame || !O(S, 'wire').data.oxidized || O(S, 'wire').x !== wx || O(S, 'wire').z !== wz) negFails.push('ethacid wire blankDrop from flame should leave at drop and keep oxidized');
    D(def, S, 'wire', 'tOx');
    if (!O(S, 'wire').data.inTube || S.flags.cuCycles !== 1) negFails.push('ethacid wire insert after blankDrop failed');
    const rb2 = def.blankDrop(S, O(S, 'wire'));
    if (!rb2 || !rb2.handled || rb2.tone === 'warn' || O(S, 'wire').data.inTube || O(S, 'wire').data.oxidized || S.flags.cuCycles !== 1) negFails.push('ethacid wire blankDrop from tube should reduce and keep at drop ' + JSON.stringify({ has: !!(rb2 && rb2.handled), tone: rb2 && rb2.tone, inTube: O(S, 'wire').data.inTube, ox: O(S, 'wire').data.oxidized, cyc: S.flags.cuCycles }));
  } catch (e) { negFails.push('ethanol acetic wire negative: ' + e.message); }
  try {
    let def = K.get('chem-iron-conversion'), S = newState(def);
    const r1 = D(def, S, 'copperPieces', 't2');
    if (!r1 || r1.tone !== 'warn' || S.flags.copper || O(S, 'copperPieces').hidden) negFails.push('iron conversion copper before wire should warn');
    const r2 = D(def, S, 'ironWire', 't2');
    if (!r2 || r2.tone !== 'warn' || S.flags.wire) negFails.push('iron conversion iron wire on t2 should warn');
    const r3 = D(def, S, 'b_ki', 't3');
    if (!r3 || r3.tone !== 'warn' || S.flags.t3Ki) negFails.push('iron conversion KI before FeCl3 should warn');
    D(def, S, 'ironWire', 't1');
    const r4 = D(def, S, 'copperPieces', 't1');
    if (!r4 || r4.tone !== 'warn' || S.flags.copper) negFails.push('iron conversion copper on t1 should warn');
    D(def, S, 'copperPieces', 't2');
    const r5 = D(def, S, 'b_fecl3', 't1');
    if (!r5 || r5.tone !== 'warn' || S.flags.t3Fe) negFails.push('iron conversion FeCl3 on t1 should warn');
    D(def, S, 'b_fecl3', 't3');
    const r6 = D(def, S, 'b_starch', 't3');
    if (!r6 || r6.tone !== 'warn' || S.flags.t3Starch || O(S, 't3').data.liquidColor.join() !== '232,198,86') negFails.push('iron conversion starch before KI should warn');
    D(def, S, 'b_ki', 't3');
    const r7 = D(def, S, 't1', 't3');
    if (!r7 || r7.tone !== 'warn' || O(S, 't3').data.liquidColor.join() !== '188,146,62') negFails.push('iron conversion tube into tube should warn');
    D(def, S, 'b_starch', 't3');
    const r8 = D(def, S, 'b_feso4', 't5');
    if (!r8 || r8.tone !== 'warn' || S.flags.t5Feso4) negFails.push('iron conversion FeSO4 before zinc should warn');
    D(def, S, 'zincGranules', 't4');
    const r9 = D(def, S, 'b_kscn', 't5');
    if (!r9 || r9.tone !== 'warn' || S.flags.t5Kscn) negFails.push('iron conversion KSCN before FeSO4 should warn');
    D(def, S, 'b_feso4', 't5');
    const r10 = D(def, S, 'b_feso4', 't5');
    if (!r10 || r10.tone !== 'warn') negFails.push('iron conversion duplicate FeSO4 should warn');
    if (def.result(S) != null) negFails.push('iron conversion should not finish before KSCN');
    const r11 = A(def, S, 'rack', 'tidy');
    if (!r11 || r11.tone !== 'ok') negFails.push('iron conversion rack tidy should work');
  } catch (e) { negFails.push('iron conversion negative: ' + e.message); }
  try {
    let def = K.get('chem-bench-precip'), S = newState(def);
    let r = D(def, S, 'b_nacl', 't4');
    if (!r || r.tone !== 'warn' || S.flags.t4Tested) negFails.push('precip NaCl to empty T4 should warn');
    r = A(def, S, 'b_nacl', 'to-t1-half');
    const p = O(S, 't1').data;
    if (!r || r.tone !== 'warn' || p.solids.agcl !== 0.05 || S.flags.s1 || p.precip.join() !== '245,245,240' || p.volumeMl !== 1.5 || p.level !== 0.36 || O(S, 'b_nacl').data.dripCount !== 10 || O(S, 'b_nacl').data.dripDur !== 1.0) negFails.push('precip half-dose state wrong ' + JSON.stringify({ tone: r && r.tone, agcl: p.solids.agcl, vol: p.volumeMl, lvl: p.level }));
    r = D(def, S, 'b_nabr', 't1');
    if (!r || r.tone !== 'warn' || S.flags.s2) negFails.push('precip NaBr after half-dose should warn');
    r = D(def, S, 'd_clean', 't1');
    if (!r || r.tone !== 'warn' || S.flags.sampleTaken) negFails.push('precip sample before settle should warn');
    A(def, S, 't1', 'settle'); def.tick(S, (K.nowSec() + 3.2) * 1000);
    if (S.flags.s1 || !p.settled || p.turbid) negFails.push('precip half-dose settle should not mark complete ' + JSON.stringify({ s1: S.flags.s1, settled: p.settled, turbid: p.turbid }));
    D(def, S, 'd_clean', 't1'); D(def, S, 'd_clean', 't4');
    r = D(def, S, 'b_nacl', 't4');
    if (!r || r.tone !== 'warn' || O(S, 't4').data.testResult !== 'incomplete' || S.flags.s1v || !O(S, 't4').data.precip) negFails.push('precip T4 incomplete test wrong ' + JSON.stringify({ tone: r && r.tone, tr: O(S, 't4').data.testResult, s1v: S.flags.s1v }));
    if (def.result(S) != null) negFails.push('precip should not finish after half-dose');
    r = D(def, S, 'b_nacl', 't1');
    if (!r || r.tone !== 'ok' || p.solids.agcl !== 0.1 || p.volumeMl !== 2.7 || S.flags.sampleTaken || S.flags.t4Filled || S.flags.t4Tested || O(S, 't4').data.testResult !== 'unknown' || O(S, 't4').data.volumeMl !== 0) negFails.push('precip top-up reset wrong ' + JSON.stringify({ tone: r && r.tone, agcl: p.solids.agcl, vol: p.volumeMl, sample: S.flags.sampleTaken, t4: O(S, 't4').data.testResult }));
    A(def, S, 't1', 'settle'); def.tick(S, (K.nowSec() + 3.2) * 1000);
    if (!S.flags.s1) negFails.push('precip top-up settle should mark complete');
    D(def, S, 'd_clean', 't1'); D(def, S, 'd_clean', 't4'); D(def, S, 'b_nacl', 't4');
    if (O(S, 't4').data.testResult !== 'complete' || !S.flags.s1v) negFails.push('precip re-test after top-up should be complete ' + O(S, 't4').data.testResult);
    r = D(def, S, 'b_na2s', 't1');
    if (!r || r.tone !== 'warn' || S.flags.s4) negFails.push('precip Na2S before NaBr/KI should warn');
  } catch (e) { negFails.push('precip negative: ' + e.message); }
  try {
    let def = K.get('chem-hood-ester-hydrolysis'), S = newState(def), bath = O(S, 'bath').data;
    let r = D(def, S, 't1', 'bath');
    if (!r || r.tone !== 'warn' || S.flags.inBath) negFails.push('hydrolysis T1 bath before base should warn');
    r = D(def, S, 'b_naoh', 't2');
    if (!r || r.tone !== 'warn' || S.flags.s1) negFails.push('hydrolysis NaOH to T2 should warn');
    r = D(def, S, 'wash', 't1');
    if (!r || r.tone !== 'warn' || S.flags.s2) negFails.push('hydrolysis water to T1 should warn');
    D(def, S, 'b_naoh', 't1');
    r = D(def, S, 't1', 'bath');
    if (!r || r.tone !== 'warn' || S.flags.inBath) negFails.push('hydrolysis T1 bath before water/start should warn');
    D(def, S, 'wash', 't2');
    r = D(def, S, 't2', 'bath');
    if (!r || r.tone !== 'warn' || O(S, 't2').hidden) negFails.push('hydrolysis T2 to bath should warn');
    A(def, S, 'bath', 'start');
    r = D(def, S, 't1', 'bath');
    if (!r || r.tone !== 'ok' || !S.flags.inBath || !O(S, 't1').hidden) negFails.push('hydrolysis T1 into warm bath failed');
    r = A(def, S, 'bath', 'stop');
    if (!r || r.tone !== 'warn' || !bath.running) negFails.push('hydrolysis stop before done should warn');
    r = D(def, S, 't1', 'bath');
    if (!r || !r.handled || r.tone === 'warn' || !S.flags.inBath) negFails.push('hydrolysis repeat bath drop should be harmless');
    const hydAt = S.flags.hydrolyzeAt;
    const tkEarly = def.tick(S, (hydAt - 2.0) * 1000);
    if (tkEarly || S.flags.hydrolyzed) negFails.push('hydrolysis tick early should not finish');
    def.tick(S, (hydAt + 0.1) * 1000);
    r = A(def, S, 'bath', 'stop');
    if (!r || r.tone !== 'ok' || bath.running) negFails.push('hydrolysis stop after done failed');
    r = D(def, S, 't1', 'bath');
    if (!r || r.tone !== 'warn') negFails.push('hydrolysis T1 bath after done should warn');
    O(S, 'wash').x += 0.2; O(S, 'wash').z += 0.1;
    r = def.blankDrop(S, O(S, 'wash'));
    if (!r || !r.handled || r.tone !== '' || O(S, 'wash').x !== O(S, 'wash').homeX || O(S, 'wash').z !== O(S, 'wash').homeZ) negFails.push('hydrolysis blankDrop should home');
    r = D(def, S, 't2', 't1');
    if (!r || !r.handled || r.tone !== 'warn') negFails.push('hydrolysis tube into tube should warn');
  } catch (e) { negFails.push('hydrolysis negative: ' + e.message); }
})();
(function () {
  try {
    const def = K.get('chem-halogen-displacement'), S = newState(def);
    let r = D(def, S, 'b_cl2', 't2');
    if (!r || r.tone !== 'warn' || r.handled || S.flags.t2cl) negFails.push('halogen cl2 to t2 before t1 extract should warn');
    r = D(def, S, 'b_br2', 't1');
    if (!r || r.tone !== 'warn' || S.flags.t1cl || O(S, 't1').data.liquidColor.join() !== '216,232,236') negFails.push('halogen br2 to t1 should warn and stay colorless');
    r = D(def, S, 'b_br2', 't2');
    if (!r || r.tone !== 'warn' || S.flags.t3br) negFails.push('halogen br2 to t2 should warn');
    r = D(def, S, 'b_cl2', 't3');
    if (!r || r.tone !== 'warn' || S.flags.t3br) negFails.push('halogen cl2 to t3 should warn');
    r = D(def, S, 'b_ccl4', 't1');
    if (!r || r.tone !== 'warn' || S.flags.t1ccl || O(S, 't1').data.extract) negFails.push('halogen ccl4 before cl2 should warn');
    r = D(def, S, 'b_ccl4', 'b_cl2');
    if (!r || r.tone !== 'warn' || r.handled) negFails.push('halogen ccl4 to dropper bottle should warn');
    r = D(def, S, 'b_cl2', 'rack');
    if (!r || r.tone !== 'warn' || S.flags.t1cl) negFails.push('halogen cl2 to rack should warn');
    r = D(def, S, 'b_cl2', 't1');
    if (!r || r.tone !== 'ok' || !r.handled || !S.flags.t1cl) negFails.push('halogen cl2 to t1 should pass');
    r = D(def, S, 'b_cl2', 't2');
    if (!r || r.tone !== 'warn' || S.flags.t2cl) negFails.push('halogen cl2 to t2 before t1 ccl4 should warn');
    r = D(def, S, 'b_ccl4', 't2');
    if (!r || r.tone !== 'warn' || S.flags.t2ccl) negFails.push('halogen ccl4 to t2 before t2 cl2 should warn');
    r = D(def, S, 'b_ccl4', 't1');
    if (!r || r.tone !== 'ok' || !r.handled || !S.flags.t1ccl || O(S, 't1').data.extractColor.join() !== '194,68,32') negFails.push('halogen ccl4 to t1 should pass');
    r = D(def, S, 'b_ccl4', 't1');
    if (!r || r.tone !== 'warn') negFails.push('halogen duplicate ccl4 to t1 should warn');
    r = D(def, S, 'b_br2', 't3');
    if (!r || r.tone !== 'warn' || S.flags.t3br) negFails.push('halogen br2 to t3 before t2 extract should warn');
    r = D(def, S, 'b_cl2', 't2');
    if (!r || r.tone !== 'ok' || !r.handled || !S.flags.t2cl) negFails.push('halogen cl2 to t2 should pass');
    r = D(def, S, 'b_ccl4', 't3');
    if (!r || r.tone !== 'warn' || S.flags.t3ccl) negFails.push('halogen ccl4 to t3 before t3 br2 should warn');
    r = D(def, S, 'b_ccl4', 't2');
    if (!r || r.tone !== 'ok' || !r.handled || !S.flags.t2ccl) negFails.push('halogen ccl4 to t2 should pass');
    r = D(def, S, 'b_br2', 't3');
    if (!r || r.tone !== 'ok' || !r.handled || !S.flags.t3br) negFails.push('halogen br2 to t3 should pass');
    r = D(def, S, 'b_cl2', 't2');
    if (!r || r.tone !== 'warn') negFails.push('halogen duplicate cl2 should warn');
    r = D(def, S, 'b_ccl4', 't3');
    if (!r || r.tone !== 'ok' || !r.handled || !S.flags.t3ccl || O(S, 't3').data.extractColor.join() !== '104,40,134') negFails.push('halogen ccl4 to t3 should pass');
    r = D(def, S, 'b_ccl4', 't3');
    if (!r || r.tone !== 'warn') negFails.push('halogen duplicate ccl4 to t3 should warn');
    if (def.result(S) == null) negFails.push('halogen result should exist after six operations');
    r = D(def, S, 't1', 't2');
    if (!r || r.tone !== 'warn') negFails.push('halogen tube into tube should warn');
    if (def.blankDrop) { O(S, 'b_ccl4').x += 0.2; r = def.blankDrop(S, O(S, 'b_ccl4')); if (!r || !r.handled || O(S, 'b_ccl4').x !== O(S, 'b_ccl4').homeX) negFails.push('halogen blankDrop should home'); }
  } catch (e) { negFails.push('halogen negative: ' + e.message); }
})();
(function () {
  try {
    const RD = global.LabBenchReadout;
    if (!RD) { negFails.push('RD negative: missing module'); return; }
    const r1 = RD.read('graduatedCylinder', { capacityMl: 100, volumeMl: 120 }, 30);
    if (!(r1.state === 'over' && r1.text === '100.0 mL' && !r1.valid)) negFails.push('RD-N1 over-capacity wrong ' + JSON.stringify(r1));
    if (RD.read('graduatedCylinder', { capacityMl: 100, volumeMl: 20, parallax: 'down' }, 30).text !== '20.8 mL') negFails.push('RD-N2 down bias wrong');
    if (RD.read('graduatedCylinder', { capacityMl: 100, volumeMl: 20, parallax: 'up' }, 30).text !== '19.2 mL') negFails.push('RD-N3 up bias wrong');
    const r4 = RD.read('graduatedCylinder', { capacityMl: 10, volumeMl: 50 }, 30);
    if (!(r4.state === 'over' && r4.text === '10.0 mL')) negFails.push('RD-N4 10mL over wrong ' + JSON.stringify(r4));
    const r6 = RD.read('stopwatch', { seconds: 0, running: false }, 30);
    if (!(r6.state === 'off' && r6.text === '00:00.0')) negFails.push('RD-N6 stopwatch zero wrong ' + JSON.stringify(r6));
    const r7 = RD.read('graduatedCylinder', { capacityMl: 100, volumeMl: 20, volumeFrom: 0, volumeAt: 10, volumeDur: 0.6 }, 10.2);
    if (!(r7.state === 'tweening' && r7.text !== '20.0 mL' && !r7.valid)) negFails.push('RD-N7 tweening record gate wrong ' + JSON.stringify(r7));
    const r8 = RD.read('meterBox', { kind: 'A', angle: 62 }, 30);
    if (!(r8.state === 'over' && r8.text === '0.60 A' && !r8.valid)) negFails.push('RD-N8 meter over wrong ' + JSON.stringify(r8));
    const r9 = RD.read('meterBox', { kind: 'A', angle: -12 }, 30);
    if (!(r9.state === 'reverse' && r9.text === '-0.12 A' && !r9.valid)) negFails.push('RD-N9 meter reverse wrong ' + JSON.stringify(r9));
    const r10 = RD.read('galvanometer', { needle: 0 }, 30);
    if (!(r10.text === '不偏转 0°' && r10.state === 'off')) negFails.push('RD-N10 galvo zero wrong ' + JSON.stringify(r10));
  } catch (e) { negFails.push('RD negative: ' + e.message); }
})();
console.log('NEG ' + JSON.stringify({ negFails }));
if (negFails.length) process.exitCode = 1;

(function () {
  const fails = [];
  const LC = global.LAB_CATALOG, CAT = global.LabBenchCatalog;
  const relOk = ['exact', 'variant', 'partial', 'related'];
  if (!LC || !Array.isArray(LC.labs) || LC.labs.length !== 103) fails.push('catalog labs must be 103');
  if (!CAT || typeof CAT.info !== 'function') fails.push('LabBenchCatalog missing');
  if (!LC || !LC.channels || !LC.channels.demo || !LC.channels.bench3d) fails.push('channels missing');
  else {
    if (LC.channels.demo.dimension !== '2D/2.5D') fails.push('demo channel dimension');
    if (LC.channels.bench3d.dimension !== '3D') fails.push('bench3d channel dimension');
  }
  const cardIds = new Set((LC && LC.labs || []).map(x => x.id));
  if (cardIds.size !== 103) fails.push('catalog ids unique');
  const mappedRecipes = new Set(), cardRecipeIds = new Set();
  let mappedCards = 0;
  for (const x of (LC && LC.labs || [])) {
    const b = x.bench3d;
    if (!b) continue;
    mappedCards += 1;
    if (relOk.indexOf(b.relation) < 0) fails.push('bad relation ' + x.id + ' ' + b.relation);
    if (!Array.isArray(b.recipeIds) || !b.recipeIds.length) fails.push('empty recipeIds ' + x.id);
    for (const rid of b.recipeIds || []) { mappedRecipes.add(rid); cardRecipeIds.add(rid); }
  }
  const ext = (LC && LC.bench3d && LC.bench3d.extensions) || [];
  for (const e of ext) { if (!e.recipeId) fails.push('extension missing recipeId'); else mappedRecipes.add(e.recipeId); }
  const allRecipes = new Set(K.ids());
  for (const id of allRecipes) if (!mappedRecipes.has(id)) fails.push('unmapped recipe ' + id);
  for (const id of mappedRecipes) if (!allRecipes.has(id)) fails.push('catalog references unknown recipe ' + id);
  for (const id of cardRecipeIds) if (!mappedRecipes.has(id)) fails.push('card recipe not in union ' + id);
  if (mappedCards !== 29) fails.push('mappedCards expected 29 got ' + mappedCards);
  if (mappedRecipes.size !== 45) fails.push('mappedRecipes expected 45 got ' + mappedRecipes.size);
  if (ext.length !== 10) fails.push('extensions expected 10 got ' + ext.length);
  if (LC && LC.bench3d && LC.bench3d.mappedCards !== mappedCards) fails.push('ledger mappedCards drift');
  if (LC && LC.bench3d && LC.bench3d.mappedRecipes !== cardRecipeIds.size) fails.push('ledger mappedRecipes drift');
  for (const [rid, cid, rel] of [['chem-halogen-displacement', 'HX-LAB-4.1', 'exact'], ['chem-bench-electro-pairs', 'HX-LAB-6', 'exact'], ['chem-bench-titration', 'HX-LAB-11', 'variant'], ['chem-bench-electrolysis', 'HX-LAB-15', 'exact'], ['chem-bench-precip', 'HX-LAB-16', 'exact'], ['chem-hood-ester-hydrolysis', 'HX-LAB-18', 'variant'], ['chem-hood-ester', 'HX-LAB-18', 'variant'], ['chem-bench-complex', 'HX-LAB-17', 'exact'], ['chem-bench-hydrolysis', 'HX-LAB-12', 'exact'], ['chem-fuel-cell', 'HX-LAB-14', 'exact'], ['chem-ethanol-acetic', 'HX-LAB-9', 'exact'], ['chem-bench-rate', 'HX-LAB-7', 'exact'], ['chem-rate-catalyst', 'HX-LAB-7', 'exact'], ['chem-instrument-volflask', 'HX-LAB-2.10', 'exact'], ['chem-iron-conversion', 'HX-LAB-2', 'exact'], ['chem-sugar', 'HX-LAB-20', 'exact'], ['chem-functional-groups', 'HX-LAB-19', 'exact'], ['chem-flame-test', 'HX-LAB-2.6', 'exact'], ['chem-bench-iron', 'HX-LAB-2', 'exact'], ['phy-mech-spring', 'WL-04', 'exact'], ['phy-optics-double', 'WL-19', 'exact'], ['bio-prep-pcr', 'SW-36', 'partial'], ['bio-prep-gel', 'SW-36', 'partial'], ['chem-bench-salt', 'HX-LAB-4', 'related']]) {
    const i = CAT && CAT.info ? CAT.info(rid) : null;
    if (!i || !i.card || i.card.id !== cid || i.relation !== rel) fails.push('link ' + rid + ' != ' + cid + '/' + rel);
  }
  if (LC && Array.isArray(LC.labs)) {
    for (const lab of LC.labs) {
      if (lab.bench3d && !(lab.safety && String(lab.safety).trim())) fails.push('mapped card safety empty ' + lab.id);
    }
    const hx15 = LC.labs.find(x => x.id === 'HX-LAB-15');
    const hx15def = K.get('chem-bench-electrolysis');
    if (!hx15 || !/重金属废液/.test(hx15.safety || '') || !/NaOH/.test(hx15.safety || '') || !/通风/.test(hx15.safety || '')) fails.push('HX-LAB-15 safety keywords missing');
    if (!hx15 || !hx15.bench3d || !/电流表/.test(hx15.bench3d.note || '') || !/断开电源/.test(hx15.bench3d.note || '')) fails.push('HX-LAB-15 bench3d note missing ammeter/power-off detail');
    if (hx15 && hx15def && hx15def.safety && hx15def.safety[0] && !String(hx15.safety || '').includes(hx15def.safety[0].replace(/[。；]+$/, ''))) fails.push('HX-LAB-15 safety not sourced from recipe');
    for (const id of ['HX-LAB-2.1', 'HX-LAB-2.2', 'HX-LAB-2.3', 'HX-LAB-2.7', 'HX-LAB-2.8', 'HX-LAB-4.1', 'HX-LAB-3.5b', 'HX-LAB-5', 'HX-LAB-2.5', 'HX-LAB-2.6', 'HX-LAB-3.2', 'HX-LAB-3.5', 'HX-LAB-9', 'HX-LAB-19']) {
      const lab = LC.labs.find(x => x.id === id);
      if (!lab || !String(lab.safety || '').trim()) fails.push('HY-005 high-risk safety missing ' + id);
    }
    const hx41 = LC.labs.find(x => x.id === 'HX-LAB-4.1');
    if (!hx41 || !/含氯·含氰废液桶/.test(hx41.safety) || !/有机废液桶/.test(hx41.safety) || !/通风柜/.test(hx41.safety)) fails.push('HX-LAB-4.1 safety/waste vocabulary mismatch');
    const hxLabs = LC.labs.filter(x => x.id.indexOf('HX-LAB-') === 0);
    const hxEmptySafety = hxLabs.filter(x => !String(x.safety || '').trim());
    if (hxLabs.length !== 40 || hxEmptySafety.length) fails.push('HY-012 HX safety closure ' + hxLabs.length + '/' + hxEmptySafety.map(x => x.id).join(','));
    for (const [id, re] of [['HX-LAB-1.1', /激光/], ['HX-LAB-1.3', /钡/], ['HX-LAB-3', /通风柜/], ['HX-LAB-8', /误吞|误食/], ['HX-LAB-2.9', /含银/]]) {
      const lab = LC.labs.find(x => x.id === id);
      if (!lab || !re.test(lab.safety || '')) fails.push('manual safety keyword missing ' + id);
    }
  }
  const extInfo = CAT && CAT.info ? CAT.info('phy-modern') : null;
  if (!extInfo || extInfo.mapped || !extInfo.extension || extInfo.extension.kind !== 'extension') fails.push('extension info phy-modern');
  const html = fs.readFileSync(path.join(__dirname, '..', '全真实验室.html'), 'utf8');
  if (html.indexOf('experiments-data.js') < 0) fails.push('全真实验室.html missing experiments-data.js');
  if (html.indexOf('bench/bench-catalog.js') < 0) fails.push('全真实验室.html missing bench-catalog.js');
  for (const src of ['bench/bench-readout.js', 'bench/models/graduated-cylinder.js', 'bench/models/carbon-rod.js', 'bench/models/test-paper.js', 'bench/models/ph-paper.js', 'bench/models/spatula.js', 'bench/models/iron-wire.js', 'bench/models/copper-pieces.js', 'bench/models/zinc-granules.js', 'bench/models/sodium-piece.js', 'bench/models/flame-lamp.js', 'bench/models/platinum-wire.js', 'bench/models/cobalt-glass.js', 'bench/models/u-tube.js', 'bench/models/copper-wire.js', 'bench/models/combustion-dish.js', 'bench/models/tube-clamp-stand.js', 'bench/models/ester-delivery-tube.js', 'bench/recipes/chem-electrolysis.js', 'bench/recipes/chem-complex.js', 'bench/recipes/chem-hydrolysis.js', 'bench/recipes/chem-rate-catalyst.js', 'bench/recipes/chem-iron-conversion.js', 'bench/recipes/chem-halogen-displacement.js', 'bench/recipes/chem-sugar.js', 'bench/recipes/chem-functional-groups.js', 'bench/recipes/chem-flame-test.js', 'bench/recipes/chem-fuel-cell.js', 'bench/recipes/chem-ethanol-acetic.js', 'bench/recipes/chem-bench-precip.js', 'bench/recipes/chem-hood-ester-hydrolysis.js']) if (html.indexOf(src) < 0) fails.push('全真实验室.html missing ' + src);
  const st = CAT && CAT.stats ? CAT.stats() : {};
  console.log('CATALOG ' + JSON.stringify({ cards: (LC && LC.labs || []).length, mappedCards, cardRecipes: cardRecipeIds.size, allRecipes: allRecipes.size, extensions: ext.length, stats: st, fails }));
  if (fails.length) process.exitCode = 1;
})();
