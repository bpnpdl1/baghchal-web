export function isComputerTurn(state, gameMode, playerSide = 'goat') {
  return gameMode === 'computer' && state.turn !== playerSide && !state.winner;
}

export function canHumanInteract(state, gameMode, isThinking, playerSide = 'goat') {
  return !state.winner && !isThinking && !isComputerTurn(state, gameMode, playerSide);
}

export function hasGameProgress(state) {
  return state.goatsPlaced > 0 || state.goatsCaptured > 0 || Boolean(state.winner);
}

export function modeChangeRequiresConfirmation(state, currentMode, requestedMode) {
  if (currentMode === requestedMode) return false;
  return hasGameProgress(state);
}
