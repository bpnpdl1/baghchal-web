// Single-page game controller, shared by the Facebook build and the website
// (keep both copies identical): menu screens, starting games, and online play
// (Supabase for the game; inside Facebook also the friend picker and "your
// turn" messages). Online play only switches on when the page has the online
// screen (#start-online); the website currently leaves it out. 2 Players shows
// wherever the page has its button.
import { getGameState, loadRemoteState, refreshGame, startGame, stopGame } from './game.js';
import { FB_TEMPLATE_CHALLENGE, FB_TEMPLATE_YOUR_TURN } from './online-config.js';
import { playSound } from './sound.js';
import { readPreference, writePreference } from './storage.js';

const startScreen = document.getElementById('start-screen');
const startCard = startScreen.querySelector('.start-card');
const views = [...startScreen.querySelectorAll('.menu-view')];
const gameScreen = document.getElementById('main-content');
const newGameButton = document.getElementById('new-game-button');
const resultNewGameButton = document.getElementById('result-new-game');
const resultDialog = document.getElementById('game-result-modal');
const onlineBar = document.getElementById('online-bar');
const presence = document.getElementById('online-presence');
const presenceText = document.getElementById('online-presence-text');
const codeChip = document.getElementById('online-code-chip');
const codeValue = document.getElementById('online-code-value');
const resignButton = document.getElementById('resign-button');
const onlineMessage = document.getElementById('online-message');
const challengeButton = document.getElementById('online-challenge');
const resumeButton = document.getElementById('resume-online');
const resumeDescription = document.getElementById('resume-online-desc');
const confirmDialog = document.getElementById('confirm-modal');

const sideName = side => side === 'tiger' ? 'Tigers' : 'Goats';
const radios = name => [...document.querySelectorAll(`input[name="${name}"]`)];
const checkedValue = (name, fallback) => radios(name).find(input => input.checked)?.value || fallback;
const delay = ms => new Promise(resolve => window.setTimeout(resolve, ms));

let onlineModule = null;
let match = null;
let resumeGameId = null;
let busy = false;

// The Facebook build sets window.baghchalFacebook before loading this module.
const isWebsite = !window.baghchalFacebook;
const onlineEnabled = Boolean(document.getElementById('start-online'));
const shareButton = document.getElementById('share-link-button');

// Facebook ---------------------------------------------------------------------

function facebook() {
  return window.baghchalFacebook?.available ? window.FBInstant : null;
}

function supports(api) {
  try {
    return Boolean(facebook()?.getSupportedAPIs?.().includes(api));
  } catch {
    return false;
  }
}

function facebookPlayerId() {
  try { return facebook()?.player.getID() || null; } catch { return null; }
}

function facebookContextId() {
  try { return facebook()?.context.getID() || null; } catch { return null; }
}

// Posts a message in the chat with the friend. Only possible while the game is
// open in that same chat; failures (e.g. template not set up yet) are ignored.
async function sendFacebookUpdate(kind) {
  const instant = facebook();
  if (!instant || !match || !supports('updateAsync')) return;
  if (!match.id.startsWith('fb-') || facebookContextId() !== match.id.slice(3)) return;
  const challenge = kind === 'challenge';
  try {
    await instant.updateAsync({
      action: 'CUSTOM',
      template: challenge ? FB_TEMPLATE_CHALLENGE : FB_TEMPLATE_YOUR_TURN,
      cta: challenge ? 'Play' : 'Your Turn',
      text: { default: challenge ? 'I challenge you to BaghChal: Tigers vs Goats!' : 'Your move in BaghChal!' },
      data: { baghchalGame: match.id },
      strategy: challenge ? 'IMMEDIATE' : 'LAST',
      notification: 'PUSH'
    });
  } catch (error) {
    console.warn('Facebook message not sent.', error);
  }
}

// Screens ------------------------------------------------------------------------

