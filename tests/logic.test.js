'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const Logic = require('../logic.js');
const Tasks = require('../tasks.js');

const vectors = {
  lamp: '10',
  access: '0001',
  alarm: '0111',
  switch: '0110',
  door: '0010',
  water: '00011111',
  vent: '00101010',
  signal: '00010100'
};

for (const task of Tasks) {
  test(task.title + ': комбинации входов и значения функции', () => {
    const rows = Logic.truthTable(task);
    const names = Object.keys(task.inputs);
    const observedInputs = rows.map(row => names.map(name => row.inputs[name]).join(''));
    const expectedInputs = [...Array(2 ** names.length)].map((_, index) =>
      index.toString(2).padStart(names.length, '0')
    );
    assert.deepEqual(observedInputs, expectedInputs);
    assert.equal(rows.map(row => row.value).join(''), vectors[task.id]);
  });
}

test('Проверка различает правильное значение 0, ошибку и пропуск', () => {
  const rows = Logic.truthTable(Tasks.find(task => task.id === 'alarm'));
  assert.deepEqual(Logic.checkAnswers(rows, [0, 0, undefined, 1]),
    ['correct', 'incorrect', 'empty', 'correct']);
});
