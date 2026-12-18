import { chooseGoatMove, chooseTigerMove, getAllGoatActions } from './ai.js';
import { mountBoard, renderBoard } from './board.js?v=2';
import { canHumanInteract, hasGameProgress, isComputerTurn, modeChangeRequiresConfirmation } from './mode.js';
import { isSoundEnabled, playSound, setSoundEnabled } from './sound.js';
import { readPreference, writePreference } from './storage.js';
import {
  checkWinner,
  getGoatMoves,
  getLegalTigerMoves,
  getTrappedTigers,
  initializeGame,
  isNodeEmpty,
  moveGoat,
  moveTiger,
  placeGoat,
  selectGoat,
  selectTiger
} from './rules.js';

const boardElement = document.getElementById('baghchal-board');
const statusElement = document.getElementById('board-selection-status');
const resultDialog = document.getElementById('game-result-modal');
const resultTitle = document.getElementById('game-result-title');
const resultMessage = document.getElementById('game-result-message');
const gameStateBadge = document.getElementById('game-state-badge');
const newGameButton = document.getElementById('new-game-button');
const rulesButton = document.getElementById('rules-button');
const rulesDialog = document.getElementById('rules-modal');
const soundButton = document.getElementById('sound-button');
const modeInputs = [...document.querySelectorAll('input[name="game-mode"]')];
const sideInputs = [...document.querySelectorAll('input[name="player-side"]')];
const difficultyInputs = [...document.querySelectorAll('input[name="difficulty"]')];
const sideOptions = document.getElementById('player-side-options');
let state = initializeGame();
const query = new URLSearchParams(window.location.search);
const requestedMode = query.get('game-mode');
const storedMode = readPreference('baghchal:gameMode');
let gameMode = requestedMode === 'computer' || requestedMode === 'pvp'
  ? requestedMode
  : storedMode === 'computer' || storedMode === 'pvp'
    ? storedMode
    : modeInputs.find(input => input.checked)?.value || 'pvp';
const requestedSide = query.get('player-side');
const storedSide = readPreference('baghchal:playerSide');
let playerSide = requestedSide === 'tiger' || requestedSide === 'goat'
  ? requestedSide
  : storedSide === 'tiger' || storedSide === 'goat' ? storedSide : 'goat';
const DIFFICULTIES = ['easy', 'medium', 'challenging', 'hard'];
const difficultyInput = difficultyInputs.find(input => input.checked);
const requestedDifficulty = query.get('difficulty');
const storedDifficulty = readPreference('baghchal:difficulty');
let difficulty = DIFFICULTIES.includes(requestedDifficulty)
  ? requestedDifficulty
  : DIFFICULTIES.includes(difficultyInput?.value)
    ? difficultyInput.value
    : DIFFICULTIES.includes(storedDifficulty) ? storedDifficulty : 'medium';
let soundEnabled = isSoundEnabled();
let aiTimer = null;
let isThinking = false;
let announcedWinner = null;
let resultTimer = null;
let capturesSeen = 0;
const CAPTURE_PAUSE_MS = 1600;
// Time for the winning move and the board celebration before the result dialog.
const RESULT_DELAY_MS = 2000;
let lastPhase = 'placement';
let lastTrappedCount = 0;
// Online matches: an adapter from the online module (see startGame below).
let online = null;
// Pages with their own start menu (body data-autostart="false") wait for
// startGame() instead of starting from saved preferences, so no computer
// move can play behind the menu.
if (document.body.dataset.autostart === 'false') gameMode = 'pvp';
modeInputs.forEach(input => { input.checked = input.value === gameMode; });
sideInputs.forEach(input => { input.checked = input.value === playerSide; });
difficultyInputs.forEach(input => { input.checked = input.value === difficulty; });

function updatePlayerSideOptions() {
  sideOptions.hidden = gameMode !== 'computer';
}

function updateSoundButton() {
  soundButton.textContent = `Sound: ${soundEnabled ? 'On' : 'Off'}`;
  soundButton.setAttribute('aria-pressed', String(soundEnabled));
  soundButton.setAttribute('aria-label', `${soundEnabled ? 'Mute' : 'Enable'} game sounds`);
}

// Lets the stylesheet colour the HUD for the side to move or the winner.
function renderTurnMarker() {
  document.body.dataset.turn = state.winner ? `${state.winner}-won` : state.turn;
}