function setView(name) {
  startCard.dataset.view = name;
  views.forEach(view => { view.hidden = view.dataset.viewName !== name; });
  const first = views.find(view => !view.hidden)?.querySelector('button:not([hidden]):not(:disabled)');
  first?.focus();
}

async function showMenu(view = 'home') {
  stopGame();
  await closeMatch();
  gameScreen.hidden = true;
  startScreen.hidden = false;
  setView(view);
  findResumableGame();
}

function showGame() {
  startScreen.hidden = true;
  gameScreen.hidden = false;
}

function setOnlineMessage(text, isError = false) {
  onlineMessage.textContent = text;
  onlineMessage.classList.toggle('is-error', isError);
}

function setBusy(value) {
  busy = value;
  startScreen.querySelectorAll('.menu-view[data-view-name="online"] button, #online-code, #resume-online')
    .forEach(element => { element.disabled = value; });
}

function confirmAction(title, message, okLabel) {
  document.getElementById('confirm-title').textContent = title;
  document.getElementById('confirm-message').textContent = message;
  document.getElementById('confirm-ok').textContent = okLabel;
  confirmDialog.returnValue = 'cancel';
  confirmDialog.showModal();
  return new Promise(resolve => {
    confirmDialog.addEventListener('close', () => resolve(confirmDialog.returnValue === 'ok'), { once: true });
  });
}

// Names under "Goats" and "Tigers" on the player cards.
function labelPlayers(mode, mySide) {
  const labels = mode === 'pvp'
    ? { goat: 'Player 1', tiger: 'Player 2' }
    : { [mySide]: 'You', [mySide === 'tiger' ? 'goat' : 'tiger']: mode === 'online' ? 'Friend' : 'Computer' };
  document.getElementById('goat-player-label').textContent = labels.goat;
  document.getElementById('tiger-player-label').textContent = labels.tiger;
}

// Local games ---------------------------------------------------------------------

function startLocal(mode) {
  const side = checkedValue('start-side', 'goat');
  const level = checkedValue('start-difficulty', 'medium');
  writePreference('baghchal:playerSide', side);
  writePreference('baghchal:difficulty', level);
  updateOnlineUi();
  startGame({ mode, side, level });
  labelPlayers(mode, side);
  showGame();
  newGameButton.focus();
}

// Online games --------------------------------------------------------------------

async function loadOnline() {
  onlineModule ||= await import('./online.js');
  return onlineModule;
}

const adapter = {
  canMove: () => Boolean(match?.canMove),
  opponentLabel: () => 'Your friend',
  onLocalMove: move => submitLocalMove(move),
  onNewGame: () => requestRematch(),
  resultMessage: state => {
    if (!match) return null;
    const last = match.row.last_move;
    if (last?.type === 'resign') return last.by === match.mySide ? 'You resigned this game.' : 'Your friend resigned. You win!';
    const reason = state.winner === 'tiger' ? 'Five goats were captured.' : 'All four Tigers are trapped.';
    return state.winner === match.mySide ? `You win! ${reason}` : `Your friend wins. ${reason}`;
  }
};

function sameState(a, b) {
  return Boolean(a && b) && a.turn === b.turn && a.winner === b.winner && a.goatsPlaced === b.goatsPlaced
    && a.goatsCaptured === b.goatsCaptured && JSON.stringify(a.board) === JSON.stringify(b.board);
}

function turnMessage() {
  if (!match) return '';
  const { row } = match;
  if (row.status === 'waiting') {
    const code = onlineModule?.gameCodeOf(row.id);
    return code ? `Send your friend the code ${code}. The game starts when they join.` : 'Waiting for your friend to join…';
  }
  if (row.status === 'finished') return 'Game over. Tap Rematch to play again with sides swapped.';
  return row.state.turn === match.mySide ? 'Your turn.' : 'Waiting for your friend to move…';
}

function describeOpponentMove(last) {
  if (!last) return '';
  if (last.type === 'place') return `Your friend placed a Goat at point ${last.to}.`;
  if (last.type === 'move' && last.by === 'tiger') return last.captured ? 'Your friend’s Tiger captured a Goat!' : `Your friend moved a Tiger to point ${last.to}.`;
  if (last.type === 'move') return `Your friend moved a Goat to point ${last.to}.`;
  return '';
}

