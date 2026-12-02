'use strict';

const Logic = (() => {
  const gates = {
    NOT: a => Number(!a),
    AND: (a, b) => Number(a && b),
    OR: (a, b) => Number(a || b),
    XOR: (a, b) => Number(a !== b)
  };

  function evaluate(node, inputs) {
    if (typeof node === 'string') return inputs[node];
    const [gate, ...children] = node;
    const values = children.map(child => evaluate(child, inputs));
    return gates[gate](...values);
  }

  function truthTable(task) {
    const names = Object.keys(task.inputs);
    const count = names.length;
    return Array.from({ length: 2 ** count }, (_, index) => {
      const inputs = Object.fromEntries(names.map((name, position) => [
        name, Math.floor(index / 2 ** (count - 1 - position)) % 2
      ]));
      return { inputs, value: evaluate(task.tree, inputs) };
    });
  }

  function checkAnswers(rows, answers) {
    return rows.map(({ value }, index) => {
      const answer = answers[index];
      if (answer === undefined) return 'empty';
      return answer === value ? 'correct' : 'incorrect';
    });
  }

  return { evaluate, truthTable, checkAnswers };
})();

if (typeof module !== 'undefined') module.exports = Logic;
