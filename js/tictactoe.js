// A tiny, deliberately-not-unbeatable tic-tac-toe widget.
// Alternates each game between "bot plays to win" and "bot plays dumb" —
// so across a sitting, wins land roughly 50/50 between you and the bot.
(() => {
  const boardEl = document.getElementById('tttBoard');
  const statusEl = document.getElementById('tttStatus');
  const resetBtn = document.getElementById('tttReset');

  /* ---- Side-floater open/close ---- */
  const tab = document.getElementById('tttTab');
  const panel = document.getElementById('tttPanel');
  if (tab && panel) {
    tab.addEventListener('click', () => {
      const open = panel.classList.toggle('is-open');
      tab.setAttribute('aria-expanded', String(open));
      const arrow = tab.querySelector('.ttt-tab-arrow');
      if (arrow) arrow.textContent = open ? '›' : '‹';
    });
  }

  if (!boardEl || !statusEl || !resetBtn) return;

  const WIN_LINES = [
    [0,1,2],[3,4,5],[6,7,8],
    [0,3,6],[1,4,7],[2,5,8],
    [0,4,8],[2,4,6],
  ];

  let board = Array(9).fill(null);
  let over = false;
  let botPlaysToWin = Math.random() < 0.5; // first game's bias is randomized
  let cells = [];

  function buildBoard() {
    boardEl.innerHTML = '';
    cells = [];
    for (let i = 0; i < 9; i++) {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'ttt-cell';
      cell.setAttribute('aria-label', 'Cell ' + (i + 1));
      cell.addEventListener('click', () => onCellClick(i));
      boardEl.appendChild(cell);
      cells.push(cell);
    }
  }

  function render() {
    board.forEach((v, i) => {
      const cell = cells[i];
      cell.textContent = v || '';
      cell.classList.toggle('filled', !!v);
      cell.classList.toggle('x', v === 'X');
      cell.classList.toggle('o', v === 'O');
    });
  }

  function winner(b) {
    for (const [a, c, d] of WIN_LINES) {
      if (b[a] && b[a] === b[c] && b[a] === b[d]) return { player: b[a], line: [a, c, d] };
    }
    if (b.every(Boolean)) return { player: 'draw', line: [] };
    return null;
  }

  function emptyCells(b) {
    return b.map((v, i) => (v ? -1 : i)).filter(i => i !== -1);
  }

  // Full-strength minimax — used on the games where the bot "plays to win".
  function minimax(b, depth, isMax) {
    const w = winner(b);
    if (w) {
      if (w.player === 'O') return 10 - depth;
      if (w.player === 'X') return depth - 10;
      return 0;
    }
    if (isMax) {
      let best = -Infinity;
      for (const i of emptyCells(b)) {
        b[i] = 'O';
        best = Math.max(best, minimax(b, depth + 1, false));
        b[i] = null;
      }
      return best;
    } else {
      let best = Infinity;
      for (const i of emptyCells(b)) {
        b[i] = 'X';
        best = Math.min(best, minimax(b, depth + 1, true));
        b[i] = null;
      }
      return best;
    }
  }

  function bestMove(b) {
    let best = -Infinity, move = emptyCells(b)[0];
    for (const i of emptyCells(b)) {
      b[i] = 'O';
      const score = minimax(b, 0, false);
      b[i] = null;
      if (score > best) { best = score; move = i; }
    }
    return move;
  }

  function randomMove(b) {
    const open = emptyCells(b);
    return open[Math.floor(Math.random() * open.length)];
  }

  function botMove() {
    if (over) return;
    const move = botPlaysToWin ? bestMove(board) : randomMove(board);
    board[move] = 'O';
    render();
    checkEnd();
  }

  function checkEnd() {
    const w = winner(board);
    if (!w) return false;
    over = true;
    if (w.line.length) w.line.forEach(i => cells[i].classList.add('win'));

    if (w.player === 'draw') {
      statusEl.textContent = "A draw. Diplomatic of both of us. Rematch?";
    } else if (w.player === 'X') {
      statusEl.textContent = "Wait... you actually won? Turns out curiosity beats algorithms sometimes.";
    } else {
      statusEl.textContent = "I win this round. Let's settle the rematch on my first day there.";
    }
    return true;
  }

  function onCellClick(i) {
    if (over || board[i]) return;
    board[i] = 'X';
    render();
    if (checkEnd()) return;
    statusEl.textContent = 'Thinking...';
    setTimeout(botMove, 380);
  }

  function newGame() {
    board = Array(9).fill(null);
    over = false;
    botPlaysToWin = !botPlaysToWin; // strict alternation → ~50/50 across a sitting
    buildBoard();
    render();
    statusEl.textContent = "You're X. Make the first move.";
  }

  resetBtn.addEventListener('click', newGame);
  buildBoard();
  render();
})();
