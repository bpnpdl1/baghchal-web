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
    return;
  }
  if (previous?.dataset.piece === piece) return;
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
    renderPiece(node, board[id]);
  });
}

export function mountBoard(svg, onNodeActivate) {
  if (!svg) return;
  svg.replaceChildren();
  const title = svgElement('title', { id: 'baghchal-board-title' });
  title.textContent = 'Bagh-Chal board';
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

