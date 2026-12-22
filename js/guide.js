import { mountBoard, renderBoard } from './board.js?v=2';
import { isSoundEnabled, playSound, setSoundEnabled } from './sound.js';
import {
  getGoatMoves,
  getLegalTigerMoves,
  getTrappedTigers,
  initializeGame,
  moveGoat,
  moveTiger,
  placeGoat,
  selectGoat,
  selectTiger
} from './rules.js';

const boardSvg = document.getElementById('guide-board');
const stepPill = document.getElementById('guide-step-pill');
const phaseTag = document.getElementById('guide-phase-tag');
const taskBadge = document.getElementById('guide-task-badge');
const actionPrompt = document.getElementById('guide-action-prompt');
const resetStepBtn = document.getElementById('guide-reset-step');

const primaryImg = document.getElementById('guide-character-primary');
const primaryName = document.getElementById('guide-character-primary-name');

const speakerLabel = document.getElementById('guide-speaker-label');
const ruleCategory = document.getElementById('guide-rule-category');
const lessonTitle = document.getElementById('guide-lesson-title');
const lessonBody = document.getElementById('guide-lesson-body');
const lessonBullets = document.getElementById('guide-lesson-bullets');

const progressDots = document.getElementById('guide-progress-dots');
const prevBtn = document.getElementById('guide-prev-btn');
const nextBtn = document.getElementById('guide-next-btn');
const soundButton = document.getElementById('guide-sound-button');
let soundEnabled = isSoundEnabled();
const speechSupported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
const speechBubble = document.querySelector('.guide-speech-bubble');
const companion = document.getElementById('guide-companion');
const pointer = document.getElementById('guide-pointer');
let talkTimer = null;

function setTalking(active) {
  primaryImg.classList.toggle('is-talking', active);
  speechBubble?.classList.toggle('is-talking', active);
}

function pulseTalking(duration = 1200) {
  window.clearTimeout(talkTimer);
  setTalking(true);
  talkTimer = window.setTimeout(() => setTalking(false), duration);
}

// Read guide lines aloud. The goat speaks higher and faster; the tiger lower and slower.
function speak(text, speaker = 'goat') {
  if (!soundEnabled || !speechSupported || !text) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.pitch = speaker === 'tiger' ? .65 : 1.35;
  utterance.rate = speaker === 'tiger' ? .92 : 1.05;
  utterance.onstart = () => {
    window.clearTimeout(talkTimer);
    setTalking(true);
  };
  utterance.onend = () => setTalking(false);
  utterance.onerror = () => setTalking(false);
  const voices = window.speechSynthesis.getVoices().filter(voice => voice.lang.startsWith('en'));
  const voice = speaker === 'tiger'
    ? voices.find(item => /male|david|daniel|george|fred|alex/i.test(item.name))
    : voices.find(item => /female|zira|samantha|hazel|susan|karen/i.test(item.name));
  if (voice) utterance.voice = voice;
  window.speechSynthesis.speak(utterance);
}

// Point the bouncing CoC-style arrow at the next thing to tap: the active board
// point when it is on screen, otherwise the Next button.
function updatePointer() {
  if (!pointer || !nextBtn) return;
  const lesson = lessons[currentStepIndex];
  const task = lesson.interactive;
  let target = null;

  if (task && !stepCompleted) {
    const nodeId = task.kind === 'place-goat'
      ? task.targetNode
      : stepState.selectedNode === null ? task.sourceNode : task.targetNode;
    const node = boardSvg.querySelector(`[data-node-id="${nodeId}"]`);
    if (node) {
      const rect = node.getBoundingClientRect();
      // On phones the lesson panel sits below the board; keep the arrow above it.
      const panelTop = desktopQuery.matches ? window.innerHeight
        : Math.min(nextBtn.getBoundingClientRect().top, companion ? companion.getBoundingClientRect().top : Infinity);
      const lowestVisible = panelTop;
      if (rect.top > 8 && rect.bottom < lowestVisible - 8) target = rect;
    }
  }

  if (!target) {
    pointer.hidden = true;
    return;
  }

  pointer.hidden = false;
  const half = (pointer.offsetWidth || 48) / 2;
  const x = Math.min(Math.max(target.left + target.width / 2, half + 6), window.innerWidth - half - 6);
  const y = Math.max(target.top - 6, 72);
  pointer.style.left = `${x}px`;
  pointer.style.top = `${y}px`;
}

