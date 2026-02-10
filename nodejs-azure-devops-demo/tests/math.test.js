const { add, subtract } = require('../src/math');

test('adds 2 + 3 = 5', () => {
  expect(add(2, 3)).toBe(5);
});

test('subtracts 5 - 2 = 3', () => {
  expect(subtract(5, 2)).toBe(3);
});
