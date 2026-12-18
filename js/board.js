const SVG_NS = 'http://www.w3.org/2000/svg';
const XLINK_NS = 'http://www.w3.org/1999/xlink';
const PIECE_ASSETS = {
  tiger: new URL('../assets/tiger.svg?v=2', import.meta.url).href,
  goat: new URL('../assets/goat.svg?v=2', import.meta.url).href
};

// Rows are top to bottom and columns left to right. Diagonals follow the two
// long diagonals and the diamond joining the four side midpoints.
export const adjacency = {
  0: [1, 5, 6], 1: [0, 2, 6], 2: [1, 3, 6, 7, 8], 3: [2, 4, 8], 4: [3, 8, 9],
  5: [0, 6, 10], 6: [0, 1, 2, 5, 7, 10, 11, 12], 7: [2, 6, 8, 12], 8: [2, 3, 4, 7, 9, 12, 13, 14], 9: [4, 8, 14],
  10: [5, 6, 11, 15, 16], 11: [6, 10, 12, 16], 12: [6, 7, 8, 11, 13, 16, 17, 18], 13: [8, 12, 14, 18], 14: [8, 9, 13, 18, 19],
  15: [10, 16, 20], 16: [10, 11, 12, 15, 17, 20, 21, 22], 17: [12, 16, 18, 22], 18: [12, 13, 14, 17, 19, 22, 23, 24], 19: [14, 18, 24],
  20: [15, 16, 21], 21: [16, 20, 22], 22: [16, 17, 18, 21, 23], 23: [18, 22, 24], 24: [18, 19, 23]
};

function svgElement(name, attributes = {}) {
  const element = document.createElementNS(SVG_NS, name);
  Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
  return element;
}

function nodePosition(id) {
  return { x: 40 + (id % 5) * 80, y: 40 + Math.floor(id / 5) * 80 };
}

function renderPiece(node, piece) {
  const previous = node.querySelector('.board-piece');
  if (!piece) {
    previous?.remove();
    return null;
  }
  if (previous?.dataset.piece === piece) return null;
  previous?.remove();
  const { x, y } = nodePosition(Number(node.dataset.nodeId));
  const image = svgElement('image', {
    href: PIECE_ASSETS[piece],
    x: x - 20,
    y: y - 20,
    width: 40,
    height: 40,
    preserveAspectRatio: 'xMidYMid meet',
    class: `board-piece ${piece}-piece is-entering`,
    'data-piece': piece,
    'aria-hidden': 'true'
  });
  image.setAttributeNS(XLINK_NS, 'xlink:href', PIECE_ASSETS[piece]);
  node.append(image);
  return image;
}

// Animations ----------------------------------------------------------------------
// The board compares each new position with the previous one and animates what
// changed, so moves animate the same way whether they come from the player, the
// computer or an online friend. Everything is drawn in an overlay layer above
// the pieces; the real piece stays hidden until its animation lands.

const boardMemory = new WeakMap();
const GOAT_COLORS = ['#1d4fa8', '#6f97e6', '#fdf6e6'];
const CAPTURE_COLORS = ['#c8102e', '#f59e0b', '#fde68a', '#ffffff'];
const PETAL_COLORS = ['#f59e0b', '#fbbf24', '#ea580c', '#fde68a', '#c8102e'];

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

function memoryFor(svg) {
  let memory = boardMemory.get(svg);
  if (!memory) {
    memory = { board: null, trapped: new Set(), finished: false, running: [] };
    boardMemory.set(svg, memory);
  }
  return memory;
}

function effectsLayer(svg) {
  let layer = svg.querySelector(':scope > .board-fx');
  if (!layer) {
    layer = svgElement('g', { class: 'board-fx', 'aria-hidden': 'true', 'pointer-events': 'none' });
    svg.append(layer);
  }
  return layer;
}

// Ends running effects at once, e.g. when the next move arrives quickly.
function finishEffects(memory) {
  memory.running.splice(0).forEach(stop => stop());
}

function play(memory, element, keyframes, options) {
  if (typeof element.animate !== 'function') return Promise.resolve();
  const animation = element.animate(keyframes, { fill: 'both', ...options });
  const stop = () => { try { animation.cancel(); } catch { /* already gone */ } };
  memory.running.push(stop);
  return animation.finished.catch(() => {}).finally(() => {
    const index = memory.running.indexOf(stop);
    if (index >= 0) memory.running.splice(index, 1);
  });
}