const sideName = side => side === 'tiger' ? 'Tigers' : 'Goats';

// Online: true while it is not this player's move (or the connection is not ready).
function isRemoteTurn() {
  return gameMode === 'online' && !state.winner && (state.turn !== playerSide || !online?.canMove());
}

// Win or loss from the human's point of view; same-device games always celebrate.
function outcomeSound() {
  return (gameMode === 'computer' || gameMode === 'online') && state.winner !== playerSide ? 'defeat' : 'victory';
}

function notifyLocalMove(move) {
  if (gameMode === 'online' && online) online.onLocalMove(move);
}

// Sounds for changes that can follow any move: a Tiger newly trapped, or the
// switch to the Movement Phase. Played just after the move's own sound.
function playStateChangeSounds(trappedCount) {
  if (!state.winner) {
    if (state.phase === 'movement' && lastPhase === 'placement') window.setTimeout(() => playSound('phase'), 220);
    else if (trappedCount > lastTrappedCount) window.setTimeout(() => playSound('trap'), 220);
  }
  lastPhase = state.phase;
  lastTrappedCount = trappedCount;
}

function renderGame() {
  const computerTurn = isComputerTurn(state, gameMode, playerSide);
  const computerSide = playerSide === 'goat' ? 'tiger' : 'goat';
  if (computerTurn && !isThinking) {
    isThinking = true;
    statusElement.textContent = `Computer is thinking (${computerSide === 'tiger' ? 'Tigers' : 'Goats'})...`;
  }

  gameStateBadge.textContent = state.winner ? 'Game complete' : state.goatsPlaced > 0 ? 'In progress' : 'Ready to play';
  renderTurnMarker();

  const opponent = online?.opponentLabel() || 'Your friend';
  document.getElementById('current-turn').textContent = state.winner
    ? `${state.winner === 'tiger' ? 'Tigers' : 'Goats'} Win`
    : gameMode === 'online' ? (state.turn === playerSide ? 'Your Turn' : `${opponent}'s Turn`)
    : isThinking ? 'Computer thinking…' : state.turn === 'goat' ? "Goat's Turn" : "Tiger's Turn";
  document.getElementById('current-phase').textContent = state.phase === 'placement' ? 'Placement Phase' : 'Movement Phase';
  document.getElementById('current-phase-help').textContent = state.winner
    ? 'Start a new game to play again.'
    : isThinking ? `The computer is choosing a ${computerSide === 'tiger' ? 'Tiger move' : state.phase === 'placement' ? 'Goat placement' : 'Goat move'}.`
      : gameMode === 'online' ? `You play as the ${sideName(playerSide)}; ${opponent.toLowerCase() === 'your friend' ? 'your friend' : opponent} plays as the ${sideName(playerSide === 'tiger' ? 'goat' : 'tiger')}.`
      : gameMode === 'computer' ? `You play as the ${playerSide === 'tiger' ? 'Tigers' : 'Goats'}; the computer plays as the ${computerSide === 'tiger' ? 'Tigers' : 'Goats'}.`
        : state.phase === 'placement'
          ? 'Place goats one at a time; Tigers move between placements.'
          : state.turn === 'goat' ? 'Move a Goat one connected step.' : 'Tigers may move or capture along connected lines.';
  document.getElementById('goats-placed').textContent = String(state.goatsPlaced);
  document.getElementById('goats-captured').textContent = String(state.goatsCaptured);

  const interactionDisabled = Boolean(state.winner || isThinking || computerTurn || isRemoteTurn());
  const legalMoves = interactionDisabled || state.selectedNode === null ? [] : state.turn === 'tiger'
    ? getLegalTigerMoves(state).map(move => ({ ...move, kind: 'tiger' }))
    : getGoatMoves(state, state.selectedNode).map(to => ({ from: state.selectedNode, to, capture: null, kind: 'goat' }));
  const trappedTigers = getTrappedTigers(state);
  renderBoard(boardElement, state.board, state.selectedNode, legalMoves, trappedTigers, Boolean(state.winner), interactionDisabled);
  playStateChangeSounds(trappedTigers.length);

  if (state.winner) {
    resultTitle.textContent = state.winner === 'tiger' ? 'Tigers Win!' : 'Goats Win!';
    resultMessage.textContent = online?.resultMessage?.(state) || (state.winner === 'tiger'
      ? 'The Tigers have captured five goats.'
      : 'All four Tigers are trapped with no legal move.');
    if (!resultDialog.open && resultTimer === null) {
      const isNewResult = announcedWinner !== state.winner;
      const openResult = () => {
        resultTimer = null;
        if (!state.winner || resultDialog.open) return;
        resultDialog.showModal();
        document.getElementById('result-new-game').focus();
        if (isNewResult) playSound(outcomeSound());
      };
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (isNewResult && !reduceMotion) resultTimer = window.setTimeout(openResult, RESULT_DELAY_MS);
      else openResult();
    }
    announcedWinner = state.winner;
  } else {
    if (resultTimer !== null) {
      window.clearTimeout(resultTimer);
      resultTimer = null;
    }
    if (resultDialog.open) resultDialog.close();
    announcedWinner = null;
  }

  // After a capture the computer waits a little so the capture can be seen.
  const freshCapture = state.goatsCaptured > capturesSeen;
  capturesSeen = state.goatsCaptured;
  if (computerTurn && aiTimer === null) aiTimer = window.setTimeout(playComputerTurn, freshCapture ? CAPTURE_PAUSE_MS : 420);
}

