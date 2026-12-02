'use strict';

const byId = id => document.getElementById(id);
const gateNames = { NOT: 'НЕ', AND: 'И', OR: 'ИЛИ', XOR: 'ИСКЛ. ИЛИ' };
const symbols = { NOT: '¬', AND: '∧', OR: '∨', XOR: '⊕' };
const state = { mode: 'home', task: Tasks[0], inputs: {}, rows: [] };

function create(tag, text) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  return element;
}

function formula(node, inner = false) {
  if (typeof node === 'string') return node;
  const [gate, first, second] = node;
  if (gate === 'NOT') return symbols.NOT + formula(first, true);
  const expression = formula(first, true) + ' ' + symbols[gate] + ' ' + formula(second, true);
  return inner ? '(' + expression + ')' : expression;
}

function svgElement(tag, attributes, parent, text) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
  if (text !== undefined) element.textContent = text;
  parent.append(element);
  return element;
}

function drawDiagram() {
  const study = state.mode === 'study';
  const leafNames = Object.keys(state.task.inputs);
  const height = Math.max(128, leafNames.length * 61);
  const svg = svgElement('svg', {
    viewBox: '0 0 510 ' + height,
    role: 'img',
    'aria-label': 'Схема функции F = ' + formula(state.task.tree)
  }, byId('diagram'));
  const wires = svgElement('g', {}, svg);
  const boxes = svgElement('g', {}, svg);

  function drawNode(label, x, y, width, value) {
    svgElement('rect', {
      x, y: y - 18, width, height: 36, rx: 6, class: value === 1 ? 'high' : ''
    }, boxes);
    const text = value === undefined ? label : label + ' = ' + value;
    svgElement('text', { x: x + width / 2, y: y + 5, 'text-anchor': 'middle' }, boxes, text);
    return { x: x + width, y, value };
  }

  function connect(from, x, y) {
    const middle = (from.x + x) / 2;
    svgElement('path', {
      d: 'M ' + from.x + ' ' + from.y + ' H ' + middle + ' V ' + y + ' H ' + x,
      class: from.value === 1 ? 'high' : ''
    }, wires);
  }

  function layout(node, depth) {
    const value = study ? Logic.evaluate(node, state.inputs) : undefined;
    if (typeof node === 'string') {
      const y = (leafNames.indexOf(node) + 0.5) * height / leafNames.length;
      return drawNode(node, 12, y, 70, value);
    }
    const [gate, ...parts] = node;
    const branches = parts.map(part => layout(part, depth + 1));
    const y = branches.reduce((sum, branch) => sum + branch.y, 0) / branches.length;
    const x = 282 - depth * 126;
    branches.forEach((branch, index) => {
      const offset = branches.length === 1 ? 0 : (index === 0 ? -9 : 9);
      connect(branch, x, y + offset);
    });
    return drawNode(gateNames[gate], x, y, 112, value);
  }

  const root = layout(state.task.tree, 0);
  connect(root, 435, root.y);
  drawNode('F', 435, root.y, 63, root.value);
}

function updateStudy() {
  document.querySelectorAll('[data-input]').forEach(button => {
    const key = button.dataset.input;
    button.textContent = key + ' = ' + state.inputs[key];
    button.setAttribute('aria-pressed', String(state.inputs[key] === 1));
  });
  byId('diagram').replaceChildren();
  drawDiagram();
  [...byId('truth-body').rows].forEach((row, index) => {
    const active = Object.keys(state.inputs).every(key => state.inputs[key] === state.rows[index].inputs[key]);
    row.classList.toggle('current', active);
    if (active) row.setAttribute('aria-current', 'true');
    else row.removeAttribute('aria-current');
  });
  byId('status').textContent = 'Текущее значение F = ' + Logic.evaluate(state.task.tree, state.inputs) + '.';
}

function clearResults() {
  [...byId('truth-body').rows].forEach(row => {
    row.className = '';
    const mark = row.querySelector('.mark');
    mark.textContent = '';
    mark.removeAttribute('aria-label');
  });
  byId('status').textContent = '';
}