// Keeps a temporary element until its animation ends (or effects are cut short).
function temporary(memory, element) {
  const remove = () => element.remove();
  memory.running.push(remove);
  return remove;
}

const at = (x, y, scale = 1, extra = '') => `translate(${x}px, ${y}px) scale(${scale})${extra}`;

function token(layer, piece) {
  const group = svgElement('g', { class: 'fx-token' });
  const image = svgElement('image', {
    href: PIECE_ASSETS[piece], x: -20, y: -20, width: 40, height: 40,
    preserveAspectRatio: 'xMidYMid meet', class: `board-piece ${piece}-piece`
  });
  image.setAttributeNS(XLINK_NS, 'xlink:href', PIECE_ASSETS[piece]);
  group.append(image);
  layer.append(group);
  return group;
}

function shadow(layer) {
  const ellipse = svgElement('ellipse', { cx: 0, cy: 0, rx: 17, ry: 6, fill: 'rgb(26 12 6 / 38%)' });
  layer.append(ellipse);
  return ellipse;
}

function ring(memory, layer, x, y, color, { delay = 0, duration = 520, from = .5, to = 2, width = 3 } = {}) {
  const circle = svgElement('circle', { cx: 0, cy: 0, r: 16, fill: 'none', stroke: color, 'stroke-width': width });
  layer.append(circle);
  const remove = temporary(memory, circle);
  play(memory, circle, [
    { transform: at(x, y, from), opacity: .95 },
    { transform: at(x, y, to), opacity: 0 }
  ], { duration, delay, easing: 'cubic-bezier(.2, .7, .3, 1)' }).then(remove);
}

function burst(memory, layer, x, y, colors, { count = 12, distance = 34, delay = 0 } = {}) {
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2 + Math.random() * .5;
    const reach = distance * (.7 + Math.random() * .5);
    const spark = svgElement('circle', { cx: 0, cy: 0, r: 2 + Math.random() * 1.8, fill: colors[index % colors.length] });
    layer.append(spark);
    const remove = temporary(memory, spark);
    play(memory, spark, [
      { transform: at(x, y, 1), opacity: 1 },
      { transform: at(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, .2), opacity: 0 }
    ], { duration: 520 + Math.random() * 200, delay, easing: 'cubic-bezier(.1, .8, .3, 1)' }).then(remove);
  }
}

// Comic-style "CAPTURED!" burst: a jagged starburst with bold text that
// bursts in, shakes and fades. Kept inside the board so it is never cut off.
function boomText(layer, x, y, delay) {
  const cx = Math.min(290, Math.max(110, x));
  const cy = Math.min(330, Math.max(70, y - 10));
  const group = svgElement('g', { class: 'fx-boom' });
  const spikes = 18;
  const points = [];
  for (let index = 0; index < spikes * 2; index += 1) {
    const angle = (index / (spikes * 2)) * Math.PI * 2;
    const radius = index % 2 === 0 ? 1 : .62 + Math.random() * .08;
    points.push(`${(Math.cos(angle) * 92 * radius).toFixed(1)},${(Math.sin(angle) * 52 * radius).toFixed(1)}`);
  }
  group.append(
    svgElement('polygon', { points: points.join(' '), fill: '#7d0c20', transform: 'translate(3 4)' }),
    svgElement('polygon', { points: points.join(' '), fill: '#f59e0b', stroke: '#7d0c20', 'stroke-width': 3, 'stroke-linejoin': 'round' }),
    svgElement('ellipse', { cx: 0, cy: 0, rx: 58, ry: 26, fill: '#fde68a' })
  );
  const label = svgElement('text', {
    x: 0, y: 1, 'text-anchor': 'middle', 'dominant-baseline': 'middle',
    'font-family': "Impact, 'Arial Black', 'Segoe UI', system-ui, sans-serif", 'font-size': 27, 'font-weight': 900,
    'letter-spacing': 1, fill: '#c8102e', stroke: '#fff', 'stroke-width': 5, 'stroke-linejoin': 'round', 'paint-order': 'stroke'
  });
  label.textContent = 'CAPTURED!';
  group.append(label);
  layer.append(group);
  // Not tied to the other move effects: the next move must not cut it short.
  if (typeof group.animate !== 'function') {
    window.setTimeout(() => group.remove(), 2000);
    return;
  }
  group.animate([
    { transform: at(cx, cy, .1, ' rotate(-30deg)'), opacity: 0, offset: 0 },
    { transform: at(cx, cy, 1.35, ' rotate(-5deg)'), opacity: 1, offset: .08 },
    { transform: at(cx, cy, .9, ' rotate(-10deg)'), opacity: 1, offset: .14 },
    { transform: at(cx + 3, cy, 1.06, ' rotate(-6deg)'), opacity: 1, offset: .19 },
    { transform: at(cx - 3, cy, .98, ' rotate(-9deg)'), opacity: 1, offset: .24 },
    { transform: at(cx, cy, 1, ' rotate(-8deg)'), opacity: 1, offset: .3 },
    { transform: at(cx, cy, 1.04, ' rotate(-8deg)'), opacity: 1, offset: .55 },
    { transform: at(cx, cy, 1, ' rotate(-8deg)'), opacity: 1, offset: .84 },
    { transform: at(cx, cy - 22, 1.2, ' rotate(-8deg)'), opacity: 0, offset: 1 }
  ], { duration: 2200, delay, easing: 'ease-out', fill: 'both' }).finished.catch(() => {}).finally(() => group.remove());
}

