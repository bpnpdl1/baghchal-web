import { chooseGoatMove, chooseTigerMove, getAllGoatActions } from './ai.js';
import { mountBoard, renderBoard } from './board.js?v=2';
import { canHumanInteract, hasGameProgress, isComputerTurn, modeChangeRequiresConfirmation } from './mode.js';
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
const undoButton = document.getElementById('undo-button');
const rulesButton = document.getElementById('rules-button');
const rulesDialog = document.getElementById('rules-modal');
const soundButton = document.getElementById('sound-button');
const modeInputs = [...document.querySelectorAll('input[name="game-mode"]')];
const sideInputs = [...document.querySelectorAll('input[name="player-side"]')];
const sideOptions = document.getElementById('player-side-options');
let state = initializeGame();
const storedMode = readPreference('baghchal:gameMode');
let gameMode = storedMode === 'computer' || storedMode === 'pvp'
  ? storedMode
  : modeInputs.find(input => input.checked)?.value || 'pvp';
const storedSide = readPreference('baghchal:playerSide');
let playerSide = storedSide === 'tiger' || storedSide === 'goat' ? storedSide : 'goat';
let soundEnabled = readPreference('baghchal:soundEnabled') === 'true';
let aiTimer = null;
let isThinking = false;
let audioContext = null;
const history = [];
const HISTORY_LIMIT = 100;
const MAX_UNDO_USES = 3;
let undoUses = 0;
let announcedWinner = null;
modeInputs.forEach(input => { input.checked = input.value === gameMode; });
sideInputs.forEach(input => { input.checked = input.value === playerSide; });

function updatePlayerSideOptions() {
  sideOptions.hidden = gameMode !== 'computer';
}

function cloneState(value) {
  return JSON.parse(JSON.stringify(value));
}

function saveHistorySnapshot() {
  history.push(cloneState(state));
  if (history.length > HISTORY_LIMIT) history.shift();
}

function updateSoundButton() {
  soundButton.textContent = `Sound: ${soundEnabled ? 'On' : 'Off'}`;
  soundButton.setAttribute('aria-pressed', String(soundEnabled));
  soundButton.setAttribute('aria-label', `${soundEnabled ? 'Mute' : 'Enable'} game sounds`);
}

function playSound(kind) {
  if (!soundEnabled) return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    audioContext ||= new AudioContextClass();
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    const tones = {
      placement: [440],
      move: [520],
      capture: [260, 190],
      victory: [523, 659, 784]
    }[kind] || [440];
    const start = audioContext.currentTime;
    tones.forEach((frequency, index) => {
      const at = start + index * .11;
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = kind === 'capture' ? 'triangle' : 'sine';
      oscillator.frequency.setValueAtTime(frequency, at);
      gain.gain.setValueAtTime(.0001, at);
      gain.gain.exponentialRampToValueAtTime(.045, at + .015);
      gain.gain.exponentialRampToValueAtTime(.0001, at + .16);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(at);
      oscillator.stop(at + .17);
    });
  } catch { /* Audio is an optional enhancement. */ }
}

