// Computer opponent for BaghChal.
//
// One search engine, three personalities:
//   easy   - looks one move ahead, plays loosely and makes human-like slips.
//   medium - looks about three moves ahead with a little variety.
//   hard   - alpha-beta search with a transposition table and iterative
//            deepening, limited by time so it stays responsive on phones.
//
// The search works on a compact copy of the board (0 empty, 1 goat, 2 tiger)
// and follows the same rules as rules.js.

import { adjacency } from './board.js?v=2';
import { capturePaths, getGoatMoves, getAllTigerMoves, GOAT_TOTAL, GOAT_CAPTURE_LIMIT } from './rules.js';

const EMPTY = 0;
const GOAT = 1;
const TIGER = 2;
const WIN = 100000;
const WIN_THRESHOLD = WIN - 1000;

const LEVELS = {
  easy: { maxDepth: 1, timeMs: 60, noise: 70, blunderChance: 0.2, blunderPool: 0 },
  medium: { maxDepth: 2, timeMs: 300, noise: 28, blunderChance: 0.12, blunderPool: 3 },
  // The website's single computer level: a step above medium, well short of hard.
  challenging: { maxDepth: 3, timeMs: 400, noise: 26, blunderChance: 0.1, blunderPool: 3 },
  hard: { maxDepth: 6, timeMs: 750, noise: 0, blunderChance: 0, blunderPool: 0 }
};

const NEIGHBORS = Array.from({ length: 25 }, (_, node) => adjacency[node]);
const JUMPS = Array.from({ length: 25 }, (_, node) => capturePaths[node].map(path => [path.over, path.to]));
const ON_EDGE = Array.from({ length: 25 }, (_, node) => {
  const row = Math.floor(node / 5), column = node % 5;
  return row === 0 || row === 4 || column === 0 || column === 4;
});

// Zobrist hashing: two independent 32-bit keys keep collisions negligible.
function randomKey() { return (Math.random() * 0x100000000) >>> 0; }
const Z1 = Array.from({ length: 25 }, () => [0, randomKey(), randomKey()]);
const Z2 = Array.from({ length: 25 }, () => [0, randomKey(), randomKey()]);
const Z1_TURN = randomKey(), Z2_TURN = randomKey();
const Z1_PLACED = Array.from({ length: GOAT_TOTAL + 1 }, randomKey);
const Z2_PLACED = Array.from({ length: GOAT_TOTAL + 1 }, randomKey);
const Z1_CAPTURED = Array.from({ length: GOAT_CAPTURE_LIMIT + 1 }, randomKey);
const Z2_CAPTURED = Array.from({ length: GOAT_CAPTURE_LIMIT + 1 }, randomKey);

// Moves are packed into one integer: from+1, over+1 and to (5 bits each).
const pack = (from, over, to) => ((from + 1) << 10) | ((over + 1) << 5) | to;
const moveFrom = move => (move >> 10) - 1;
const moveOver = move => ((move >> 5) & 31) - 1;
const moveTo = move => move & 31;

class Position {
  constructor(state) {
    this.board = new Int8Array(25);
    state.board.forEach((piece, node) => {
      this.board[node] = piece === 'goat' ? GOAT : piece === 'tiger' ? TIGER : EMPTY;
    });
    this.turn = state.turn === 'tiger' ? TIGER : GOAT;
    this.placed = state.goatsPlaced;
    this.captured = state.goatsCaptured;
    this.h1 = 0;
    this.h2 = 0;
    for (let node = 0; node < 25; node += 1) {
      this.h1 ^= Z1[node][this.board[node]];
      this.h2 ^= Z2[node][this.board[node]];
    }
    if (this.turn === TIGER) { this.h1 ^= Z1_TURN; this.h2 ^= Z2_TURN; }
    this.h1 ^= Z1_PLACED[this.placed] ^ Z1_CAPTURED[this.captured];
    this.h2 ^= Z2_PLACED[this.placed] ^ Z2_CAPTURED[this.captured];
  }

  setPiece(node, piece) {
    const old = this.board[node];
    this.h1 ^= Z1[node][old] ^ Z1[node][piece];
    this.h2 ^= Z2[node][old] ^ Z2[node][piece];
    this.board[node] = piece;
  }

