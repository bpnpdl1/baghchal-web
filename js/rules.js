import { adjacency } from './board.js?v=2';

export const GOAT_TOTAL = 20;
export const GOAT_CAPTURE_LIMIT = 5;

export function initializeGame() {
  const board = Array(25).fill(null);
  [0, 4, 20, 24].forEach(node => { board[node] = 'tiger'; });
  return {
    turn: 'goat',
    phase: 'placement',
    goatsPlaced: 0,
    goatsAvailable: GOAT_TOTAL,
    goatsCaptured: 0,
    selectedNode: null,
    winner: null,
    board
  };
}

function buildCapturePaths() {
  const paths = Object.fromEntries(Object.keys(adjacency).map(node => [node, []]));
  for (const sourceText of Object.keys(adjacency)) {
    const source = Number(sourceText);
    const sourceRow = Math.floor(source / 5), sourceColumn = source % 5;
    for (const over of adjacency[source]) {
      const rowStep = Math.floor(over / 5) - sourceRow;
      const columnStep = (over % 5) - sourceColumn;
      const landingRow = Math.floor(over / 5) + rowStep;
      const landingColumn = (over % 5) + columnStep;
      if (landingRow < 0 || landingRow > 4 || landingColumn < 0 || landingColumn > 4) continue;
      const to = landingRow * 5 + landingColumn;
      if (adjacency[over].includes(to)) paths[source].push({ over, to });
    }
  }
  return paths;
}

export const capturePaths = buildCapturePaths();

export function isNodeEmpty(state, node) {
  return Number.isInteger(node) && node >= 0 && node < state.board.length && state.board[node] === null;
}

export function switchTurn(state) {
  state.turn = state.turn === 'goat' ? 'tiger' : 'goat';
  state.selectedNode = null;
}

export function placeGoat(state, node) {
  if (state.winner || state.turn !== 'goat' || state.phase !== 'placement' || !isNodeEmpty(state, node) || state.goatsAvailable < 1) return false;
  state.board[node] = 'goat';
  state.goatsPlaced += 1;
  state.goatsAvailable = GOAT_TOTAL - state.goatsPlaced;
  if (state.goatsPlaced === GOAT_TOTAL) state.phase = 'movement';
  switchTurn(state);
  checkWinner(state);
  return true;
}

export function selectTiger(state, node) {
  if (state.winner || state.turn !== 'tiger' || state.board[node] !== 'tiger') return false;
  state.selectedNode = node;
  return true;
}

export function getTigerMoves(state, node) {
  if (state.board[node] !== 'tiger') return [];
  return (adjacency[node] || []).filter(destination => isNodeEmpty(state, destination));
}

export function getTigerCaptures(state, node) {
  if (state.board[node] !== 'tiger') return [];
  return (capturePaths[node] || []).filter(path => state.board[path.over] === 'goat' && isNodeEmpty(state, path.to));
}

export function getLegalTigerMoves(state, node = state.selectedNode) {
  if (state.winner || state.turn !== 'tiger' || node === null || node === undefined) return [];
  const normalMoves = getTigerMoves(state, node).map(to => ({ from: node, to, capture: null }));
  const captures = getTigerCaptures(state, node).map(path => ({ from: node, to: path.to, capture: path.over }));
  return [...normalMoves, ...captures];
}

export function moveTiger(state, source, destination) {
  if (state.turn !== 'tiger' || state.winner || state.board[source] !== 'tiger') return false;
  const legalMove = getLegalTigerMoves(state, source).find(move => move.to === destination);
  if (!legalMove) return false;
  state.board[source] = null;
  if (legalMove.capture !== null) {
    state.board[legalMove.capture] = null;
    state.goatsCaptured += 1;
    if (state.goatsCaptured >= GOAT_CAPTURE_LIMIT) state.winner = 'tiger';
  }
  state.board[destination] = 'tiger';
  switchTurn(state);
  checkWinner(state);
  return { captured: legalMove.capture !== null, capturedNode: legalMove.capture };
}

export function getGoatMoves(state, node) {
  if (state.winner || state.turn !== 'goat' || state.phase !== 'movement' || state.goatsPlaced !== GOAT_TOTAL || state.board[node] !== 'goat') return [];
  return (adjacency[node] || []).filter(destination => isNodeEmpty(state, destination));
}

export function selectGoat(state, node) {
  if (state.winner || state.turn !== 'goat' || state.phase !== 'movement' || state.goatsPlaced !== GOAT_TOTAL || state.board[node] !== 'goat') return false;
  state.selectedNode = node;
  return true;
}

export function moveGoat(state, source, destination) {
  if (state.winner || state.turn !== 'goat' || state.phase !== 'movement' || state.goatsPlaced !== GOAT_TOTAL || state.board[source] !== 'goat') return false;
  if (!getGoatMoves(state, source).includes(destination)) return false;
  state.board[source] = null;
  state.board[destination] = 'goat';
  switchTurn(state);
  checkWinner(state);
  return true;
}

export function getAllTigerMoves(state) {
  if (state.winner) return [];
  const moves = [];
  state.board.forEach((piece, from) => {
    if (piece !== 'tiger') return;
    getTigerMoves(state, from).forEach(to => moves.push({ from, to, capture: null }));
    getTigerCaptures(state, from).forEach(path => moves.push({ from, to: path.to, capture: path.over }));
  });
  return moves;
}

export function hasAnyLegalTigerMove(state) {
  return getAllTigerMoves(state).length > 0;
}

export function doAllTigersHaveNoLegalMove(state) {
  const tigerCount = state.board.filter(piece => piece === 'tiger').length;
  return tigerCount === 4 && !hasAnyLegalTigerMove(state);
}

export function getTrappedTigers(state) {
  return state.board.flatMap((piece, node) => piece === 'tiger' && getTigerMoves(state, node).length === 0 && getTigerCaptures(state, node).length === 0 ? [node] : []);
}

export function checkWinner(state) {
  if (state.goatsCaptured >= GOAT_CAPTURE_LIMIT) state.winner = 'tiger';
  else if (doAllTigersHaveNoLegalMove(state)) state.winner = 'goat';
  return state.winner;
}
