const instantGames = window.FBInstant;
const loadingScreen = document.getElementById('instant-games-loading');
const loadingMessage = document.getElementById('instant-games-loading-message');
const gameContent = document.getElementById('main-content');

loadingScreen.hidden = false;
gameContent.hidden = true;

try {
  if (!instantGames) {
    throw new Error('The Facebook Instant Games SDK is unavailable.');
  }

  await instantGames.initializeAsync();
  instantGames.setLoadingProgress(30);
  await import('./game.js');
  instantGames.setLoadingProgress(100);
  await instantGames.startGameAsync();

  loadingScreen.hidden = true;
  gameContent.hidden = false;
} catch (error) {
  console.error('Unable to start Bagh-Chal in Facebook Instant Games.', error);
  loadingMessage.textContent = 'Facebook Instant Games could not start Bagh-Chal. Please close the game and try again.';
}