// Hides the real piece while its stand-in moves, then shows it on landing.
function hideUntil(image, promise) {
  if (!image) return;
  const node = image.closest('[data-node-id]');
  image.style.opacity = '0';
  node?.classList.add('is-arriving');
  promise.then(() => {
    image.style.opacity = '';
    node?.classList.remove('is-arriving');
  });
}

function revealAll(svg) {
  svg.querySelectorAll('.board-nodes .board-piece').forEach(image => { image.style.opacity = ''; });
  svg.querySelectorAll('.is-arriving').forEach(node => node.classList.remove('is-arriving'));
}

function animatePlacement(memory, layer, to, image) {
  const { x, y } = nodePosition(to);
  image?.classList.remove('is-entering');
  const piece = token(layer, 'goat');
  const remove = temporary(memory, piece);
  const landed = play(memory, piece, [
    { transform: at(x, y - 46, 1.5), opacity: 0, offset: 0 },
    { transform: at(x, y - 10, 1.15), opacity: 1, offset: .55 },
    { transform: at(x, y + 2, 1, ' scaleX(1.14) scaleY(.86)'), opacity: 1, offset: .8 },
    { transform: at(x, y, 1), opacity: 1, offset: 1 }
  ], { duration: 380, easing: 'cubic-bezier(.4, 0, .6, 1)' });
  hideUntil(image, landed);
  landed.then(remove);
  ring(memory, layer, x, y, GOAT_COLORS[1], { delay: 260, duration: 480, from: .7, to: 2.1, width: 2.5 });
}

function animateSlide(memory, layer, kind, from, to, image) {
  const a = nodePosition(from), b = nodePosition(to);
  const lift = kind === 'tiger' ? 1.14 : 1.08;
  image?.classList.remove('is-entering');
  const ground = shadow(layer);
  const piece = token(layer, kind);
  const removeShadow = temporary(memory, ground);
  const removePiece = temporary(memory, piece);
  const timing = { duration: kind === 'tiger' ? 340 : 300, easing: 'cubic-bezier(.45, .05, .35, 1)' };
  play(memory, ground, [
    { transform: at(a.x, a.y + 15, 1), opacity: .9 },
    { transform: at((a.x + b.x) / 2, (a.y + b.y) / 2 + 15, .8), opacity: .5 },
    { transform: at(b.x, b.y + 15, 1), opacity: .9 }
  ], timing).then(removeShadow);
  const landed = play(memory, piece, [
    { transform: at(a.x, a.y, 1) },
    { transform: at((a.x + b.x) / 2, (a.y + b.y) / 2 - 8, lift) },
    { transform: at(b.x, b.y, 1) }
  ], timing);
  hideUntil(image, landed);
  landed.then(removePiece);
}