let pointerFrame = null;
function schedulePointerUpdate() {
  if (pointerFrame !== null) return;
  pointerFrame = window.requestAnimationFrame(() => {
    pointerFrame = null;
    updatePointer();
  });
}
window.addEventListener('scroll', schedulePointerUpdate, { passive: true });
window.addEventListener('resize', schedulePointerUpdate);

const GUIDE_SPRITES = {
  goat: {
    front: './assets/guide/goat-front.png',
    left: './assets/guide/goat-left.png',
    right: './assets/guide/goat-right.png',
    side: './assets/guide/goat-side.png'
  },
  tiger: {
    front: './assets/guide/tiger-front.png',
    left: './assets/guide/tiger-left.png',
    right: './assets/guide/tiger-right.png',
    side: './assets/guide/tiger-side.png'
  }
};

function createCustomState({
  tigers = [0, 4, 20, 24],
  goats = [],
  turn = 'goat',
  phase = 'placement',
  goatsPlaced = goats.length,
  goatsCaptured = 0,
  selectedNode = null
}) {
  const board = Array(25).fill(null);
  tigers.forEach(idx => { board[idx] = 'tiger'; });
  goats.forEach(idx => { board[idx] = 'goat'; });
  return {
    turn,
    phase,
    goatsPlaced,
    goatsAvailable: Math.max(0, 20 - goatsPlaced),
    goatsCaptured,
    selectedNode,
    winner: null,
    board
  };
}

