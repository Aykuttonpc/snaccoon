import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALL, COSTUMES, newSave, owns, readSave } from './save.ts';
import { SKUS, costumeOf, grant } from './store.ts';

test('every payment gives its thing once, and wears nothing by itself', () => {
  assert.equal(new Set(SKUS).size, SKUS.length);
  for (const sku of SKUS) {
    const s = grant(newSave(), sku), id = costumeOf(sku);
    assert.match(sku, /^[a-z0-9_]+$/);
    assert.equal(s.suit, 'plain');
    if (id) assert.ok(owns(s, id)); else assert.ok(COSTUMES.every((c) => owns(s, c.id)));
    assert.equal(grant(s, sku), s, 'the store may say it twice');
    assert.deepEqual(readSave(JSON.stringify(s)), s, 'it is still there after a restart');
  }
  const s = newSave();
  assert.equal(grant(s, 'something_else'), s);
});
test('a costume paid for next to the pack is kept on its own', () => {
  const s = grant(grant(newSave(), ALL.sku), 'costume_king');
  assert.ok(owns({ ...s, all: false }, 'king'));
});