function animateCapture(memory, layer, svg, from, over, to, image) {
  const a = nodePosition(from), c = nodePosition(over), b = nodePosition(to);
  image?.classList.remove('is-entering');
  const duration = 560;
  const ground = shadow(layer);
  const victim = token(layer, 'goat');
  const tiger = token(layer, 'tiger');
  const removeShadow = temporary(memory, ground);
  const removeVictim = temporary(memory, victim);
  const removeTiger = temporary(memory, tiger);

  // The tiger leaps over the goat in an arc; its shadow stays on the ground.
  play(memory, ground, [
    { transform: at(a.x, a.y + 15, 1), opacity: .9 },
    { transform: at(c.x, c.y + 15, .55), opacity: .35 },
    { transform: at(b.x, b.y + 15, 1), opacity: .9 }
  ], { duration, easing: 'ease-in-out' }).then(removeShadow);
  const landed = play(memory, tiger, [
    { transform: at(a.x, a.y, 1), offset: 0 },
    { transform: at(a.x, a.y + 3, 1, ' scaleX(1.1) scaleY(.9)'), offset: .12 },
    { transform: at(c.x, c.y - 42, 1.35), offset: .5 },
    { transform: at(b.x, b.y + 2, 1, ' scaleX(1.12) scaleY(.88)'), offset: .88 },
    { transform: at(b.x, b.y, 1), offset: 1 }
  ], { duration, easing: 'cubic-bezier(.4, 0, .6, 1)' });
  hideUntil(image, landed);
  landed.then(removeTiger);

  // The goat is struck as the tiger passes over: it flinches, then spins away.
  play(memory, victim, [
    { transform: at(c.x, c.y, 1), opacity: 1, offset: 0 },
    { transform: at(c.x, c.y, 1), opacity: 1, offset: .4 },
    { transform: at(c.x - 3, c.y + 2, 1.12, ' rotate(-12deg)'), opacity: 1, offset: .5 },
    { transform: at(c.x + 3, c.y - 6, 1.05, ' rotate(40deg)'), opacity: .9, offset: .65 },
    { transform: at(c.x + 10, c.y - 30, .2, ' rotate(300deg)'), opacity: 0, offset: 1 }
  ], { duration: duration + 320, easing: 'cubic-bezier(.3, 0, .7, 1)' }).then(removeVictim);

  const impact = duration * .48;
  ring(memory, layer, c.x, c.y, CAPTURE_COLORS[0], { delay: impact, duration: 560, from: .5, to: 2.4, width: 4 });
  burst(memory, layer, c.x, c.y, CAPTURE_COLORS, { count: 14, distance: 40, delay: impact });
  boomText(layer, c.x, c.y, impact);
  ring(memory, layer, b.x, b.y, CAPTURE_COLORS[1], { delay: duration * .9, duration: 420, from: .8, to: 1.8, width: 2.5 });
  const shell = svg.closest('#baghchal-board-shell') || svg;
  play(memory, shell, [
    { translate: '0 0' }, { translate: '-3px 1px' }, { translate: '3px -1px' },
    { translate: '-2px 0' }, { translate: '1px 1px' }, { translate: '0 0' }
  ], { duration: 260, delay: impact, easing: 'linear', fill: 'none' });
}

// A new game or a resynced board: pieces settle in one after another.
function animateReset(memory, layer, previous, board, added) {
  previous.forEach((piece, node) => {
    if (!piece || board[node] === piece) return;
    const { x, y } = nodePosition(node);
    const ghost = token(layer, piece);
    const remove = temporary(memory, ghost);
    play(memory, ghost, [
      { transform: at(x, y, 1), opacity: 1 },
      { transform: at(x, y, .4), opacity: 0 }
    ], { duration: 220, delay: (node % 5) * 15, easing: 'ease-in' }).then(remove);
  });
  added.forEach(({ image }, index) => {
    if (!image) return;
    image.style.animationDelay = `${160 + index * 40}ms`;
  });
}

function animateTrapped(memory, svg, layer, nodes) {
  nodes.forEach(node => {
    const image = svg.querySelector(`[data-node-id="${node}"] .board-piece`);
    const { x, y } = nodePosition(node);
    if (image) {
      play(memory, image, [
        { translate: '0 0' }, { translate: '-3px 0' }, { translate: '3px 0' },
        { translate: '-2px 0' }, { translate: '2px 0' }, { translate: '0 0' }
      ], { duration: 420, delay: 380, easing: 'linear', fill: 'none' });
    }
    ring(memory, layer, x, y, '#6b4a33', { delay: 380, duration: 600, from: 1.6, to: .9, width: 3 });
  });
}