const LESSONS = [
  {
    phaseTag: 'Overview',
    category: 'The Board & Pieces',
    speaker: 'goat',
    title: 'Welcome to BaghChal!',
    body: 'Namaste! BaghChal is Nepal’s classic strategy battle between 4 Tigers and 20 Goats. Pieces sit on the 25 line intersections—never inside the squares.',
    bullets: [
      '4 Tigers start on the four outer corners (points 0, 4, 20, and 24).',
      '20 Goats start off the board and enter one at a time.',
      'Diagonal lines exist along the two main diagonals and the central diamond.'
    ],
    interactive: null,
    prompt: 'Observe the four corner Tigers ready at the start of every match.',
    buildState: () => initializeGame()
  },
  {
    phaseTag: 'Phase 1 · Placement',
    category: 'Goat Placement',
    speaker: 'goat',
    title: 'How Goats Enter the Board',
    body: 'In Phase 1, Goats cannot slide on the board yet. Instead, you place one Goat from your reserve onto any empty point each turn.',
    bullets: [
      'Click the highlighted center point (point 12) to place a protective Goat.',
      'Placing on edge or center intersections blocks Tiger jumps early.',
      'Tigers take a move after each single Goat placement.'
    ],
    interactive: {
      kind: 'place-goat',
      targetNode: 12,
      successText: 'Great placement! Controlling the center limits diagonal jumps.'
    },
    prompt: 'Try it: click the glowing center point (row 3, column 3) to place a Goat.',
    buildState: () => initializeGame()
  },
  {
    phaseTag: 'Tiger Movement',
    category: 'Line Sliding',
    speaker: 'tiger',
    title: 'How Tigers Move Step-by-Step',
    body: 'On a Tiger’s turn, select any of your four Tigers and slide it one step along a drawn line to an adjacent empty point.',
    bullets: [
      'Notice how corner Tigers can only travel along the lines touching that corner.',
      'Click the top-left Tiger, then move it to the highlighted point next to it.',
      'Neither Tigers nor Goats can ever move where no line is drawn.'
    ],
    interactive: {
      kind: 'move-tiger',
      sourceNode: 0,
      targetNode: 1,
      successText: 'Nice move! The Tiger slid cleanly along the top edge line.'
    },
    prompt: 'Try it: select the top-left Tiger, then click point 1 to slide right.',
    buildState: () => createCustomState({
      tigers: [0, 4, 20, 24],
      goats: [12],
      turn: 'tiger',
      phase: 'placement',
      goatsPlaced: 1
    })
  },
  {
    phaseTag: 'Tiger Capture',
    category: 'Jumping & Capturing',
    speaker: 'tiger',
    title: 'How Tigers Capture Goats',
    body: 'If a Goat stands next to a Tiger along a connected line and the point directly behind that Goat on the same straight line is empty, the Tiger leaps over to capture it!',
    bullets: [
      'Tigers capture only one Goat per turn (no multi-jumps).',
      'Captured Goats are permanently removed from the board.',
      'Select the top-left Tiger and jump over the Goat onto the red-highlighted point.'
    ],
    interactive: {
      kind: 'capture-tiger',
      sourceNode: 0,
      targetNode: 12,
      successText: 'Captured! The Tiger leaped diagonally over point 6 to land on point 12.'
    },
    prompt: 'Try it: click the top-left Tiger, then click the red capture destination at the center.',
    buildState: () => createCustomState({
      tigers: [0, 4, 20, 24],
      goats: [6, 18],
      turn: 'tiger',
      phase: 'placement',
      goatsPlaced: 2
    })
  },
  {
    phaseTag: 'Goat Defense',
    category: 'Preventing Jumps',
    speaker: 'goat',
    title: 'How Goats Block Captures',
    body: 'Tigers cannot jump over two pieces in a row or land on an occupied point. Backing up a Goat with another Goat makes it completely safe from capture!',
    bullets: [
      'The Tiger at point 0 threatens the Goat at point 1 because point 2 is empty.',
      'Place a Goat on the highlighted point 2 to guard your herd.',
      'Always check straight lines behind your Goats before placing.'
    ],
    interactive: {
      kind: 'place-goat',
      targetNode: 2,
      successText: 'Well defended! With point 2 occupied, the Tiger cannot leap over point 1.'
    },
    prompt: 'Try it: place a Goat at point 2 (top middle) to protect the Goat at point 1.',
    buildState: () => createCustomState({
      tigers: [0, 4, 20, 24],
      goats: [1, 12],
      turn: 'goat',
      phase: 'placement',
      goatsPlaced: 2
    })
  },
  {
    phaseTag: 'Phase 2 · Movement',
    category: 'Moving the Herd',
    speaker: 'goat',
    title: 'Advancing Goats in Phase 2',
    body: 'After all 20 Goats have been placed on the board, Phase 2 begins! Now Goats can slide one step along any connected line to an empty point—though Goats can never jump or capture.',
    bullets: [
      'Select the highlighted Goat at point 11 and slide it inward to point 12.',
      'Tighten your formation slowly so you never leave an unguarded gap behind a Goat.',
      'Keep outer edges anchored while closing in on Tigers.'
    ],
    interactive: {
      kind: 'move-goat',
      sourceNode: 11,
      targetNode: 12,
      successText: 'Smooth move! Once all 20 Goats are placed, your herd marches together.'
    },
    prompt: 'Try it: select the Goat at point 11, then move it to the center (point 12).',
    buildState: () => createCustomState({
      tigers: [0, 4, 20, 24],
      goats: [1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23],
      turn: 'goat',
      phase: 'movement',
      goatsPlaced: 20
    })
  },
  {
    phaseTag: 'Victory Conditions',
    category: 'How Tigers Win',
    speaker: 'tiger',
    title: 'Winning as the Tigers',
    body: 'Tigers win immediately upon capturing their 5th Goat. Forking two Goats at once forces your opponent to leave one undefended!',
    bullets: [
      '4 Goats have already been captured in this position.',
      'Jump the Tiger from point 12 over point 7 onto point 2 for the 5th capture.',
      'Tip: Keep Tigers mobile in the center where 8 lines meet.'
    ],
    interactive: {
      kind: 'capture-tiger',
      sourceNode: 12,
      targetNode: 2,
      successText: '5th Goat captured—Tigers Win! Creating double threats is the key to victory.'
    },
    prompt: 'Try it: select the center Tiger and jump upward over point 7 to score the 5th capture.',
    buildState: () => createCustomState({
      tigers: [0, 12, 20, 24],
      goats: [5, 6, 7, 10, 11, 15, 16, 17, 18, 21, 22],
      turn: 'tiger',
      phase: 'placement',
      goatsPlaced: 15,
      goatsCaptured: 4
    })
  },
  {
    phaseTag: 'Victory Conditions',
    category: 'How Goats Win',
    speaker: 'goat',
    title: 'Winning as the Goats',
    body: 'Goats win when all four Tigers have zero legal moves and zero legal jumps remaining. Trapped Tigers turn dimmed on the board!',
    bullets: [
      'Three Tigers are already cornered and unable to move or jump.',
      'Move the highlighted Goat from point 17 to point 18 to seal the final Tiger!',
      'Ready to test your skills? Click "Start Playing" below.'
    ],
    interactive: {
      kind: 'move-goat',
      sourceNode: 17,
      targetNode: 18,
      successText: 'All four Tigers are completely trapped—Goats Win! You are ready to play!'
    },
    prompt: 'Try it: move the Goat at point 17 to point 18 to trap the last Tiger.',
    buildState: () => createCustomState({
      tigers: [0, 4, 20, 24],
      goats: [1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 19, 21, 22, 23],
      turn: 'goat',
      phase: 'movement',
      goatsPlaced: 20
    })
  }
];

