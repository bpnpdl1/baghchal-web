const instantGames = window.FBInstant;
const loadingScreen = document.getElementById('instant-games-loading');
const loadingMessage = document.getElementById('instant-games-loading-message');
const loadingBar = document.getElementById('instant-games-loading-bar');
const loadingFill = document.getElementById('instant-games-loading-fill');
const gameContent = document.getElementById('main-content');

loadingScreen.hidden = false;
gameContent.hidden = true;

let progress = 0;
let target = 0;
const waiters = [];

function applyProgress(value) {
  progress = Math.max(progress, Math.min(100, Math.round(value)));
  if (loadingMessage) {
    loadingMessage.textContent = progress >= 100 ? 'Ready!' : `Loading BaghChal… ${progress}%`;
  }
  if (loadingBar) loadingBar.setAttribute('aria-valuenow', String(progress));
  if (loadingFill) loadingFill.style.width = `${progress}%`;
  if (instantGames && typeof instantGames.setLoadingProgress === 'function') {
    try {
      instantGames.setLoadingProgress(progress);
    } catch (error) {
      // The SDK rejects progress before initializeAsync resolves; the visible bar still moves.
    }
  }
  for (let index = waiters.length - 1; index >= 0; index -= 1) {
    if (progress >= waiters[index].value) {
      waiters[index].resolve();
      waiters.splice(index, 1);
    }
  }
}

function waitFor(value) {
  target = Math.max(target, Math.min(100, Math.round(value)));
  if (progress >= target) return Promise.resolve();
  return new Promise(resolve => waiters.push({ value: target, resolve }));
}

// Fill in small increments (3, 6, 9, …) so the Facebook loading ring animates
// instead of jumping straight from one milestone to the next.
const ticker = window.setInterval(() => {
  if (progress < target) applyProgress(Math.min(target, progress + 3));
}, 60);

try {
  if (!instantGames) {
    throw new Error('The Facebook Instant Games SDK is unavailable.');
  }

  applyProgress(3);
  const initialized = instantGames.initializeAsync();
  await Promise.all([initialized, waitFor(15)]);

  const gameLoaded = import('./game.js');
  await Promise.all([gameLoaded, waitFor(90)]);

  await waitFor(100);
  await instantGames.startGameAsync();

  window.clearInterval(ticker);
  loadingScreen.hidden = true;
  gameContent.hidden = false;
} catch (error) {
  window.clearInterval(ticker);
  console.error('Unable to start BaghChal in Facebook Instant Games.', error);
  if (loadingMessage) loadingMessage.textContent = 'Facebook Instant Games could not start BaghChal. Please close the game and try again.';
}