function celebrate(memory, svg, layer, winner) {
  const start = 450;
  svg.querySelectorAll(`.board-nodes .${winner}-piece`).forEach((image, index) => {
    play(memory, image, [
      { translate: '0 0' }, { translate: '0 -12px' }, { translate: '0 0' },
      { translate: '0 -6px' }, { translate: '0 0' }
    ], { duration: 640, delay: start + index * 70, easing: 'ease-in-out', fill: 'none' });
  });
  // Marigold petals drift down over the board.
  for (let index = 0; index < 34; index += 1) {
    const x = 10 + Math.random() * 380;
    const drift = (Math.random() - .5) * 90;
    const petal = svgElement('ellipse', {
      cx: 0, cy: 0, rx: 3 + Math.random() * 2.5, ry: 6 + Math.random() * 3,
      fill: PETAL_COLORS[index % PETAL_COLORS.length], opacity: .95
    });
    layer.append(petal);
    const remove = temporary(memory, petal);
    const spin = Math.random() * 360;
    play(memory, petal, [
      { transform: `translate(${x}px, -20px) rotate(${spin}deg)`, opacity: 0 },
      { transform: `translate(${x + drift / 2}px, 120px) rotate(${spin + 180}deg)`, opacity: 1, offset: .25 },
      { transform: `translate(${x + drift}px, 420px) rotate(${spin + 540}deg)`, opacity: .2 }
    ], { duration: 1700 + Math.random() * 1100, delay: start + Math.random() * 700, easing: 'cubic-bezier(.3, .2, .6, 1)' }).then(remove);
  }
}

// Works out what happened between two positions.
function describeChange(previous, board) {
  const removed = [], added = [];
  board.forEach((piece, node) => {
    if (previous[node] === piece) return;
    if (previous[node]) removed.push({ node, piece: previous[node] });
    if (piece) added.push({ node, piece });
  });
  if (!removed.length && !added.length) return null;
  if (added.length === 1 && added[0].piece === 'goat' && !removed.length) return { type: 'place', to: added[0].node };
  if (added.length === 1 && removed.length === 1 && removed[0].piece === added[0].piece) {
    return { type: 'move', kind: added[0].piece, from: removed[0].node, to: added[0].node };
  }
  if (added.length === 1 && added[0].piece === 'tiger' && removed.length === 2) {
    const from = removed.find(entry => entry.piece === 'tiger');
    const over = removed.find(entry => entry.piece === 'goat');
    if (from && over) return { type: 'capture', from: from.node, over: over.node, to: added[0].node };
  }
  return { type: 'reset' };
}

function animateBoard(svg, previous, board, created, trapped, finished) {
  const memory = memoryFor(svg);
  const change = previous ? describeChange(previous, board) : null;
  const newlyTrapped = [...trapped].filter(node => !memory.trapped.has(node));
  const justFinished = finished && !memory.finished;
  memory.trapped = new Set(trapped);
  memory.finished = finished;
  // First drawing of a board (page load, resumed game): nothing to animate.
  if (!previous) return;
  if (!change && !newlyTrapped.length && !justFinished) return;

  if (change) {
    finishEffects(memory);
    revealAll(svg);
  }
  if (prefersReducedMotion()) return;
  const layer = effectsLayer(svg);
  const imageAt = node => created.get(node) || null;

  if (change?.type === 'place') animatePlacement(memory, layer, change.to, imageAt(change.to));
  else if (change?.type === 'move') animateSlide(memory, layer, change.kind, change.from, change.to, imageAt(change.to));
  else if (change?.type === 'capture') animateCapture(memory, layer, svg, change.from, change.over, change.to, imageAt(change.to));
  else if (change?.type === 'reset') {
    animateReset(memory, layer, previous, board, [...created.entries()].map(([node, image]) => ({ node, image })));
  }

  if (newlyTrapped.length && change?.type !== 'reset') animateTrapped(memory, svg, layer, newlyTrapped);
  if (justFinished && change?.type !== 'reset') celebrate(memory, svg, layer, trapped.size === 4 ? 'goat' : 'tiger');
}