// The homepage coach cards deep-link here with #coach=goat or #coach=tiger.
// The hash is also checked in the query string for older links, and it survives
// servers that rewrite /guide.html to /guide.
const coachFilter = new URLSearchParams(location.search).get('coach')
  || new URLSearchParams(location.hash.slice(1)).get('coach');
const filteredLessons = coachFilter === 'goat' || coachFilter === 'tiger'
  ? LESSONS.filter(lesson => lesson.speaker === coachFilter)
  : LESSONS;
const lessons = filteredLessons.length ? filteredLessons : LESSONS;

const coachFilterLink = document.getElementById('guide-coach-filter');
if (coachFilterLink && filteredLessons !== LESSONS) {
  coachFilterLink.textContent = `${coachFilter === 'goat' ? 'Coach Bakra' : 'Coach Bagh'} lessons · Show all`;
  coachFilterLink.hidden = false;
}

let currentStepIndex = 0;
let stepState = lessons[0].buildState();
let stepCompleted = false;

// Lesson list: styled by .lesson-item plus is-current / is-done (css/site.css).
const DOT_BASE = 'lesson-item';
const progressFill = document.getElementById('guide-progress-fill');
const progressText = document.getElementById('guide-progress-text');

function buildProgressDots() {
  progressDots.replaceChildren();
  lessons.forEach((lesson, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-label', `Step ${idx + 1}: ${lesson.title}`);
    btn.className = DOT_BASE;
    const coach = lesson.speaker === 'tiger' ? 'Coach Bagh' : 'Coach Bakra';
    btn.innerHTML = `<span class="lesson-num">${idx + 1}</span><span class="lesson-text"><span class="lesson-name"></span><span class="lesson-meta"></span></span><span class="lesson-coach is-${lesson.speaker === 'tiger' ? 'tiger' : 'goat'}" aria-hidden="true"></span>`;
    btn.querySelector('.lesson-name').textContent = lesson.title;
    btn.querySelector('.lesson-meta').textContent = `${coach} · ${lesson.category}`;
    btn.addEventListener('click', () => goToStep(idx));
    progressDots.append(btn);
  });
}

const desktopQuery = window.matchMedia('(min-width: 1024px)');

function updateCharacterDisplay(lesson) {
  const speaker = lesson.speaker === 'tiger' ? 'tiger' : 'goat';
  const isTiger = speaker === 'tiger';
  // Each coach faces the speech bubble: the goat stands left of it, the tiger right.
  const pose = isTiger ? 'left' : 'right';
  primaryImg.src = GUIDE_SPRITES[speaker][pose];
  primaryImg.alt = `${isTiger ? 'Coach Bagh' : 'Coach Bakra'} explaining ${lesson.title}`;
  primaryName.textContent = isTiger ? 'Coach Bagh' : 'Coach Bakra';
  speakerLabel.textContent = `${isTiger ? 'Coach Bagh' : 'Coach Bakra'} says`;
  companion.classList.toggle('is-tiger', isTiger);
  speechBubble?.classList.toggle('is-right', isTiger);
}