function showTable(study) {
  const keys = Object.keys(state.task.inputs);
  const headings = create('tr');
  [...keys, 'F'].forEach(key => {
    const heading = create('th', key);
    heading.scope = 'col';
    headings.append(heading);
  });
  byId('truth-head').replaceChildren(headings);
  byId('truth-body').replaceChildren();
  state.rows.forEach(({ inputs, value }, index) => {
    const row = create('tr');
    keys.forEach(key => row.append(create('td', String(inputs[key]))));
    const result = create('td', study ? String(value) : undefined);
    if (!study) {
      const answer = create('select');
      answer.setAttribute('aria-label', 'Значение F, строка ' + (index + 1));
      for (const [label, token] of [['?', ''], ['0', '0'], ['1', '1']]) {
        answer.add(new Option(label, token));
      }
      answer.addEventListener('change', clearResults);
      const mark = create('span');
      mark.className = 'mark';
      result.append(answer, mark);
    }
    row.append(result);
    byId('truth-body').append(row);
  });
}

function showTask() {
  const study = state.mode === 'study';
  const { task } = state;
  state.rows = Logic.truthTable(task);
  state.inputs = Object.fromEntries(Object.keys(task.inputs).map(key => [key, 0]));
  byId('task-title').textContent = task.title;
  byId('scene').textContent = task.scene;
  byId('formula').textContent = 'F = ' + formula(task.tree);
  byId('hint-text').textContent = task.hint;
  byId('hint').open = false;
  byId('actions').hidden = study;
  byId('table-instruction').textContent = study
    ? 'Выделенная строка соответствует текущим входам.'
    : 'Выбери 0 или 1 для каждой строки и проверь себя.';
  const inputs = Object.entries({ ...task.inputs, F: task.result }).map(([key, meaning]) => {
    const line = create('div');
    line.append(create('dt', key), create('dd', meaning));
    return line;
  });
  byId('inputs').replaceChildren(...inputs);
  byId('switches').replaceChildren();
  byId('diagram').replaceChildren();
  byId('status').textContent = '';
  showTable(study);
  if (!study) {
    drawDiagram();
    return;
  }
  for (const key of Object.keys(state.inputs)) {
    const button = create('button');
    button.type = 'button';
    button.className = 'secondary';
    button.dataset.input = key;
    button.addEventListener('click', () => {
      state.inputs[key] = 1 - state.inputs[key];
      updateStudy();
    });
    byId('switches').append(button);
  }
  updateStudy();
}

const select = byId('task-select');
Tasks.forEach((task, index) => select.add(new Option((index + 1) + '. ' + task.title, task.id)));
select.addEventListener('change', () => {
  state.task = Tasks.find(task => task.id === select.value);
  showTask();
});

byId('check').addEventListener('click', () => {
  const rows = [...byId('truth-body').rows];
  const answers = rows.map(row => {
    const value = row.querySelector('select').value;
    return value === '' ? undefined : Number(value);
  });
  const results = Logic.checkAnswers(state.rows, answers);
  if (results.includes('empty')) {
    rows.forEach((row, index) => {
      row.className = results[index] === 'empty' ? 'empty' : '';
      const mark = row.querySelector('.mark');
      mark.textContent = results[index] === 'empty' ? '?' : '';
      if (results[index] === 'empty') mark.setAttribute('aria-label', 'Ответ отсутствует');
    });
    byId('status').textContent = 'Заполни все строки столбца F.';
    return;
  }
  rows.forEach((row, index) => {
    row.className = results[index];
    const mark = row.querySelector('.mark');
    mark.textContent = results[index] === 'correct' ? '✓' : '×';
    mark.setAttribute('aria-label', results[index] === 'correct' ? 'Верно' : 'Ошибка');
  });
  const correct = results.filter(result => result === 'correct').length;
  byId('status').textContent = 'Верно: ' + correct + ' из ' + rows.length + '. '
    + (correct === rows.length ? 'Задание выполнено.' : 'Исправь отмеченные строки и повтори проверку.');
});

byId('reset').addEventListener('click', () => {
  byId('truth-body').querySelectorAll('select').forEach(field => { field.value = ''; });
  clearResults();
  byId('hint').open = false;
  byId('status').textContent = 'Ответы сброшены.';
});

function navigate() {
  const route = location.hash.slice(1);
  state.mode = ['study', 'practice'].includes(route) ? route : 'home';
  byId('home').hidden = state.mode !== 'home';
  byId('lesson').hidden = state.mode === 'home';
  document.querySelectorAll('nav a').forEach(link => {
    if (link.hash === '#' + state.mode) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  if (state.mode === 'home') return;
  const study = state.mode === 'study';
  byId('mode-title').textContent = study ? 'Разбор' : 'Практика';
  byId('mode-description').textContent = study
    ? 'Измени входы и проследи за сигналами на схеме.'
    : 'Заполни таблицу для выбранной ситуации.';
  showTask();
}

window.addEventListener('hashchange', navigate);
navigate();