function handleNodeActivate(node) {
  if (!canHumanInteract(state, gameMode, isThinking, playerSide) || isRemoteTurn()) return;
  if (state.turn === 'goat') {
    if (state.phase === 'placement' && isNodeEmpty(state, node) && state.goatsAvailable > 0) {
      if (!placeGoat(state, node)) return;
      notifyLocalMove({ type: 'place', to: node });
      playSound('placement', 'goat');
      statusElement.textContent = state.winner
        ? 'All four Tigers are trapped. Goats win!'
        : state.phase === 'movement'
          ? 'All 20 goats are placed. Movement Phase has begun.'
          : `Goat placed at point ${node}. Tiger's Turn.`;
      renderGame();
      return;
    }
    if (state.phase !== 'movement') {
      playSound('invalid');
      if (state.board[node] === 'goat') statusElement.textContent = 'Goats cannot move until all 20 have been placed.';
      return;
    }
    if (selectGoat(state, node)) {
      playSound('select', 'goat');
      const moves = getGoatMoves(state, node);
      statusElement.textContent = moves.length
        ? `Goat at point ${node} selected. Choose a highlighted adjacent point.`
        : `Goat at point ${node} has no adjacent empty point.`;
      renderGame();
      return;
    }
    if (state.selectedNode !== null && isNodeEmpty(state, node) && getGoatMoves(state, state.selectedNode).includes(node)) {
      const from = state.selectedNode;
      if (!moveGoat(state, from, node)) return;
      notifyLocalMove({ type: 'move', from, to: node });
      playSound('move', 'goat');
      statusElement.textContent = state.winner
        ? 'All four Tigers are trapped. Goats win!'
        : `Goat moved to point ${node}. Tiger's Turn.`;
      renderGame();
    } else if (state.selectedNode !== null && isNodeEmpty(state, node)) {
      playSound('invalid');
    }
    return;
  }

  if (selectTiger(state, node)) {
    playSound('select', 'tiger');
    const moves = getLegalTigerMoves(state, node);
    statusElement.textContent = moves.length
      ? `Tiger at point ${node} selected. Choose a highlighted move or capture.`
      : `Tiger at point ${node} is blocked.`;
    renderGame();
    return;
  }

  if (state.selectedNode !== null && isNodeEmpty(state, node)) {
    const legalMove = getLegalTigerMoves(state, state.selectedNode).some(move => move.to === node);
    if (!legalMove) {
      playSound('invalid');
      return;
    }
    const from = state.selectedNode;
    const result = moveTiger(state, from, node);
    if (!result) return;
    notifyLocalMove({ type: 'move', from, to: node });
    playSound(result.captured ? 'capture' : 'move', 'tiger');
    statusElement.textContent = state.winner === 'goat'
      ? 'All four Tigers are trapped. Goats win!'
      : result.captured
      ? state.winner
        ? `Tiger captured a goat at point ${result.capturedNode}. Tigers win!`
        : `Tiger captured a goat at point ${result.capturedNode}. Goats captured: ${state.goatsCaptured} / 5. Goat's Turn.`
      : `Tiger moved to point ${node}. Goat's Turn.`;
    renderGame();
  }
}

