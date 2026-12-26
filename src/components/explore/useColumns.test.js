import test from 'node:test'
import assert from 'node:assert/strict'
import { columnsFor } from './useColumns.js'

const laptop = { width: 1366, gap: 32, height: 350, widest: 261, total: 40 }

test('as few posters as it takes for the row to fit the height', () => {
  assert.equal(columnsFor(laptop), 6)
  assert.equal(columnsFor({ ...laptop, height: 400 }), 5)
})

test('never wider than allowed, however much height there is', () => {
  assert.equal(columnsFor({ ...laptop, height: 5000 }), 5)
})

test('never too narrow, however low the window is', () => {
  assert.equal(columnsFor({ ...laptop, height: 0 }), 7)
})

test('does not leave one film alone in the second row, if it can', () => {
  assert.equal(columnsFor({ ...laptop, height: 400, total: 6 }), 6)
  assert.equal(columnsFor({ ...laptop, height: 400, total: 7 }), 5)
  assert.equal(columnsFor({ ...laptop, height: 400, total: 1 }), 5)
  assert.equal(columnsFor({ ...laptop, height: 400, total: 11 }), 5)
  assert.equal(columnsFor({ ...laptop, height: 0, total: 8 }), 7)
})