function getGuidedLegalMoves() {
  const lesson = lessons[currentStepIndex];
  if (stepCompleted || !lesson.interactive) return [];

  const task = lesson.interactive;
  if (task.kind === 'place-goat') {
    return [{ from: null, to: task.targetNode, capture: null, kind: 'goat' }];
  }

  if (stepState.selectedNode === null) {
    return [{ from: null, to: task.sourceNode, capture: null, kind: stepState.turn }];
  }

  if (stepState.turn === 'tiger') {
    return getLegalTigerMoves(stepState, stepState.selectedNode).map(m => ({ ...m, kind: 'tiger' }));
  }

  return getGoatMoves(stepState, stepState.selectedNode).map(to => ({
    from: stepState.selectedNode,
    to,
    capture: null,
    kind: 'goat'
  }));
}

function renderStep() {
  const lesson = lessons[currentStepIndex];
  stepPill.textContent = `Step ${currentStepIndex + 1} of ${lessons.length}`;
  phaseTag.textContent = lesson.phaseTag;
  ruleCategory.textContent = lesson.category;
  lessonTitle.textContent = lesson.title;
  lessonBody.textContent = lesson.body;

  lessonBullets.replaceChildren();
  lesson.bullets.forEach(text => {
    const li = document.createElement('li');
    li.textContent = text;
    lessonBullets.append(li);
  });

  if (!lesson.interactive) {
    taskBadge.textContent = 'Observe & Learn';
    taskBadge.className = 'guide-badge is-observe';
    resetStepBtn.hidden = true;
  } else if (stepCompleted) {
    taskBadge.textContent = 'Completed ✓';
    taskBadge.className = 'guide-badge is-done';
    resetStepBtn.hidden = false;
  } else {
    taskBadge.textContent = 'Interactive Practice';
    taskBadge.className = 'guide-badge is-practice';
    resetStepBtn.hidden = true;
  }

  updateCharacterDisplay(lesson);

  if (progressFill) progressFill.style.width = `${((currentStepIndex + 1) / lessons.length) * 100}%`;
  if (progressText) progressText.textContent = `${currentStepIndex + 1} / ${lessons.length}`;

  const dots = [...progressDots.children];
  dots.forEach((dot, idx) => {
    dot.setAttribute('aria-selected', String(idx === currentStepIndex));
    if (idx === currentStepIndex) {
      dot.className = `${DOT_BASE} is-current`;
      // Phones show the lessons as a sideways row: keep the current one in view.
      if (progressDots.scrollWidth > progressDots.clientWidth) {
        progressDots.scrollLeft = dot.offsetLeft - (progressDots.clientWidth - dot.offsetWidth) / 2;
      }
    } else if (idx < currentStepIndex) {
      dot.className = `${DOT_BASE} is-done`;
    } else {
      dot.className = DOT_BASE;
    }
  });

  prevBtn.disabled = currentStepIndex === 0;
  if (currentStepIndex === lessons.length - 1) {
    nextBtn.textContent = 'Start Playing →';
  } else {
    nextBtn.textContent = 'Next Step →';
  }

  const legalMoves = getGuidedLegalMoves();
  const trapped = getTrappedTigers(stepState);
  const disabled = !lesson.interactive || stepCompleted;
  renderBoard(boardSvg, stepState.board, stepState.selectedNode, legalMoves, trapped, Boolean(stepState.winner), disabled);
  updatePointer();
}

function goToStep(index, { speakAloud = true } = {}) {
  currentStepIndex = Math.max(0, Math.min(lessons.length - 1, index));
  const lesson = lessons[currentStepIndex];
  stepState = lesson.buildState();
  stepCompleted = false;
  actionPrompt.textContent = lesson.prompt;
  renderStep();
  if (speakAloud) {
    pulseTalking(1400);
    speak(`${lesson.title}. ${lesson.body}`, lesson.speaker);
  }
}

function playStepSound(kind, piece) {
  playSound(kind, piece);
  pulseTalking(900);
  if (currentStepIndex === lessons.length - 1) playSound('victory');
}