function reportComputerFailure(message) {
  isThinking = false;
  statusElement.textContent = message;
  if (state.winner) {
    renderGame();
    return;
  }
  document.getElementById('current-turn').textContent = 'Computer could not move';
  document.getElementById('current-phase-help').textContent = 'Start a new game to try again.';
}

function playComputerTurn() {
  aiTimer = null;
  if (!isThinking || !isComputerTurn(state, gameMode, playerSide)) return;

  if (state.turn === 'goat') {
    const action = chooseGoatMove(state, difficulty);
    const isLegal = action && getAllGoatActions(state).some(move => move.type === action.type && move.from === action.from && move.to === action.to);
    if (!isLegal) {
      checkWinner(state);
      reportComputerFailure(state.winner ? 'Game over.' : 'The computer could not find a legal Goat action.');
      return;
    }
    const succeeded = action.type === 'place' ? placeGoat(state, action.to) : moveGoat(state, action.from, action.to);
    isThinking = false;
    if (!succeeded) {
      reportComputerFailure('The computer could not complete that Goat action.');
      return;
    }
    playSound(action.type === 'place' ? 'placement' : 'move', 'goat');
    statusElement.textContent = action.type === 'place'
      ? `Computer placed a Goat at point ${action.to}. Your turn as Tiger.`
      : `Computer moved a Goat to point ${action.to}. Your turn as Tiger.`;
    renderGame();
    return;
  }

  const action = chooseTigerMove(state, difficulty);
  if (!action) {
    checkWinner(state);
    reportComputerFailure(state.winner === 'goat' ? 'All four Tigers are trapped. Goats win!' : 'The computer could not find a legal Tiger move.');
    return;
  }

  const legalAction = getLegalTigerMoves(state, action.from).some(move => move.to === action.to && move.capture === action.capture);
  if (!legalAction) {
    reportComputerFailure('The computer selected an invalid move. Start a new game to try again.');
    return;
  }
  const result = moveTiger(state, action.from, action.to);
  isThinking = false;
  if (!result) {
    checkWinner(state);
    reportComputerFailure(state.winner ? 'Game over.' : 'The computer could not complete that move. Start a new game to try again.');
    return;
  }
  playSound(result.captured ? 'capture' : 'move', 'tiger');
  statusElement.textContent = state.winner === 'goat'
    ? 'All four Tigers are trapped. Goats win!'
    : result.captured
    ? state.winner
      ? 'Tiger captured a goat. Tigers win!'
      : `Tiger captured a goat. Goats captured: ${state.goatsCaptured} / 5. Your turn.`
    : 'Tiger moved. Your turn.';
  renderGame();
}

function resetGame(message = 'New game started. Goat places first.', focus = true) {
  if (gameMode === 'online') {
    online?.onNewGame();
    return;
  }
  restartLocalGame(message, focus);
}

function cancelComputerTurn() {
  if (aiTimer !== null) window.clearTimeout(aiTimer);
  aiTimer = null;
  isThinking = false;
}

function restartLocalGame(message, focus) {
  if (aiTimer !== null) window.clearTimeout(aiTimer);
  aiTimer = null;
  isThinking = false;
  announcedWinner = null;
  lastPhase = 'placement';
  lastTrappedCount = 0;
  state = initializeGame();
  playSound('newgame');
  statusElement.textContent = message;
  if (resultDialog.open) resultDialog.close();
  renderGame();
  if (focus) newGameButton.focus();
}

function changeGameMode(event) {
  const requestedMode = event.currentTarget.value;
  if (requestedMode === gameMode) return;
  if (modeChangeRequiresConfirmation(state, gameMode, requestedMode) && !window.confirm('Changing game mode will start a new game. Continue?')) {
    modeInputs.forEach(input => { input.checked = input.value === gameMode; });
    statusElement.textContent = 'Game mode change canceled.';
    return;
  }
  gameMode = requestedMode;
  writePreference('baghchal:gameMode', gameMode);
  updatePlayerSideOptions();
  resetGame('Game mode changed. New game started. Goat places first.', false);
}

function changePlayerSide(event) {
  const requestedSide = event.currentTarget.value;
  if (requestedSide === playerSide) return;
  if (hasGameProgress(state) && !window.confirm('Changing your side will start a new game. Continue?')) {
    sideInputs.forEach(input => { input.checked = input.value === playerSide; });
    statusElement.textContent = 'Player side change canceled.';
    return;
  }
  playerSide = requestedSide;
  writePreference('baghchal:playerSide', playerSide);
  resetGame(`You are playing as the ${playerSide === 'tiger' ? 'Tigers' : 'Goats'}. New game started.`, false);
}

