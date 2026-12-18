// Home page hero: a live demo board where the computer plays both sides.
// It only runs while the board is on screen and the tab is visible.
import { mountBoard, renderBoard } from './board.js?v=2';
import { chooseGoatMove, chooseTigerMove } from './ai.js';
import { getTrappedTigers, initializeGame, moveGoat, moveTiger, placeGoat, selectGoat, selectTiger } from './rules.js';

const svg = document.getElementById('demo-board');
const placedEl = document.getElementById('demo-placed');
const capturedEl = document.getElementById('demo-captured');
const turnEl = document.getElementById('demo-turn');

if (svg) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MOVE_DELAY = reducedMotion ? 2600 : 1250;
  let state = initializeGame();
  let timer = null;
  let visible = false;

  mountBoard(svg, () => {});

  function draw(selected = null) {
    renderBoard(svg, state.board, selected, [], getTrappedTigers(state), Boolean(state.winner), true);
    placedEl.textContent = String(state.goatsPlaced);
    capturedEl.textContent = String(state.goatsCaptured);
    turnEl.textContent = state.winner
      ? (state.winner === 'tiger' ? 'Tigers win!' : 'Goats win!')
      : (state.turn === 'tiger' ? "Tigers' move" : "Goats' move");
    turnEl.dataset.side = state.winner || state.turn;
  }

  function schedule(ms) {
    clearTimeout(timer);
    timer = null;
    if (visible && !document.hidden) timer = setTimeout(step, ms);
  }

  function step() {
    if (state.winner) {
      state = initializeGame();
      draw();
      schedule(MOVE_DELAY);
      return;
    }
    const before = state.goatsCaptured;
    if (state.turn === 'goat') {
      const action = chooseGoatMove(state, 'medium');
      if (!action) return;
      if (action.type === 'place') {
        placeGoat(state, action.to);
        draw();
      } else {
        selectGoat(state, action.from);
        draw(action.from);
        setTimeout(() => { moveGoat(state, action.from, action.to); state.selectedNode = null; draw(); }, 380);
      }
    } else {
      const action = chooseTigerMove(state, 'medium');
      if (!action) return;
      selectTiger(state, action.from);
      draw(action.from);
      setTimeout(() => { moveTiger(state, action.from, action.to); state.selectedNode = null; draw(); }, 380);
    }
    // Let a capture's effect play out; hold the final position before restarting.
    setTimeout(() => schedule(state.winner ? 5200 : state.goatsCaptured > before ? 2000 : MOVE_DELAY), 400);
  }

  draw();
  new IntersectionObserver(entries => {
    visible = entries.some(entry => entry.isIntersecting);
    if (visible) { if (!timer) schedule(700); } else { clearTimeout(timer); timer = null; }
  }).observe(svg);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { clearTimeout(timer); timer = null; } else if (visible && !timer) schedule(700);
  });
}