function renderGame() {
  const computerTurn = isComputerTurn(state, gameMode, playerSide);
  const computerSide = playerSide === 'goat' ? 'tiger' : 'goat';
  if (computerTurn && !isThinking) {
    isThinking = true;
    statusElement.textContent = `Computer is thinking (${computerSide === 'tiger' ? 'Tigers' : 'Goats'})...`;
  }

  gameStateBadge.textContent = state.winner ? 'Game complete' : state.goatsPlaced > 0 ? 'In progress' : 'Ready to play';

  document.getElementById('current-turn').textContent = state.winner
    ? `${state.winner === 'tiger' ? 'Tigers' : 'Goats'} Win`
    : isThinking ? `Computer (${computerSide === 'tiger' ? 'Tigers' : 'Goats'}) is thinking...` : state.turn === 'goat' ? "Goat's Turn" : "Tiger's Turn";
  document.getElementById('current-phase').textContent = state.phase === 'placement' ? 'Placement Phase' : 'Movement Phase';
  document.getElementById('current-phase-help').textContent = state.winner
    ? 'Start a new game to play again.'
    : isThinking ? `The computer is choosing a ${computerSide === 'tiger' ? 'Tiger move' : state.phase === 'placement' ? 'Goat placement' : 'Goat move'}.`
      : gameMode === 'computer' ? `You play as the ${playerSide === 'tiger' ? 'Tigers' : 'Goats'}; the computer plays as the ${computerSide === 'tiger' ? 'Tigers' : 'Goats'}.`
        : state.phase === 'placement'
          ? 'Place goats one at a time; Tigers move between placements.'
          : state.turn === 'goat' ? 'Move a Goat one connected step.' : 'Tigers may move or capture along connected lines.';
  document.getElementById('goats-placed').textContent = String(state.goatsPlaced);
  document.getElementById('goats-captured').textContent = String(state.goatsCaptured);
  const undoUsesRemaining = MAX_UNDO_USES - undoUses;
  undoButton.disabled = history.length === 0 || undoUsesRemaining === 0;
  undoButton.textContent = `Undo (${undoUsesRemaining} left)`;
  undoButton.setAttribute('aria-label', history.length && undoUsesRemaining
    ? `Undo last move; ${undoUsesRemaining} undo${undoUsesRemaining === 1 ? '' : 'es'} remaining`
    : undoUsesRemaining === 0 ? 'Undo unavailable; the three undo uses have been used' : 'Undo unavailable; no moves to undo');

  const interactionDisabled = Boolean(state.winner || isThinking || computerTurn);
  const legalMoves = interactionDisabled || state.selectedNode === null ? [] : state.turn === 'tiger'
    ? getLegalTigerMoves(state).map(move => ({ ...move, kind: 'tiger' }))
    : getGoatMoves(state, state.selectedNode).map(to => ({ from: state.selectedNode, to, capture: null, kind: 'goat' }));
  renderBoard(boardElement, state.board, state.selectedNode, legalMoves, getTrappedTigers(state), Boolean(state.winner), interactionDisabled);

  if (state.winner) {
    resultTitle.textContent = state.winner === 'tiger' ? 'Tigers Win!' : 'Goats Win!';
    resultMessage.textContent = state.winner === 'tiger'
      ? 'The Tigers have captured five goats.'
      : 'All four Tigers are trapped with no legal move.';
    if (!resultDialog.open) {
      resultDialog.showModal();
      document.getElementById('result-new-game').focus();
      if (announcedWinner !== state.winner) playSound('victory');
    }
    announcedWinner = state.winner;
  } else if (resultDialog.open) {
    resultDialog.close();
    announcedWinner = null;
  } else {
    announcedWinner = null;
  }

  if (computerTurn && aiTimer === null) aiTimer = window.setTimeout(playComputerTurn, 420);
}