function updateOnlineUi() {
  const online = Boolean(match);
  if (onlineBar) onlineBar.hidden = !online;
  newGameButton.textContent = online ? 'Rematch' : 'New Game';
  resultNewGameButton.textContent = online ? 'Rematch' : 'New Game';
  newGameButton.disabled = online && match.row.status !== 'finished';
  if (!online) return;

  const { row } = match;
  let presenceState = 'online';
  let label = 'Friend online';
  if (!match.connected) { presenceState = 'offline'; label = match.hasConnected ? 'Reconnecting…' : 'Connecting…'; }
  else if (row.status === 'waiting') { presenceState = 'waiting'; label = 'Waiting for your friend'; }
  else if (!match.opponentOnline) { presenceState = 'away'; label = facebook() ? 'Friend away · they’ll get a message' : 'Friend away'; }
  presence.dataset.state = presenceState;
  presenceText.textContent = label;

  const code = onlineModule?.gameCodeOf(row.id);
  codeChip.hidden = !code;
  codeValue.textContent = code || '';
  if (shareButton) shareButton.hidden = !(isWebsite && code && row.status === 'waiting');
  resignButton.disabled = row.status !== 'active';
}

function handleRow(row, previous) {
  if (!match) return;
  const side = match.mySide;
  const local = getGameState();

  if (row.round !== previous.round) {
    startGame({ mode: 'online', side, adapter, message: `Rematch! You are now the ${sideName(side)}. ${turnMessage()}` });
    labelPlayers('online', side);
    loadRemoteState(row.state, { silent: true });
  } else if (previous.status === 'waiting' && row.status === 'active') {
    playSound('select', 'goat');
    refreshGame(`Your friend joined! ${turnMessage()}`);
  } else if (row.move_no !== previous.move_no && row.last_move?.by !== side) {
    const last = row.last_move;
    const text = last?.type === 'resign' ? 'Your friend resigned.' : `${describeOpponentMove(last)} ${turnMessage()}`;
    loadRemoteState(row.state, { lastMove: last, message: text });
  } else if (row.last_move?.type === 'resign' && row.move_no !== previous.move_no) {
    loadRemoteState(row.state, { lastMove: row.last_move, message: 'You resigned.' });
  } else if (!sameState(row.state, local)) {
    // Our own move came back different (or we were out of date): trust the server.
    loadRemoteState(row.state, { silent: true, message: `Board updated. ${turnMessage()}` });
  } else {
    refreshGame();
  }
  updateOnlineUi();
}

async function submitLocalMove(move) {
  const current = match;
  if (!current) return;
  const moveNo = current.row.move_no;
  updateOnlineUi();
  try {
    await current.submitMove(move, moveNo);
    if (current !== match) return;
    if (!current.opponentOnline && current.row.status === 'active') sendFacebookUpdate('turn');
    refreshGame(current.row.status === 'finished' ? undefined : turnMessage());
  } catch (error) {
    if (current === match) refreshGame(onlineModule.describeError(error));
  }
  updateOnlineUi();
}

async function requestRematch() {
  if (!match) return;
  if (match.row.status !== 'finished') {
    refreshGame('Finish or resign this game before a rematch.');
    return;
  }
  try {
    await match.rematch();
    if (!match.opponentOnline) sendFacebookUpdate('turn');
  } catch (error) {
    refreshGame(onlineModule.describeError(error));
  }
}

async function resign() {
  if (!match || match.row.status !== 'active') return;
  const confirmed = await confirmAction('Resign this game?', 'Your friend will win this round. You can ask for a rematch afterwards.', 'Resign');
  if (!confirmed || !match) return;
  try {
    await match.resign();
    sendFacebookUpdate('turn');
  } catch (error) {
    refreshGame(onlineModule.describeError(error));
  }
}