  setCounts(placed, captured) {
    this.h1 ^= Z1_PLACED[this.placed] ^ Z1_PLACED[placed] ^ Z1_CAPTURED[this.captured] ^ Z1_CAPTURED[captured];
    this.h2 ^= Z2_PLACED[this.placed] ^ Z2_PLACED[placed] ^ Z2_CAPTURED[this.captured] ^ Z2_CAPTURED[captured];
    this.placed = placed;
    this.captured = captured;
  }

  flipTurn() {
    this.turn = this.turn === GOAT ? TIGER : GOAT;
    this.h1 ^= Z1_TURN;
    this.h2 ^= Z2_TURN;
  }

  make(move) {
    const from = moveFrom(move), over = moveOver(move), to = moveTo(move);
    if (from < 0) {
      this.setPiece(to, GOAT);
      this.setCounts(this.placed + 1, this.captured);
    } else {
      const piece = this.board[from];
      this.setPiece(from, EMPTY);
      this.setPiece(to, piece);
      if (over >= 0) {
        this.setPiece(over, EMPTY);
        this.setCounts(this.placed, this.captured + 1);
      }
    }
    this.flipTurn();
  }

  unmake(move) {
    const from = moveFrom(move), over = moveOver(move), to = moveTo(move);
    this.flipTurn();
    if (from < 0) {
      this.setPiece(to, EMPTY);
      this.setCounts(this.placed - 1, this.captured);
    } else {
      const piece = this.board[to];
      this.setPiece(to, EMPTY);
      this.setPiece(from, piece);
      if (over >= 0) {
        this.setPiece(over, GOAT);
        this.setCounts(this.placed, this.captured - 1);
      }
    }
  }

  tigersCanMove() {
    const board = this.board;
    for (let node = 0; node < 25; node += 1) {
      if (board[node] !== TIGER) continue;
      for (const next of NEIGHBORS[node]) if (board[next] === EMPTY) return true;
      for (const [over, to] of JUMPS[node]) if (board[over] === GOAT && board[to] === EMPTY) return true;
    }
    return false;
  }

  moves() {
    const board = this.board, list = [];
    if (this.turn === TIGER) {
      for (let node = 0; node < 25; node += 1) {
        if (board[node] !== TIGER) continue;
        for (const [over, to] of JUMPS[node]) if (board[over] === GOAT && board[to] === EMPTY) list.push(pack(node, over, to));
        for (const next of NEIGHBORS[node]) if (board[next] === EMPTY) list.push(pack(node, -1, next));
      }
    } else if (this.placed < GOAT_TOTAL) {
      for (let node = 0; node < 25; node += 1) if (board[node] === EMPTY) list.push(pack(-1, -1, node));
    } else {
      for (let node = 0; node < 25; node += 1) {
        if (board[node] !== GOAT) continue;
        for (const next of NEIGHBORS[node]) if (board[next] === EMPTY) list.push(pack(node, -1, next));
      }
    }
    return list;
  }

  // Static score from the Tigers' point of view (positive is good for Tigers).
  evaluate() {
    const board = this.board;
    let mobility = 0, trapped = 0, cornered = 0, central = 0, threatened = 0, edgeGoats = 0, goatMobility = 0;
    const atRisk = new Uint8Array(25);
    const reach = new Uint8Array(25);
    let reachable = 0;
    for (let node = 0; node < 25; node += 1) {
      const piece = board[node];
      if (piece === TIGER) {
        let steps = 0, jumps = 0;
        for (const next of NEIGHBORS[node]) {
          if (board[next] !== EMPTY) continue;
          steps += 1;
          if (!reach[next]) { reach[next] = 1; reachable += 1; }
        }
        for (const [over, to] of JUMPS[node]) {
          if (board[over] === GOAT && board[to] === EMPTY) {
            jumps += 1;
            if (!atRisk[over]) { atRisk[over] = 1; threatened += 1; }
          }
        }
        mobility += steps;
        if (steps + jumps === 0) trapped += 1;
        else if (steps + jumps === 1) cornered += 1;
        if (NEIGHBORS[node].length === 8) central += 1;
      } else if (piece === GOAT) {
        if (ON_EDGE[node]) edgeGoats += 1;
        if (this.placed === GOAT_TOTAL) for (const next of NEIGHBORS[node]) if (board[next] === EMPTY) goatMobility += 1;
      }
    }

    // Tigers want freedom: many moves, open squares to run to, and the
    // eight-way junctions. A tiger down to its last exit is nearly lost.
    let score = this.captured * 140 + mobility * 2 + reachable * 6 + central * 6
      - trapped * 90 - cornered * 30;
    // A Tiger to move simply takes a hanging Goat; a Goat to move can usually
    // save one threatened Goat but not two.
    if (threatened > 0) {
      score += this.turn === TIGER
        ? 110 + (threatened - 1) * 30
        : 25 + (threatened - 1) * 95;
    }
    if (this.placed < GOAT_TOTAL) score -= edgeGoats * 4;
    else score -= Math.min(goatMobility, 12);
    return score;
  }
}

