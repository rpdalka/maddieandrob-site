/* maddieandrob.com — crossword player
   Works like the NYT app: click a square (click again to switch direction),
   type to fill, arrows to move, Tab / Enter for the next clue, Backspace to erase.
   Progress is saved in this browser (localStorage) so people can come back to it. */
(function () {
  'use strict';
  var P = window.CROSSWORD;
  var root = document.getElementById('xw');
  if (!P || !root) return;

  var N = P.size;
  var SAVE_KEY = 'maddieandrob-crossword-v1';
  var solution = atob(P.key).split('').reverse().join('');
  var cells = [];          // {r,c,black,num,ans,el,letterEl,acrossClue,downClue}
  var clues = { across: [], down: [] };   // {num,text,dir,cells:[idx],el}
  var state = { letters: [], marks: [], seconds: 0, done: false };
  var cur = { idx: 0, dir: 'across' };
  var timerId = null, lastTick = 0;

  // ── Storage (wrapped: private windows can throw) ──
  function load() {
    try { var s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && s.letters && s.letters.length === N * N) return s; } catch (e) {}
    return null;
  }
  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  // ── Build grid ──
  var gridEl = root.querySelector('.xw-grid');
  gridEl.style.setProperty('--n', N);
  var numbers = {};
  var n = 0;
  for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
    var i = r * N + c, black = P.layout[i] === '#';
    var cell = { r: r, c: c, black: black, ans: solution[i], idx: i };
    var el = document.createElement('div');
    el.className = 'xw-cell' + (black ? ' xw-cell--black' : '');
    if (!black) {
      var startA = (c === 0 || P.layout[i - 1] === '#') && c + 1 < N && P.layout[i + 1] !== '#';
      var startD = (r === 0 || P.layout[i - N] === '#') && r + 1 < N && P.layout[i + N] !== '#';
      if (startA || startD) {
        n++; cell.num = n; numbers[n] = i;
        var ns = document.createElement('span'); ns.className = 'xw-num'; ns.textContent = n; el.appendChild(ns);
      }
      var ls = document.createElement('span'); ls.className = 'xw-letter'; el.appendChild(ls);
      cell.letterEl = ls;
      el.dataset.idx = i;
    }
    cell.el = el; cells.push(cell); gridEl.appendChild(el);
  }

  // ── Build clues ──
  function buildClues(dir, list, container) {
    list.forEach(function (pair) {
      var num = pair[0], start = numbers[num], step = dir === 'across' ? 1 : N, idxs = [];
      for (var k = start; k < N * N && !cells[k].black; k += step) {
        idxs.push(k);
        if (dir === 'across' && (k + 1) % N === 0) break;
      }
      var clue = { num: num, text: pair[1], dir: dir, cells: idxs };
      idxs.forEach(function (k) { cells[k][dir + 'Clue'] = clue; });
      var li = document.createElement('li');
      li.innerHTML = '<span class="xw-clue-num">' + num + '</span><span class="xw-clue-text"></span>';
      li.querySelector('.xw-clue-text').textContent = pair[1];
      li.addEventListener('click', function () { selectClue(clue); });
      container.appendChild(li);
      clue.el = li;
      clues[dir].push(clue);
    });
  }
  buildClues('across', P.across, root.querySelector('.xw-list--across ol'));
  buildClues('down', P.down, root.querySelector('.xw-list--down ol'));
  var allClues = clues.across.concat(clues.down);

  // ── State ──
  var saved = load();
  if (saved) state = saved;
  else { state.letters = cells.map(function () { return ''; }); state.marks = cells.map(function () { return ''; }); }

  function firstOpenCell() { for (var k = 0; k < cells.length; k++) if (!cells[k].black) return k; return 0; }
  cur.idx = firstOpenCell();

  // ── Rendering ──
  var bar = root.querySelector('.xw-bar');
  var barNum = bar.querySelector('.xw-bar__num');
  var barText = bar.querySelector('.xw-bar__text');

  function clueFor(idx, dir) { return cells[idx][dir + 'Clue']; }
  function render() {
    var active = clueFor(cur.idx, cur.dir) || clueFor(cur.idx, other(cur.dir));
    if (!clueFor(cur.idx, cur.dir)) cur.dir = other(cur.dir);
    var cross = clueFor(cur.idx, other(cur.dir));
    var inWord = {}; active.cells.forEach(function (k) { inWord[k] = 1; });
    cells.forEach(function (cell, k) {
      if (cell.black) return;
      cell.letterEl.textContent = state.letters[k];
      var cls = 'xw-cell';
      if (k === cur.idx) cls += ' is-current'; else if (inWord[k]) cls += ' is-word';
      var m = state.marks[k];
      if (m) cls += ' is-' + m;   // wrong | right | revealed
      cell.el.className = cls;
    });
    allClues.forEach(function (cl) {
      var filled = cl.cells.every(function (k) { return state.letters[k]; });
      cl.el.className = (cl === active ? 'is-active' : cl === cross ? 'is-cross' : '') + (filled ? ' is-filled' : '');
    });
    barNum.textContent = active.num + (active.dir === 'across' ? 'A' : 'D');
    barText.textContent = active.text;
    scrollClue(active); if (cross) scrollClue(cross);
  }
  function scrollClue(cl) {
    var list = cl.el.parentNode.parentNode;          // .xw-list
    if (list.scrollHeight <= list.clientHeight) return;
    var top = cl.el.offsetTop - list.offsetTop, bottom = top + cl.el.offsetHeight;
    if (top < list.scrollTop + 30 || bottom > list.scrollTop + list.clientHeight) list.scrollTop = top - list.clientHeight / 3;
  }
  function other(d) { return d === 'across' ? 'down' : 'across'; }

  // ── Selection & movement ──
  function select(idx, dir) {
    if (cells[idx].black) return;
    cur.idx = idx;
    if (dir) cur.dir = dir;
    if (!clueFor(idx, cur.dir)) cur.dir = other(cur.dir);
    render();
  }
  function selectClue(cl) {
    var target = cl.cells.find(function (k) { return !state.letters[k]; });
    select(target === undefined ? cl.cells[0] : target, cl.dir);
    focusInput();
  }
  function move(dr, dc) {
    var r = cells[cur.idx].r, c = cells[cur.idx].c;
    do { r += dr; c += dc; } while (r >= 0 && r < N && c >= 0 && c < N && cells[r * N + c].black);
    if (r >= 0 && r < N && c >= 0 && c < N) select(r * N + c);
  }
  function locked(k) { return state.marks[k] === 'right' || state.marks[k] === 'revealed'; }
  function advance() {
    var cl = clueFor(cur.idx, cur.dir), pos = cl.cells.indexOf(cur.idx);
    // next empty square later in this word, else earlier in this word, else next clue
    for (var j = pos + 1; j < cl.cells.length; j++) if (!state.letters[cl.cells[j]]) return select(cl.cells[j]);
    for (j = 0; j < pos; j++) if (!state.letters[cl.cells[j]]) return select(cl.cells[j]);
    if (pos < cl.cells.length - 1) return select(cl.cells[pos + 1]);
    nextClue(1);
  }
  function nextClue(step) {
    var list = clues[cur.dir], i = list.indexOf(clueFor(cur.idx, cur.dir)) + step;
    if (i >= list.length) { cur.dir = other(cur.dir); list = clues[cur.dir]; i = 0; }
    else if (i < 0) { cur.dir = other(cur.dir); list = clues[cur.dir]; i = list.length - 1; }
    selectClue(list[i]);
  }

  function type(ch) {
    if (state.done) return;
    if (!locked(cur.idx)) {
      state.letters[cur.idx] = ch;
      if (state.marks[cur.idx] === 'wrong') state.marks[cur.idx] = '';
    }
    startTimer();
    advance();
    save(); checkDone();
  }
  function erase() {
    if (state.done) return;
    var cl = clueFor(cur.idx, cur.dir), pos = cl.cells.indexOf(cur.idx);
    if (state.letters[cur.idx] && !locked(cur.idx)) {
      state.letters[cur.idx] = ''; state.marks[cur.idx] = '';
    } else if (pos > 0) {
      cur.idx = cl.cells[pos - 1];
      if (!locked(cur.idx)) { state.letters[cur.idx] = ''; state.marks[cur.idx] = ''; }
    }
    render(); save();
  }

  // ── Keyboard input (hidden input so phones show their keyboard) ──
  var input = root.querySelector('.xw-input');
  function focusInput() { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }

  input.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var k = e.key, handled = true;
    if (k === 'ArrowLeft' || k === 'ArrowRight') { if (cur.dir !== 'across') select(cur.idx, 'across'); else move(0, k === 'ArrowLeft' ? -1 : 1); }
    else if (k === 'ArrowUp' || k === 'ArrowDown') { if (cur.dir !== 'down') select(cur.idx, 'down'); else move(k === 'ArrowUp' ? -1 : 1, 0); }
    else if (k === 'Tab') nextClue(e.shiftKey ? -1 : 1);
    else if (k === 'Enter') nextClue(1);
    else if (k === ' ') select(cur.idx, other(cur.dir));
    else if (k === 'Backspace' || k === 'Delete') erase();
    else if (/^[a-zA-Z]$/.test(k)) type(k.toUpperCase());
    else handled = false;
    if (handled) e.preventDefault();
  });
  // Some phone keyboards don't send key names; read what landed in the input instead.
  input.addEventListener('input', function () {
    var v = input.value.replace(/[^a-zA-Z]/g, '');
    if (v) type(v.slice(-1).toUpperCase());
    input.value = '';
  });

  gridEl.addEventListener('mousedown', function (e) { e.preventDefault(); });
  gridEl.addEventListener('click', function (e) {
    var el = e.target.closest('.xw-cell'); if (!el || !el.dataset.idx) return;
    var idx = +el.dataset.idx;
    // Clicking the selected square switches direction — but only once the
    // puzzle is in use, so the very first click doesn't flip it.
    if (idx === cur.idx && document.activeElement === input) select(idx, other(cur.dir)); else select(idx);
    focusInput();
  });
  bar.addEventListener('click', function (e) {
    if (e.target.closest('.xw-bar__prev')) nextClue(-1);
    else if (e.target.closest('.xw-bar__next')) nextClue(1);
    else select(cur.idx, other(cur.dir));
    focusInput();
  });

  // ── Check / reveal / reset ──
  function targets(scope) {
    if (scope === 'square') return [cur.idx];
    if (scope === 'word') return clueFor(cur.idx, cur.dir).cells;
    return cells.filter(function (c) { return !c.black; }).map(function (c) { return c.idx; });
  }
  function check(scope) {
    targets(scope).forEach(function (k) {
      if (!state.letters[k] || state.marks[k] === 'revealed') return;
      state.marks[k] = state.letters[k] === cells[k].ans ? 'right' : 'wrong';
    });
    render(); save(); checkDone();
  }
  function reveal(scope) {
    targets(scope).forEach(function (k) {
      if (state.letters[k] === cells[k].ans && state.marks[k] === 'right') return;
      if (state.letters[k] !== cells[k].ans) { state.letters[k] = cells[k].ans; state.marks[k] = 'revealed'; }
      else state.marks[k] = 'right';
    });
    render(); save(); checkDone();
  }
  function reset() {
    if (!window.confirm('Clear the whole puzzle and start over?')) return;
    state = { letters: cells.map(function () { return ''; }), marks: cells.map(function () { return ''; }), seconds: 0, done: false };
    stopTimer(); showTime(); root.classList.remove('is-solved');
    select(firstOpenCell(), 'across'); save();
  }

  root.querySelectorAll('[data-action]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var a = btn.dataset.action, scope = btn.dataset.scope;
      closeMenus();
      if (a === 'check') check(scope);
      else if (a === 'reveal') reveal(scope);
      else if (a === 'reset') reset();
      else if (a === 'menu') { var m = btn.nextElementSibling; var open = m.hidden; closeMenus(); m.hidden = !open; btn.setAttribute('aria-expanded', open); return; }
      focusInput();
    });
  });
  function closeMenus() {
    root.querySelectorAll('.xw-menu__list').forEach(function (m) { m.hidden = true; });
    root.querySelectorAll('[data-action="menu"]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
  }
  document.addEventListener('click', function (e) { if (!e.target.closest('.xw-menu')) closeMenus(); });

  // ── Timer ──
  var timeEl = root.querySelector('.xw-time');
  function fmt(s) { var m = Math.floor(s / 60), h = Math.floor(m / 60); s = s % 60; m = m % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); }
  function showTime() { timeEl.textContent = fmt(state.seconds); }
  function startTimer() {
    if (timerId || state.done) return;
    lastTick = Date.now();
    timerId = setInterval(function () {
      var now = Date.now(); if (now - lastTick >= 1000) { state.seconds += Math.floor((now - lastTick) / 1000); lastTick = now - ((now - lastTick) % 1000); showTime(); save(); }
    }, 250);
  }
  function stopTimer() { clearInterval(timerId); timerId = null; }
  document.addEventListener('visibilitychange', function () { if (document.hidden) { stopTimer(); save(); } });
  input.addEventListener('focus', function () { if (state.letters.some(Boolean)) startTimer(); });

  // ── Finished? ──
  var modal = root.querySelector('.xw-modal');
  function checkDone() {
    var open = cells.filter(function (c) { return !c.black; });
    if (!open.every(function (c) { return state.letters[c.idx]; })) return;
    var correct = open.every(function (c) { return state.letters[c.idx] === c.ans; });
    if (correct) {
      if (!state.done) { state.done = true; stopTimer(); save(); }
      root.classList.add('is-solved');
      modal.querySelector('.xw-modal__title').textContent = 'You did it!';
      modal.querySelector('.xw-modal__text').textContent = 'Solved in ' + fmt(state.seconds) + '. Thanks for playing — love, Maddie & Rob.';
    } else {
      modal.querySelector('.xw-modal__title').textContent = 'Almost!';
      modal.querySelector('.xw-modal__text').textContent = 'The grid is full, but something isn’t quite right. Try “Check” to find it.';
    }
    modal.hidden = false;
    modal.querySelector('button').focus();
  }
  modal.querySelector('button').addEventListener('click', function () { modal.hidden = true; focusInput(); });

  // ── Go ──
  showTime();
  if (state.done) root.classList.add('is-solved');
  select(cur.idx, 'across');
  var note = root.querySelector('.xw-saved');
  if (saved && state.letters.some(Boolean)) note.textContent = state.done ? 'You’ve already solved this one!' : 'Welcome back — we saved your progress.';
})();
