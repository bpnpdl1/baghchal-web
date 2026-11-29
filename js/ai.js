import { adjacency } from './board.js?v=2';
import {
  getAllTigerMoves,
  getGoatMoves,
  getTrappedTigers,
  moveGoat,
  moveTiger,
  placeGoat
} from './rules.js';

export function getAllTigerActions(state) {
  return getAllTigerMoves(state);
}

export function evaluateTigerAction(state, action) {
  if (!action || !getAllTigerActions(state).some(move => move.from === action.from && move.to === action.to && move.capture === action.capture)) {
    return Number.NEGATIVE_INFINITY;
  }

  const simulation = { ...state, board: [...state.board], selectedNode: null };
  const result = moveTiger(simulation, action.from, action.to);
  if (!result) return Number.NEGATIVE_INFINITY;
  if (simulation.winner === 'tiger') return 10000;
  if (simulation.winner === 'goat') return -10000;

  const mobility = getAllTigerActions(simulation).length;
  const trappedBefore = getTrappedTigers(state).length;
  const trappedAfter = getTrappedTigers(simulation).length;
  const neighbors = adjacency[action.to] || [];
  const emptyEscapes = neighbors.filter(node => simulation.board[node] === null).length;
  const nearbyGoats = neighbors.filter(node => simulation.board[node] === 'goat').length;
  const rowDistance = Math.abs(Math.floor(action.to / 5) - 2);
  const columnDistance = Math.abs((action.to % 5) - 2);
  const centrality = 4 - rowDistance - columnDistance;

  let score = mobility * 1.5 + neighbors.length * 1.5 + centrality * 2;
  score += Math.min(emptyEscapes, 3) * 2;
  score -= nearbyGoats * 3;
  if (emptyEscapes === 0) score -= 12;
  score -= Math.max(0, trappedAfter - trappedBefore) * 200;
  if (result.captured) score += 1000;
  return score;
}

export function chooseTigerMove(state) {
  if (state.winner || state.turn !== 'tiger') return null;
  const actions = getAllTigerActions(state);
  let bestAction = null;
  let bestScore = Number.NEGATIVE_INFINITY;
  actions.forEach(action => {
    const score = evaluateTigerAction(state, action);
    if (score > bestScore) {
      bestAction = action;
      bestScore = score;
    }
  });
  return bestAction;
}

export function getAllGoatActions(state) {
  if (state.winner || state.turn !== 'goat') return [];
  if (state.phase === 'placement') {
    return state.board.flatMap((piece, to) => piece === null ? [{ type: 'place', to }] : []);
  }
  return state.board.flatMap((piece, from) => piece === 'goat'
    ? getGoatMoves(state, from).map(to => ({ type: 'move', from, to }))
    : []);
}

export function evaluateGoatAction(state, action) {
  if (!action || !getAllGoatActions(state).some(candidate => candidate.type === action.type
    && candidate.from === action.from && candidate.to === action.to)) return Number.NEGATIVE_INFINITY;

  const simulation = { ...state, board: [...state.board], selectedNode: null };
  const succeeded = action.type === 'place'
    ? placeGoat(simulation, action.to)
    : moveGoat(simulation, action.from, action.to);
  if (!succeeded) return Number.NEGATIVE_INFINITY;
  if (simulation.winner === 'goat') return 10000;
  if (simulation.winner === 'tiger') return -10000;

  const tigerActions = getAllTigerMoves(simulation);
  const tigerCaptures = tigerActions.filter(candidate => candidate.capture !== null).length;
  const mobility = tigerActions.length;
  let score = -mobility * 3 - tigerCaptures * 8;
  const goatNode = action.to;
  const nearbyTigers = (adjacency[goatNode] || []).filter(node => simulation.board[node] === 'tiger').length;
  score += nearbyTigers * 1.5;
  return score;
}

export function chooseGoatMove(state) {
  if (state.winner || state.turn !== 'goat') return null;
  const actions = getAllGoatActions(state);
  let bestAction = null;
  let bestScore = Number.NEGATIVE_INFINITY;
  actions.forEach(action => {
    const score = evaluateGoatAction(state, action);
    if (score > bestScore) {
      bestAction = action;
      bestScore = score;
    }
  });
  return bestAction;
}