// Search ---------------------------------------------------------------------------

const table = new Map();
const TABLE_LIMIT = 300000;
const EXACT = 0, LOWER = 1, UPPER = 2;
const history = new Int32Array(1 << 15);

// Positions already reached in the current game, so the computer avoids
// shuffling back and forth forever in the movement phase.
const gamePositions = new Map();
let lastPlaced = -1;
let lastCaptured = -1;

function rememberGamePosition(position) {
  if (position.placed < lastPlaced || position.captured < lastCaptured || position.placed <= 1 && lastPlaced > 1) {
    gamePositions.clear();
    table.clear();
    history.fill(0);
  }
  lastPlaced = position.placed;
  lastCaptured = position.captured;
  if (position.placed === GOAT_TOTAL) gamePositions.set(position.h1, (gamePositions.get(position.h1) || 0) + 1);
}

class Search {
  constructor(position, deadline) {
    this.position = position;
    this.deadline = deadline;
    this.nodes = 0;
    this.aborted = false;
  }

  sideScore() {
    const score = this.position.evaluate();
    return this.position.turn === TIGER ? score : -score;
  }

  orderMoves(moves, best) {
    const scored = moves.map(move => {
      let key = history[move & 0x7fff];
      if (move === best) key += 1e9;
      if (moveOver(move) >= 0) key += 1e8;
      return { move, key };
    });
    scored.sort((a, b) => b.key - a.key);
    return scored.map(entry => entry.move);
  }

  // Negamax with alpha-beta: returns the score for the side to move.
  negamax(depth, alpha, beta, ply) {
    const position = this.position;
    if ((++this.nodes & 1023) === 0 && performance.now() > this.deadline) this.aborted = true;
    if (this.aborted) return 0;

    // The side that just moved may have won.
    if (position.captured >= GOAT_CAPTURE_LIMIT) return -(WIN - ply);
    if (!position.tigersCanMove()) return position.turn === TIGER ? -(WIN - ply) : WIN - ply;
    if (depth <= 0) return this.sideScore();

    const entry = table.get(position.h1);
    let best = 0;
    if (entry && entry.h2 === position.h2) {
      best = entry.move;
      if (entry.depth >= depth && ply > 0) {
        if (entry.flag === EXACT) return entry.score;
        if (entry.flag === LOWER && entry.score >= beta) return entry.score;
        if (entry.flag === UPPER && entry.score <= alpha) return entry.score;
      }
    }

    const moves = position.moves();
    // Goats with no legal move: the rules have no result for this, so call it even.
    if (moves.length === 0) return 0;

    const startAlpha = alpha;
    let bestScore = -Infinity, bestMove = moves[0];
    for (const move of this.orderMoves(moves, best)) {
      position.make(move);
      const score = -this.negamax(depth - 1, -beta, -alpha, ply + 1);
      position.unmake(move);
      if (this.aborted) break;
      if (score > bestScore) { bestScore = score; bestMove = move; }
      if (score > alpha) alpha = score;
      if (alpha >= beta) {
        if (moveOver(move) < 0) history[move & 0x7fff] += depth * depth;
        break;
      }
    }
    if (this.aborted) return 0;

    if (table.size > TABLE_LIMIT) table.clear();
    const flag = bestScore <= startAlpha ? UPPER : bestScore >= beta ? LOWER : EXACT;
    table.set(position.h1, { h2: position.h2, depth, score: bestScore, flag, move: bestMove });
    return bestScore;
  }
}

function shuffle(list) {
  for (let index = list.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [list[index], list[other]] = [list[other], list[index]];
  }
  return list;
}