async function closeMatch() {
  const current = match;
  match = null;
  updateOnlineUi();
  if (current) await current.close();
}

// Opens (creating if needed) an online game and switches to the board.
// joining: the player typed a code, so the game must already exist.
async function enterMatch(gameId, { side = checkedValue('online-side', 'goat'), announce = false, joining = false } = {}) {
  if (busy) return false;
  setBusy(true);
  setOnlineMessage('Connecting…');
  try {
    const online = await loadOnline();
    if (joining) {
      const existing = await online.peekGame(gameId);
      if (!existing) {
        setOnlineMessage('No game found with that code. Check the letters and try again.', true);
        return false;
      }
    }
    await closeMatch();
    const opened = await online.openMatch({
      gameId,
      side,
      facebookPlayerId: facebookPlayerId(),
      hooks: {
        onRow: (row, previous) => { if (match === opened) handleRow(row, previous); },
        onPresence: () => { if (match === opened) { updateOnlineUi(); refreshGame(); } },
        onConnection: connected => {
          if (match !== opened) return;
          updateOnlineUi();
          refreshGame(connected ? turnMessage() : 'Connection lost. Reconnecting…');
        }
      }
    });
    match = opened;
    writePreference('baghchal:lastOnlineGame', gameId);
    startGame({ mode: 'online', side: opened.mySide, adapter, message: turnMessage() });
    labelPlayers('online', opened.mySide);
    loadRemoteState(opened.row.state, { silent: true, message: turnMessage() });
    updateOnlineUi();
    setOnlineMessage('');
    showGame();
    if (announce) sendFacebookUpdate('challenge');
    return true;
  } catch (error) {
    console.error('Online play failed.', error);
    setOnlineMessage(onlineModule ? onlineModule.describeError(error) : 'Online play could not load. Check your connection.', true);
    if (!gameScreen.hidden) await showMenu('online');
    return false;
  } finally {
    setBusy(false);
  }
}

const PICKER_MESSAGES = {
  CLIENT_UNSUPPORTED_OPERATION: 'This Facebook app cannot pick friends here. Use Create Game Code instead.',
  NETWORK_FAILURE: 'No connection to Facebook. Check your internet and try again.',
  PENDING_REQUEST: 'The friend picker is already opening. Please wait a moment.'
};

// Opens Facebook's friend picker. Resolves 'ok' once the game is in a chat with
// the chosen friend, 'cancelled' if the player closed it, or throws.
async function pickFriend(instant) {
  try {
    await instant.context.chooseAsync();
    return 'ok';
  } catch (error) {
    if (error?.code === 'USER_INPUT') return 'cancelled';
    // Picked the chat the game is already open in: nothing to switch, just use it.
    if (error?.code === 'SAME_CONTEXT') return 'ok';
    // Some clients only support the older createAsync() picker.
    if (['CLIENT_UNSUPPORTED_OPERATION', 'INVALID_PARAM'].includes(error?.code) && supports('context.createAsync')) {
      try {
        await instant.context.createAsync();
        return 'ok';
      } catch (fallbackError) {
        if (fallbackError?.code === 'USER_INPUT') return 'cancelled';
        if (fallbackError?.code === 'SAME_CONTEXT') return 'ok';
        throw fallbackError;
      }
    }
    throw error;
  }
}

async function challengeFriend() {
  const instant = facebook();
  if (!instant) return;
  setOnlineMessage('');
  let outcome;
  try {
    outcome = await pickFriend(instant);
  } catch (error) {
    console.error('Facebook friend picker failed.', error?.code, error?.message, error);
    const code = error?.code || 'UNKNOWN';
    setOnlineMessage(PICKER_MESSAGES[code] || `Could not open the friend picker (${code}). You can use Create Game Code instead.`, true);
    return;
  }
  if (outcome === 'cancelled') return;
  const contextId = facebookContextId();
  if (!contextId) {
    setOnlineMessage('Pick a friend to challenge.', true);
    return;
  }
  const online = await loadOnline();
  await enterMatch(online.facebookGameId(contextId), { announce: true });
}

