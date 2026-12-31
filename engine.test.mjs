// Run with: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TAGS, FIGURES, CULTURES, conceptsFor, relatedness, pickName,
  slugify, countScore, uniquenessScore, stem, rank, betterElsewhere,
} from './engine.js';

test('every figure uses known tags and cultures, names are unique', () => {
  const tags = new Set(TAGS);
  const cultures = new Set(CULTURES.map(c => c.id));
  const names = new Set();
  for (const f of FIGURES) {
    assert.ok(cultures.has(f.c), `${f.n}: unknown culture ${f.c}`);
    for (const t of f.t) assert.ok(tags.has(t), `${f.n}: unknown tag ${t}`);
    assert.ok(!names.has(f.n), `duplicate ${f.n}`);
    names.add(f.n);
  }
  for (const c of CULTURES) {
    assert.ok(FIGURES.filter(f => f.c === c.id).length >= 10, `${c.id} has too few figures`);
  }
});

test('concepts are extracted from software descriptions', () => {
  const { weights } = conceptsFor('a service that caches user sessions');
  assert.equal(weights.memory, 1);
  assert.ok(weights.speed > 0);
  const auth = conceptsFor('Authentication gateway').weights;
  assert.ok(auth.gate > 0.7 && auth.guard > 0.7);
  assert.deepEqual(conceptsFor('zzz qqq').weights, {});
});

test('relatedness rewards matching concepts', () => {
  const c = conceptsFor('message queue');
  const hermes = FIGURES.find(f => f.n === 'Hermes');
  const hypnos = FIGURES.find(f => f.n === 'Hypnos');
  assert.ok(relatedness(hermes, c).score > relatedness(hypnos, c).score);
  assert.equal(relatedness(hypnos, c).score, 0);
  assert.equal(relatedness(hermes, conceptsFor('')).score, null);
});

test('pickName respects culture and fits the prompt', () => {
  for (let i = 0; i < 50; i++) {
    const p = pickName({ prompt: 'monitoring and alerting', culture: 'norse' });
    assert.equal(p.figure.c, 'norse');
    assert.ok(p.relatedness.score > 0, p.figure.n);
  }
  const any = pickName({ prompt: '', culture: null });
  assert.ok(any.figure);
});

test('pickName avoids already shown names', () => {
  const shown = new Set();
  for (let i = 0; i < 5; i++) {
    const p = pickName({ prompt: 'logging', culture: 'greek', exclude: shown });
    assert.ok(!shown.has(p.figure.n));
    shown.add(p.figure.n);
  }
});

test('slugify and uniqueness', () => {
  assert.equal(slugify('Mímir'), 'mimir');
  assert.equal(slugify('Iðunn'), 'idunn');
  assert.equal(slugify("Chang'e"), 'change');
  assert.equal(slugify('Xipe Totec'), 'xipetotec');
  assert.equal(countScore(0), 100);
  assert.ok(countScore(10000) < countScore(10));
  assert.equal(uniquenessScore({}), null);
  assert.ok(uniquenessScore({ github: 3, npm: 0, npmExact: false }) > 80);
  assert.ok(uniquenessScore({ github: 50000, npm: 900, npmExact: true }) < 30);
});

test('stemming lets word forms match', () => {
  assert.equal(stem('watering'), 'water');
  assert.equal(stem('libraries'), 'library');
  assert.ok(conceptsFor('watering plants').weights.water > 0);
});

test('generic words like tool or library do not drown out the subject', () => {
  const w = conceptsFor('library to throttle outbound requests').weights;
  assert.ok(w.gate > w.knowledge, JSON.stringify(w));
  const t = conceptsFor('tool that watches cloud spend').weights;
  assert.ok(t.wealth > t.craft && t.sight > t.craft, JSON.stringify(t));
});

test('words in a figure story count toward relatedness', () => {
  const sleipnir = FIGURES.find(f => f.n === 'Sleipnir');
  const r = relatedness(sleipnir, conceptsFor('eight legged horse'));
  assert.ok(r.story.includes('horse'));
  assert.ok(r.score >= 55);
});

test('picks stay close to the best fit and walk down the ranking', () => {
  const prompt = 'backup service that snapshots databases hourly';
  const best = rank(prompt, { culture: 'greek' })[0].r.score;
  for (let i = 0; i < 30; i++) {
    assert.ok(pickName({ prompt, culture: 'greek' }).relatedness.score >= best - 6);
  }
  const ranked = rank(prompt, { culture: 'greek' });
  for (let i = 1; i < ranked.length; i++) assert.ok(ranked[i - 1].r.score >= ranked[i].r.score);
});

test('betterElsewhere only speaks up for loose fits', () => {
  assert.equal(betterElsewhere('sleep tracking', { culture: 'aztec', score: 76 }), null);
  const alt = betterElsewhere('a password manager for teams', { culture: 'aztec', score: 21 });
  assert.ok(alt && alt.f.c !== 'aztec' && alt.r.score >= 41);
});