function gaussian() {
  return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
}

// Scores every root move (from the mover's point of view) at the deepest depth
// that finished in time. Easy and Medium need a score for each move to choose
// among; Hard only needs the best one, so it searches with a narrowing window.
function searchRoot(position, settings, exactScores) {
  const deadline = performance.now() + settings.timeMs;
  // Repeating an earlier position is legal (there is no draw rule) but makes
  // dull, endless games, so the computer's own moves that repeat cost a little.
  // This stays out of the search itself, which must see the real game.
  const penalty = new Map();
  const rootMoves = shuffle(position.moves());
  for (const move of rootMoves) {
    position.make(move);
    const seen = position.placed === GOAT_TOTAL ? gamePositions.get(position.h1) || 0 : 0;
    position.unmake(move);
    penalty.set(move, seen * 25);
  }
  let results = rootMoves.map(move => ({ move, score: 0 }));

  for (let depth = 1; depth <= settings.maxDepth; depth += 1) {
    const search = new Search(position, deadline);
    const scored = [];
    let alpha = -Infinity;
    for (const { move } of results) {
      const cost = penalty.get(move);
      position.make(move);
      const child = exactScores
        ? search.negamax(depth - 1, -Infinity, Infinity, 1)
        : search.negamax(depth - 1, -Infinity, -(alpha + cost), 1);
      position.unmake(move);
      const score = Math.abs(child) >= WIN_THRESHOLD ? -child : -child - cost;
      if (search.aborted) break;
      scored.push({ move, score });
      if (score > alpha) alpha = score;
    }
    if (search.aborted && depth > 1) break;
    // Keep moves that were not reached before time ran out, behind the scored ones.
    const done = new Set(scored.map(entry => entry.move));
    results = [...scored, ...results.filter(entry => !done.has(entry.move))].sort((a, b) => b.score - a.score);
    if (search.aborted || Math.abs(results[0].score) >= WIN_THRESHOLD) break;
  }
  return results;
}

function chooseMove(state, difficulty) {
  const settings = LEVELS[difficulty] || LEVELS.medium;
  const position = new Position(state);
  rememberGamePosition(position);
  const moves = position.moves();
  if (moves.length === 0) return null;
  if (moves.length === 1) return moves[0];

  const results = searchRoot(position, settings, settings.noise > 0);
  // Never miss a winning move, and never walk into a forced loss when another move avoids it.
  if (results[0].score >= WIN_THRESHOLD) return results[0].move;

  let pick;
  if (Math.random() < settings.blunderChance) {
    const pool = settings.blunderPool > 0 ? results.slice(0, settings.blunderPool + 1) : results;
    pick = pool[Math.floor(Math.random() * pool.length)];
  } else if (settings.noise > 0) {
    pick = results
      .map(entry => ({ ...entry, noisy: entry.score + gaussian() * settings.noise }))
      .reduce((best, entry) => entry.noisy > best.noisy ? entry : best);
  } else {
    const best = results[0].score;
    const equal = results.filter(entry => entry.score >= best - 2);
    pick = equal[Math.floor(Math.random() * equal.length)];
  }
  if (pick.score <= -WIN_THRESHOLD && results[0].score > -WIN_THRESHOLD && difficulty !== 'easy') pick = results[0];

  position.make(pick.move);
  if (position.placed === GOAT_TOTAL) gamePositions.set(position.h1, (gamePositions.get(position.h1) || 0) + 1);
  return pick.move;
}

// Public API (used by game.js) -----------------------------------------------------

export function getAllTigerActions(state) {
  return getAllTigerMoves(state);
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

export function chooseTigerMove(state, difficulty = 'medium') {
  if (state.winner || state.turn !== 'tiger') return null;
  const move = chooseMove(state, difficulty);
  if (move === null) return null;
  const over = moveOver(move);
  return { from: moveFrom(move), to: moveTo(move), capture: over >= 0 ? over : null };
}

export function chooseGoatMove(state, difficulty = 'medium') {
  if (state.winner || state.turn !== 'goat') return null;
  const move = chooseMove(state, difficulty);
  if (move === null) return null;
  const from = moveFrom(move);
  return from < 0 ? { type: 'place', to: moveTo(move) } : { type: 'move', from, to: moveTo(move) };
}