mountBoard(boardElement, handleNodeActivate);
newGameButton.addEventListener('click', () => resetGame());
rulesButton.addEventListener('click', () => {
  rulesDialog.showModal();
  document.getElementById('rules-close').focus();
});
document.getElementById('rules-close').addEventListener('click', () => rulesDialog.close());
rulesDialog.addEventListener('close', () => rulesButton.focus());
soundButton.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  setSoundEnabled(soundEnabled);
  updateSoundButton();
  if (soundEnabled) playSound('select', 'goat');
});
document.getElementById('result-new-game').addEventListener('click', () => resetGame());
document.getElementById('result-close').addEventListener('click', () => resultDialog.close());
resultDialog.addEventListener('close', () => newGameButton.focus());
modeInputs.forEach(input => input.addEventListener('change', changeGameMode));
sideInputs.forEach(input => input.addEventListener('change', changePlayerSide));
difficultyInputs.forEach(input => input.addEventListener('change', event => {
  if (!DIFFICULTIES.includes(event.currentTarget.value)) return;
  difficulty = event.currentTarget.value;
  writePreference('baghchal:difficulty', difficulty);
}));
updatePlayerSideOptions();
updateSoundButton();
renderGame();

// API for pages with a start menu and for online play ----------------------------

// Starts a fresh game. mode: 'computer' | 'pvp' | 'online'. For online games
// pass an adapter: { canMove(), opponentLabel(), onLocalMove(move), onNewGame(), resultMessage?(state) }.
export function startGame({ mode, side = playerSide, level = difficulty, adapter = null, message } = {}) {
  cancelComputerTurn();
  gameMode = ['computer', 'pvp', 'online'].includes(mode) ? mode : 'pvp';
  playerSide = side === 'tiger' ? 'tiger' : 'goat';
  difficulty = DIFFICULTIES.includes(level) ? level : difficulty;
  online = gameMode === 'online' ? adapter : null;
  if (gameMode !== 'online') {
    writePreference('baghchal:gameMode', gameMode);
    writePreference('baghchal:playerSide', playerSide);
    writePreference('baghchal:difficulty', difficulty);
  }
  modeInputs.forEach(input => { input.checked = input.value === gameMode; });
  sideInputs.forEach(input => { input.checked = input.value === playerSide; });
  difficultyInputs.forEach(input => { input.checked = input.value === difficulty; });
  updatePlayerSideOptions();
  restartLocalGame(message || (gameMode === 'online' ? 'Connecting…' : 'New game started. Goat places first.'), false);
}

// Replaces the board with a state received from the server. lastMove is the
// move that produced it ({ type, by, captured }) and picks the sound to play;
// silent skips sounds (first load, resync after reconnecting).
export function loadRemoteState(remote, { lastMove = null, silent = false, message } = {}) {
  cancelComputerTurn();
  const previousWinner = state.winner;
  state = { ...remote, board: [...remote.board], selectedNode: null };
  const trappedCount = getTrappedTigers(state).length;
  if (silent || lastMove?.type === 'rematch') {
    lastPhase = state.phase;
    lastTrappedCount = trappedCount;
    announcedWinner = silent ? state.winner : null;
  }
  if (!silent && lastMove) {
    if (lastMove.type === 'rematch') playSound('newgame');
    else if (lastMove.type === 'place') playSound('placement', 'goat');
    else if (lastMove.type === 'move' && lastMove.by === 'tiger') playSound(lastMove.captured ? 'capture' : 'move', 'tiger');
    else if (lastMove.type === 'move') playSound('move', 'goat');
  }
  if (!state.winner && previousWinner && resultDialog.open) resultDialog.close();
  if (message) statusElement.textContent = message;
  renderGame();
}

// Re-renders after the online adapter's own status changes (connected, opponent joined…).
export function refreshGame(message) {
  if (message) statusElement.textContent = message;
  renderGame();
}

// Stops any pending computer move and detaches online play (used when leaving to the menu).
export function stopGame() {
  cancelComputerTurn();
  online = null;
  gameMode = 'pvp';
  if (resultDialog.open) resultDialog.close();
}

export function getGameState() {
  return { ...state, board: [...state.board] };
}