function handleBoardNode(node) {
  const lesson = lessons[currentStepIndex];
  const task = lesson.interactive;
  if (!task || stepCompleted) return;

  if (task.kind === 'place-goat') {
    if (node !== task.targetNode) {
      actionPrompt.textContent = `Click the highlighted point ${task.targetNode} to practice this placement.`;
      return;
    }
    if (placeGoat(stepState, node)) {
      stepCompleted = true;
      actionPrompt.textContent = task.successText;
      playStepSound('placement', 'goat');
      speak(task.successText, 'goat');
      renderStep();
    }
    return;
  }

  if (task.kind === 'move-tiger' || task.kind === 'capture-tiger') {
    if (stepState.selectedNode === null) {
      if (node !== task.sourceNode) {
        actionPrompt.textContent = `First select the Tiger at point ${task.sourceNode}.`;
        return;
      }
      selectTiger(stepState, node);
      actionPrompt.textContent = `Tiger selected! Now click the highlighted destination point ${task.targetNode}.`;
      renderStep();
      return;
    }

    if (node === task.sourceNode) return;
    if (node !== task.targetNode) {
      actionPrompt.textContent = `Click the highlighted destination point ${task.targetNode} to complete the move.`;
      return;
    }

    const res = moveTiger(stepState, task.sourceNode, task.targetNode);
    if (res) {
      stepCompleted = true;
      actionPrompt.textContent = task.successText;
      playStepSound(res.captured ? 'capture' : 'move', 'tiger');
      speak(task.successText, 'tiger');
      renderStep();
    }
    return;
  }

  if (task.kind === 'move-goat') {
    if (stepState.selectedNode === null) {
      if (node !== task.sourceNode) {
        actionPrompt.textContent = `First select the Goat at point ${task.sourceNode}.`;
        return;
      }
      selectGoat(stepState, node);
      actionPrompt.textContent = `Goat selected! Now click the highlighted destination point ${task.targetNode}.`;
      renderStep();
      return;
    }

    if (node === task.sourceNode) return;
    if (node !== task.targetNode) {
      actionPrompt.textContent = `Click the highlighted destination point ${task.targetNode} to complete the move.`;
      return;
    }

    if (moveGoat(stepState, task.sourceNode, task.targetNode)) {
      stepCompleted = true;
      actionPrompt.textContent = task.successText;
      playStepSound('move', 'goat');
      speak(task.successText, 'goat');
      renderStep();
    }
  }
}

prevBtn.addEventListener('click', () => {
  if (currentStepIndex > 0) goToStep(currentStepIndex - 1);
});

nextBtn.addEventListener('click', () => {
  if (currentStepIndex < lessons.length - 1) {
    goToStep(currentStepIndex + 1);
  } else {
    window.location.href = './play';
  }
});

resetStepBtn.addEventListener('click', () => goToStep(currentStepIndex));

function updateGuideSoundButton() {
  soundButton.textContent = `Sound: ${soundEnabled ? 'On' : 'Off'}`;
  soundButton.setAttribute('aria-pressed', String(soundEnabled));
  soundButton.setAttribute('aria-label', `${soundEnabled ? 'Mute' : 'Enable'} guide sound and voice`);
}

soundButton.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  setSoundEnabled(soundEnabled);
  updateGuideSoundButton();
  if (soundEnabled) {
    playSound('select', 'goat');
    pulseTalking(1400);
    const lesson = lessons[currentStepIndex];
    speak(`${lesson.title}. ${lesson.body}`, lesson.speaker);
  } else {
    if (speechSupported) window.speechSynthesis.cancel();
    setTalking(false);
  }
});

// Video guide: the player loads only when opened, and is removed on close so it stops playing.
const videoModal = document.getElementById('guide-video-modal');
const videoFrame = document.getElementById('guide-video-frame');
const videoHolder = videoFrame.parentElement;

document.querySelectorAll('[data-video-open]').forEach(link => link.addEventListener('click', event => {
  // Without dialog support, or on a modified click, the link opens YouTube instead.
  if (!videoModal.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  if (speechSupported) window.speechSynthesis.cancel();
  setTalking(false);
  videoFrame.src = videoFrame.dataset.src;
  if (!videoFrame.isConnected) videoHolder.append(videoFrame);
  videoModal.showModal();
}));

document.getElementById('guide-video-close').addEventListener('click', () => videoModal.close());
videoModal.addEventListener('click', event => {
  if (event.target === videoModal) videoModal.close();
});
videoModal.addEventListener('close', () => videoFrame.remove());

desktopQuery.addEventListener?.('change', () => renderStep());
updateGuideSoundButton();
mountBoard(boardSvg, handleBoardNode);
buildProgressDots();
goToStep(0, { speakAloud: false });