function handleNodeActivate(node) {
  if (!canHumanInteract(state, gameMode, isThinking, playerSide)) return;
  if (state.turn === 'goat') {
    if (state.phase === 'placement' && isNodeEmpty(state, node) && state.goatsAvailable > 0) {
      saveHistorySnapshot();
      if (!placeGoat(state, node)) { history.pop(); return; }
      playSound('placement');
      statusElement.textContent = state.winner
        ? 'All four Tigers are trapped. Goats win!'
        : state.phase === 'movement'
          ? 'All 20 goats are placed. Movement Phase has begun.'
          : `Goat placed at point ${node}. Tiger's Turn.`;
      renderGame();
      return;
    }
    if (state.phase !== 'movement') {
      if (state.board[node] === 'goat') statusElement.textContent = 'Goats cannot move until all 20 have been placed.';
      return;
    }
    if (selectGoat(state, node)) {
      const moves = getGoatMoves(state, node);
      statusElement.textContent = moves.length
        ? `Goat at point ${node} selected. Choose a highlighted adjacent point.`
        : `Goat at point ${node} has no adjacent empty point.`;
      renderGame();
      return;
    }
    if (state.selectedNode !== null && isNodeEmpty(state, node) && getGoatMoves(state, state.selectedNode).includes(node)) {
      saveHistorySnapshot();
      if (!moveGoat(state, state.selectedNode, node)) { history.pop(); return; }
      playSound('move');
      statusElement.textContent = state.winner
        ? 'All four Tigers are trapped. Goats win!'
        : `Goat moved to point ${node}. Tiger's Turn.`;
      renderGame();
    }
    return;
  }

  if (selectTiger(state, node)) {
    const moves = getLegalTigerMoves(state, node);
    statusElement.textContent = moves.length
      ? `Tiger at point ${node} selected. Choose a highlighted move or capture.`
      : `Tiger at point ${node} is blocked.`;
    renderGame();
    return;
  }

  if (state.selectedNode !== null && isNodeEmpty(state, node)) {
    const legalMove = getLegalTigerMoves(state, state.selectedNode).some(move => move.to === node);
    if (!legalMove) return;
    saveHistorySnapshot();
    const result = moveTiger(state, state.selectedNode, node);
    if (!result) { history.pop(); return; }
    playSound(result.captured ? 'capture' : 'move');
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
    const action = chooseGoatMove(state);
    const isLegal = action && getAllGoatActions(state).some(move => move.type === action.type && move.from === action.from && move.to === action.to);
    if (!isLegal) {
      checkWinner(state);
      reportComputerFailure(state.winner ? 'Game over.' : 'The computer could not find a legal Goat action.');
      return;
    }
    saveHistorySnapshot();
    const succeeded = action.type === 'place' ? placeGoat(state, action.to) : moveGoat(state, action.from, action.to);
    isThinking = false;
    if (!succeeded) {
      history.pop();
      reportComputerFailure('The computer could not complete that Goat action.');
      return;
    }
    playSound(action.type === 'place' ? 'placement' : 'move');
    statusElement.textContent = action.type === 'place'
      ? `Computer placed a Goat at point ${action.to}. Your turn as Tiger.`
      : `Computer moved a Goat to point ${action.to}. Your turn as Tiger.`;
    renderGame();
    return;
  }

  const action = chooseTigerMove(state);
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
  saveHistorySnapshot();
  const result = moveTiger(state, action.from, action.to);
  isThinking = false;
  if (!result) {
    history.pop();
    checkWinner(state);
    reportComputerFailure(state.winner ? 'Game over.' : 'The computer could not complete that move. Start a new game to try again.');
    return;
  }
  playSound(result.captured ? 'capture' : 'move');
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
  if (aiTimer !== null) window.clearTimeout(aiTimer);
  aiTimer = null;
  isThinking = false;
  history.length = 0;
  undoUses = 0;
  announcedWinner = null;
  state = initializeGame();
  statusElement.textContent = message;
  if (resultDialog.open) resultDialog.close();
  renderGame();
  if (focus) newGameButton.focus();
}

function undoMove() {
  if (!history.length || undoUses >= MAX_UNDO_USES) return;
  if (aiTimer !== null) window.clearTimeout(aiTimer);
  aiTimer = null;
  isThinking = false;
  let previous = history.pop();
  if (gameMode === 'computer' && state.turn === playerSide && previous.turn !== playerSide && history.length) {
    previous = history.pop();
  }
  state = cloneState(previous);
  undoUses += 1;
  announcedWinner = null;
  statusElement.textContent = 'Last move undone.';
  renderGame();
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
undoButton.addEventListener('click', undoMove);
rulesButton.addEventListener('click', () => {
  rulesDialog.showModal();
  document.getElementById('rules-close').focus();
});
document.getElementById('rules-close').addEventListener('click', () => rulesDialog.close());
rulesDialog.addEventListener('close', () => rulesButton.focus());
soundButton.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  writePreference('baghchal:soundEnabled', String(soundEnabled));
  updateSoundButton();
});
document.getElementById('result-new-game').addEventListener('click', () => resetGame());
document.getElementById('result-close').addEventListener('click', () => resultDialog.close());
resultDialog.addEventListener('close', () => newGameButton.focus());
modeInputs.forEach(input => input.addEventListener('change', changeGameMode));
sideInputs.forEach(input => input.addEventListener('change', changePlayerSide));
updatePlayerSideOptions();
updateSoundButton();
renderGame();