// Shows "Continue Online Game" when this chat (or the last code game) has a game in progress.
async function findResumableGame() {
  if (!onlineEnabled) return;
  resumeButton.hidden = true;
  resumeGameId = null;
  const contextId = facebookContextId();
  const lastGame = readPreference('baghchal:lastOnlineGame');
  const candidate = contextId ? `fb-${contextId}` : lastGame;
  if (!candidate) return;
  try {
    const online = await loadOnline();
    const row = await online.peekGame(candidate);
    if (!row || row.status === 'finished' || startScreen.hidden) return;
    const { data } = await (await online.getClient()).auth.getSession();
    const mine = [row.tiger_player, row.goat_player].includes(data.session?.user?.id);
    if (!mine && !contextId) return;
    resumeGameId = candidate;
    resumeDescription.textContent = mine
      ? (row.status === 'waiting' ? 'Waiting for your friend to join.' : 'Pick up where you left off.')
      : 'Your friend is waiting for you in this chat.';
    resumeButton.hidden = false;
  } catch {
    // No connection: the menu works without the resume button.
  }
}

// Start-up -------------------------------------------------------------------------

function restorePickers() {
  const side = readPreference('baghchal:playerSide');
  const level = readPreference('baghchal:difficulty');
  radios('start-side').forEach(input => { if (input.value === side) input.checked = true; });
  radios('online-side').forEach(input => { if (input.value === side) input.checked = true; });
  radios('start-difficulty').forEach(input => { if (input.value === level) input.checked = true; });
}

document.getElementById('start-computer').addEventListener('click', () => setView('computer'));
document.getElementById('start-pvp')?.addEventListener('click', () => startLocal('pvp'));
document.getElementById('computer-start').addEventListener('click', () => startLocal('computer'));
startScreen.querySelectorAll('[data-back]').forEach(button => button.addEventListener('click', () => setView('home')));
if (onlineEnabled) {
document.getElementById('start-online').addEventListener('click', () => {
  setOnlineMessage('');
  challengeButton.hidden = !(supports('context.chooseAsync'));
  setView('online');
});
challengeButton.addEventListener('click', challengeFriend);
document.getElementById('online-create').addEventListener('click', async () => {
  const online = await loadOnline();
  await enterMatch(online.codeGameId(online.newGameCode()));
});
document.getElementById('online-join-form').addEventListener('submit', async event => {
  event.preventDefault();
  const online = await loadOnline();
  const code = online.normalizeCode(document.getElementById('online-code').value);
  if (code.length !== online.CODE_LENGTH) {
    setOnlineMessage(`Enter the ${online.CODE_LENGTH}-letter code from your friend.`, true);
    return;
  }
  await enterMatch(online.codeGameId(code), { joining: true });
});
document.getElementById('online-code').addEventListener('input', event => {
  const position = event.target.selectionStart;
  event.target.value = event.target.value.toUpperCase();
  event.target.setSelectionRange(position, position);
});
resumeButton.addEventListener('click', () => { if (resumeGameId) enterMatch(resumeGameId); });
resignButton.addEventListener('click', resign);
}

// Copy the game code. The Clipboard API can be blocked inside the Facebook
// iframe, so fall back to the older select-and-copy method.
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
    document.body.append(field);
    field.select();
    field.setSelectionRange(0, text.length);
    let copied = false;
    try { copied = document.execCommand('copy'); } catch { copied = false; }
    field.remove();
    return copied;
  }
}