export function renderBoard(svg, board, selectedNode, legalMoves = [], trappedTigers = [], gameFinished = false, interactionsDisabled = gameFinished) {
  if (!svg || !Array.isArray(board)) return;
  const tigerDestinations = new Set(legalMoves.filter(move => move.kind === 'tiger' && move.capture === null).map(move => move.to));
  const goatDestinations = new Set(legalMoves.filter(move => move.kind === 'goat').map(move => move.to));
  const captureDestinations = new Set(legalMoves.filter(move => move.capture !== null).map(move => move.to));
  const trapped = new Set(trappedTigers);
  svg.classList.toggle('game-finished', gameFinished);
  svg.classList.toggle('game-input-disabled', interactionsDisabled);
  svg.setAttribute('aria-disabled', String(interactionsDisabled));
  const created = new Map();
  svg.querySelectorAll('[data-node-id]').forEach(node => {
    const id = Number(node.dataset.nodeId);
    node.setAttribute('aria-pressed', String(id === selectedNode));
    node.setAttribute('aria-disabled', String(interactionsDisabled));
    node.setAttribute('tabindex', interactionsDisabled ? '-1' : '0');
    const piece = board[id] ? `, ${board[id]}` : ', empty';
    const hint = goatDestinations.has(id) ? ', legal Goat move' : tigerDestinations.has(id) ? ', legal Tiger move' : captureDestinations.has(id) ? ', legal Tiger capture' : trapped.has(id) ? ', Tiger has no legal move' : '';
    node.setAttribute('aria-label', `Board point ${id}, row ${Math.floor(id / 5) + 1}, column ${(id % 5) + 1}${piece}${hint}`);
    node.classList.toggle('is-selected', id === selectedNode);
    node.classList.toggle('is-legal-tiger-move', tigerDestinations.has(id));
    node.classList.toggle('is-legal-goat-move', goatDestinations.has(id));
    node.classList.toggle('is-capture-move', captureDestinations.has(id));
    node.classList.toggle('is-trapped', trapped.has(id));
    const image = renderPiece(node, board[id]);
    if (image) created.set(id, image);
  });

  const memory = memoryFor(svg);
  const previous = memory.board;
  memory.board = [...board];
  animateBoard(svg, previous, board, created, trapped, gameFinished);
}

export function mountBoard(svg, onNodeActivate) {
  if (!svg) return;
  svg.replaceChildren();
  const memory = memoryFor(svg);
  finishEffects(memory);
  memory.board = null;
  const title = svgElement('title', { id: 'baghchal-board-title' });
  title.textContent = 'BaghChal board';
  const description = svgElement('desc', { id: 'baghchal-board-description' });
  description.textContent = 'A five by five board with horizontal, vertical, and traditional diagonal connections. Select a point to highlight it.';
  svg.setAttribute('aria-labelledby', 'baghchal-board-title baghchal-board-description');
  svg.append(title, description);

  const edges = svgElement('g', { class: 'board-lines', 'aria-hidden': 'true' });
  Object.entries(adjacency).forEach(([from, neighbors]) => neighbors.forEach(to => {
    if (Number(from) >= to) return;
    const a = nodePosition(Number(from)), b = nodePosition(to);
    edges.append(svgElement('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'board-line' }));
  }));
  svg.append(edges);

  const nodes = svgElement('g', { class: 'board-nodes' });
  for (let id = 0; id < 25; id++) {
    const { x, y } = nodePosition(id);
    const node = svgElement('g', {
      class: 'board-node', 'data-node-id': id, role: 'button', tabindex: '0', 'aria-pressed': 'false',
      'aria-label': `Board point ${id}, row ${Math.floor(id / 5) + 1}, column ${(id % 5) + 1}, empty`
    });
    node.append(svgElement('circle', { cx: x, cy: y, r: 34, class: 'node-hit-area' }));
    node.append(svgElement('circle', { cx: x, cy: y, r: 5, class: 'node-dot' }));
    nodes.append(node);
  }
  svg.append(nodes);

  const activate = event => {
    const node = event.target.closest('[data-node-id]');
    if (node && svg.contains(node)) onNodeActivate(Number(node.dataset.nodeId));
  };
  svg.addEventListener('click', activate);
  svg.addEventListener('keydown', event => {
    if ((event.key === 'Enter' || event.key === ' ') && event.target.closest('[data-node-id]')) {
      event.preventDefault();
      activate(event);
    }
  });
}