const copyButton = document.getElementById('copy-code-button');
let copyTimer = null;
copyButton?.addEventListener('click', async () => {
  const code = codeValue.textContent.trim();
  if (!code) return;
  const copied = await copyText(code);
  copyButton.classList.toggle('is-copied', copied);
  copyButton.querySelector('.copy-label').textContent = copied ? 'Copied!' : 'Copy failed';
  copyButton.setAttribute('aria-label', copied ? `Game code ${code} copied` : 'Could not copy the game code');
  window.clearTimeout(copyTimer);
  copyTimer = window.setTimeout(() => {
    copyButton.classList.remove('is-copied');
    copyButton.querySelector('.copy-label').textContent = 'Copy';
    copyButton.setAttribute('aria-label', 'Copy game code');
  }, 1800);
});
// Website: share an invite link that opens straight into the game.
function inviteUrl(code) {
  return new URL(`play.html?join=${encodeURIComponent(code)}`, window.location.href).href;
}

let shareTimer = null;
shareButton?.addEventListener('click', async () => {
  const code = codeValue.textContent.trim();
  if (!code) return;
  const url = inviteUrl(code);
  const label = shareButton.querySelector('.copy-label');
  if (navigator.share) {
    try {
      await navigator.share({ title: 'BaghChal', text: `Play BaghChal with me! Game code: ${code}`, url });
      return;
    } catch (error) {
      if (error?.name === 'AbortError') return;
    }
  }
  const copied = await copyText(url);
  shareButton.classList.toggle('is-copied', copied);
  label.textContent = copied ? 'Link copied!' : 'Copy failed';
  window.clearTimeout(shareTimer);
  shareTimer = window.setTimeout(() => {
    shareButton.classList.remove('is-copied');
    label.textContent = 'Share link';
  }, 1800);
});

// Website: opened from an invite link (play.html?join=CODE).
async function joinFromLink() {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('join');
  if (raw === null || !onlineEnabled) return false;
  params.delete('join');
  const query = params.toString();
  window.history.replaceState(null, '', window.location.pathname + (query ? `?${query}` : '') + window.location.hash);
  const online = await loadOnline();
  const code = online.normalizeCode(raw);
  setView('online');
  if (code.length !== online.CODE_LENGTH) {
    setOnlineMessage('That invite link is not valid. Ask your friend for the game code.', true);
    return true;
  }
  document.getElementById('online-code').value = code;
  await enterMatch(online.codeGameId(code), { joining: true });
  return true;
}

// Website: warn before closing the tab in the middle of an online game.
window.addEventListener('beforeunload', event => {
  if (!isWebsite || match?.row.status !== 'active') return;
  event.preventDefault();
  event.returnValue = '';
});

document.getElementById('menu-button').addEventListener('click', () => showMenu('home'));
document.getElementById('result-menu').addEventListener('click', () => {
  resultDialog.close();
  showMenu('home');
});
radios('start-side').forEach(input => input.addEventListener('change', () => {
  radios('online-side').forEach(other => { other.checked = other.value === input.value; });
}));

restorePickers();
// Website links can open a menu screen directly: play.html#computer or #online.
const startView = window.location.hash.slice(1);
showMenu(startView === 'computer' || (startView === 'online' && onlineEnabled) ? startView : 'home');

// Facebook's Instant Games rules keep players inside Facebook, so there the
// website is shown as plain text; everywhere else it stays a real link.
function brandAsText() {
  document.querySelectorAll('a.brand-link').forEach(link => {
    const text = document.createElement('span');
    text.className = 'brand-link';
    text.textContent = link.textContent;
    link.replaceWith(text);
  });
}

// Opened from a Facebook challenge or "your turn" message: go straight to that game.
(async () => {
  if (isWebsite) {
    await joinFromLink();
    return;
  }
  const ready = await Promise.race([window.baghchalFacebook?.ready ?? Promise.resolve(false), delay(8000).then(() => false)]);
  if (!ready) return;
  brandAsText();
  let entry = null;
  try { entry = window.FBInstant.getEntryPointData(); } catch { entry = null; }
  const gameId = typeof entry?.baghchalGame === 'string' ? entry.baghchalGame : null;
  if (gameId && /^(fb|code)-[A-Za-z0-9_-]{2,72}$/.test(gameId) && !startScreen.hidden) {
    await enterMatch(gameId);
  } else {
    findResumableGame();
  }
})();
