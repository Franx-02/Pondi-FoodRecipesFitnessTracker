/* ===========================================================
   Fishbowl 🐠 — Juego de palabras por equipos
   App de una sola página, sin backend. Estado en memoria +
   guardado en localStorage para poder continuar una partida.
   =========================================================== */

'use strict';

const STORAGE_KEY = 'fishbowl-game-v1';

/* Definición de las 4 rondas del juego */
const ROUNDS = [
  {
    badge: 'Ronda 1',
    emoji: '🗣️',
    title: 'Describe la palabra',
    desc: 'Explica la palabra con otras palabras, pero <strong>sin decirla</strong> ni usar palabras derivadas.',
  },
  {
    badge: 'Ronda 2',
    emoji: '1️⃣',
    title: 'Una sola palabra',
    desc: 'Solo puedes decir <strong>una única palabra</strong> como pista (que no sea la palabra en sí).',
  },
  {
    badge: 'Ronda 3',
    emoji: '🤹',
    title: 'Mímica',
    desc: 'Sin hablar. Actúa con <strong>gestos y mímica</strong> para que tu equipo adivine.',
  },
  {
    badge: 'Ronda 4',
    emoji: '🔊',
    title: 'Un sonido',
    desc: 'Sin palabras ni gestos. Solo puedes hacer <strong>un sonido</strong> para dar la pista.',
  },
];

/* Etiquetas de tipo de palabra según cuántas escriba cada jugador */
function wordKinds(count) {
  if (count === 3) return ['🧩 Una cosa', '🧑 Una persona', '🌍 Un lugar'];
  if (count === 1) return ['✍️ Una palabra'];
  if (count === 2) return ['🧩 Una cosa', '🧑 Una persona'];
  const base = ['🧩 Una cosa', '🧑 Una persona', '🌍 Un lugar'];
  const kinds = [];
  for (let i = 0; i < count; i++) kinds.push(base[i] || `✍️ Palabra ${i + 1}`);
  return kinds;
}

/* ===================== Estado ===================== */
let state = null;

function freshState() {
  return {
    phase: 'players',        // players | words | teams | game | results
    players: [],             // [{ name, done }]
    wordsPerPlayer: 3,
    secondsPerTurn: 60,
    words: [],               // [{ text, kind, owner }]
    teams: [[], []],         // índices de jugadores por equipo
    teamNames: ['Equipo 1', 'Equipo 2'],
    // Progreso de escritura
    writingIndex: 0,
    // Juego
    round: 0,
    bowl: [],                // palabras restantes en la ronda actual (objetos word)
    currentWord: null,
    turnTeam: 0,
    teamTurnPtr: [0, 0],
    roundScores: [],         // [ [t0,t1], ... ] por ronda
    turnGot: 0,
  };
}

/* ===================== Persistencia ===================== */
function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
}
function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}
function clearSaved() {
  try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
}

/* ===================== Utilidades ===================== */
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function showScreen(id) {
  $$('.screen').forEach((s) => s.classList.remove('active'));
  $('#' + id).classList.add('active');
  window.scrollTo(0, 0);
}

let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
}

/* ===================== Pantalla: Jugadores ===================== */
function renderPlayers() {
  const list = $('#player-list');
  list.innerHTML = '';
  state.players.forEach((p, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="p-name">${escapeHtml(p.name)}</span>`;
    const rm = document.createElement('button');
    rm.className = 'remove-btn';
    rm.textContent = '✕';
    rm.setAttribute('aria-label', 'Quitar ' + p.name);
    rm.onclick = () => { state.players.splice(i, 1); save(); renderPlayers(); };
    li.appendChild(rm);
    list.appendChild(li);
  });
  $('#btn-to-words').disabled = state.players.length < 2;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

function addPlayer(name) {
  name = name.trim();
  if (!name) return;
  if (state.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
    toast('Ese nombre ya está');
    return;
  }
  if (state.players.length >= 24) { toast('Máximo 24 jugadores'); return; }
  state.players.push({ name, done: false });
  save();
  renderPlayers();
}

/* ===================== Pantalla: Escribir palabras ===================== */
function startWordsPhase() {
  state.wordsPerPlayer = parseInt($('#sel-words-per-player').value, 10);
  state.secondsPerTurn = parseInt($('#sel-seconds').value, 10);
  state.words = [];
  state.players.forEach((p) => { p.done = false; });
  state.writingIndex = 0;
  state.phase = 'words';
  save();
  showScreen('screen-words');
  renderWordsPass();
}

function renderWordsPass() {
  $('#words-pass').hidden = false;
  $('#words-form').hidden = true;
  const idx = state.writingIndex;
  if (idx >= state.players.length) { buildTeams(); return; }
  $('#words-player-name').textContent = state.players[idx].name;
  $('#words-progress').textContent =
    `Jugador ${idx + 1} de ${state.players.length}`;
}

function renderWordsForm() {
  $('#words-pass').hidden = true;
  $('#words-form').hidden = false;
  const idx = state.writingIndex;
  const p = state.players[idx];
  $('#words-form-title').textContent = `Palabras de ${p.name}`;
  const kinds = wordKinds(state.wordsPerPlayer);
  const form = $('#form-words');
  form.innerHTML = '';
  kinds.forEach((kind, i) => {
    const row = document.createElement('div');
    row.className = 'word-row';
    row.innerHTML = `
      <label for="w-${i}">${kind}</label>
      <input type="text" id="w-${i}" maxlength="40" autocomplete="off" placeholder="Escribe aquí…" />`;
    form.appendChild(row);
  });
  setTimeout(() => { const f = form.querySelector('input'); if (f) f.focus(); }, 60);
}

function submitWords() {
  const kinds = wordKinds(state.wordsPerPlayer);
  const inputs = $$('#form-words input');
  const values = inputs.map((i) => i.value.trim());
  if (values.some((v) => !v)) { toast('Rellena todas las palabras'); return; }
  const idx = state.writingIndex;
  kinds.forEach((kind, i) => {
    state.words.push({ text: values[i], kind: kind, owner: idx });
  });
  state.players[idx].done = true;
  state.writingIndex++;
  save();
  renderWordsPass();
}

/* ===================== Pantalla: Equipos ===================== */
function buildTeams() {
  // Reparto aleatorio equilibrado
  const idxs = shuffle(state.players.map((_, i) => i));
  state.teams = [[], []];
  idxs.forEach((pi, k) => state.teams[k % 2].push(pi));
  state.phase = 'teams';
  save();
  showScreen('screen-teams');
  renderTeams();
}

function renderTeams() {
  [0, 1].forEach((t) => {
    const ul = $('#team-list-' + t);
    ul.innerHTML = '';
    state.teams[t].forEach((pi) => {
      const li = document.createElement('li');
      li.innerHTML = `<span>${escapeHtml(state.players[pi].name)}</span><span class="move-hint">⇄</span>`;
      li.onclick = () => movePlayer(pi, t);
      ul.appendChild(li);
    });
    $(`.team-name-input[data-team="${t}"]`).value = state.teamNames[t];
  });
}

function movePlayer(pi, fromTeam) {
  const to = fromTeam === 0 ? 1 : 0;
  state.teams[fromTeam] = state.teams[fromTeam].filter((x) => x !== pi);
  state.teams[to].push(pi);
  save();
  renderTeams();
}

function shuffleTeams() {
  const idxs = shuffle(state.players.map((_, i) => i));
  state.teams = [[], []];
  idxs.forEach((pi, k) => state.teams[k % 2].push(pi));
  save();
  renderTeams();
}

/* ===================== Juego ===================== */
function startGame() {
  // Validar equipos
  if (state.teams[0].length === 0 || state.teams[1].length === 0) {
    toast('Cada equipo necesita al menos un jugador');
    return;
  }
  [0, 1].forEach((t) => { state.teamNames[t] = $(`.team-name-input[data-team="${t}"]`).value.trim() || `Equipo ${t + 1}`; });
  state.phase = 'game';
  state.round = 0;
  state.turnTeam = 0;
  state.teamTurnPtr = [0, 0];
  state.roundScores = ROUNDS.map(() => [0, 0]);
  save();
  showScreen('screen-game');
  startRound();
}

function gameSubview(id) {
  ['game-round-intro', 'game-pass', 'game-play', 'game-turn-end'].forEach((v) => {
    $('#' + v).hidden = (v !== id);
  });
}

function startRound() {
  const r = ROUNDS[state.round];
  $('#round-badge').textContent = r.badge;
  $('#round-emoji').textContent = r.emoji;
  $('#round-title').textContent = r.title;
  $('#round-desc').innerHTML = r.desc;
  // Rellenar el bol con todas las palabras, barajadas
  state.bowl = shuffle(state.words.slice());
  state.currentWord = null;
  save();
  gameSubview('game-round-intro');
}

function scoreboardHtml() {
  const totals = teamTotals();
  return [0, 1].map((t) => `
    <div class="team-score" data-team="${t}">
      <div class="ts-name">${escapeHtml(state.teamNames[t])}</div>
      <div class="ts-points">${totals[t]}</div>
    </div>`).join('');
}

function teamTotals() {
  const totals = [0, 0];
  state.roundScores.forEach((rs) => { totals[0] += rs[0]; totals[1] += rs[1]; });
  return totals;
}

function showPass() {
  const team = state.turnTeam;
  const teamPlayers = state.teams[team];
  const ptr = state.teamTurnPtr[team] % teamPlayers.length;
  const playerIdx = teamPlayers[ptr];
  $('#pass-scoreboard').innerHTML = scoreboardHtml();
  $('#game-player-name').textContent = state.players[playerIdx].name;
  const tag = $('#game-team-name');
  tag.textContent = state.teamNames[team];
  tag.className = 'team-tag t' + team;
  $('#game-bowl-count').textContent = `Quedan ${state.bowl.length} palabras en el bol · ${ROUNDS[state.round].badge}`;
  gameSubview('game-pass');
}

/* --- Turno activo con temporizador --- */
let timerId = null;
let timeLeft = 0;

function startTurn() {
  state.turnGot = 0;
  timeLeft = state.secondsPerTurn;
  gameSubview('game-play');
  updateTimerUI();
  nextWord();
  clearInterval(timerId);
  timerId = setInterval(tick, 1000);
}

function tick() {
  timeLeft--;
  updateTimerUI();
  if (timeLeft <= 0) endTurn();
}

function updateTimerUI() {
  const el = $('#timer');
  el.textContent = Math.max(0, timeLeft);
  el.classList.toggle('warn', timeLeft <= 15 && timeLeft > 5);
  el.classList.toggle('danger', timeLeft <= 5);
  $('#turn-got').textContent = state.turnGot;
  $('#bowl-remaining').textContent = `${state.bowl.length} palabras en el bol`;
}

function nextWord() {
  if (state.bowl.length === 0) { state.currentWord = null; endRoundOrTurn(true); return; }
  state.currentWord = state.bowl[0];
  $('#word-kind').textContent = state.currentWord.kind;
  $('#current-word').textContent = state.currentWord.text;
  updateTimerUI();
}

function markGot() {
  if (!state.currentWord) return;
  // Sacar la palabra actual del bol
  state.bowl.shift();
  state.roundScores[state.round][state.turnTeam]++;
  state.turnGot++;
  save();
  nextWord();
}

function skipWord() {
  if (!state.currentWord || state.bowl.length <= 1) return;
  // Enviar la palabra actual al final del bol
  const w = state.bowl.shift();
  state.bowl.push(w);
  nextWord();
}

/* Fin de turno por tiempo agotado */
function endTurn() {
  clearInterval(timerId);
  timerId = null;
  // La palabra en pantalla vuelve al bol (no contó)
  $('#turn-summary').textContent =
    `Tu equipo adivinó ${state.turnGot} ${state.turnGot === 1 ? 'palabra' : 'palabras'} este turno.`;
  $('#turnend-scoreboard').innerHTML = scoreboardHtml();
  // Avanzar rotación: siguiente jugador del equipo, y cambiar de equipo
  state.teamTurnPtr[state.turnTeam]++;
  state.turnTeam = state.turnTeam === 0 ? 1 : 0;
  save();
  gameSubview('game-turn-end');
}

/* El bol se vació durante el turno -> se acaba la ronda */
function endRoundOrTurn(bowlEmpty) {
  clearInterval(timerId);
  timerId = null;
  if (bowlEmpty) {
    // Rotar para que el siguiente turno lo empiece el otro equipo
    state.teamTurnPtr[state.turnTeam]++;
    state.turnTeam = state.turnTeam === 0 ? 1 : 0;
    state.round++;
    save();
    if (state.round >= ROUNDS.length) {
      finishGame();
    } else {
      startRound();
    }
  }
}

/* ===================== Resultados ===================== */
function finishGame() {
  state.phase = 'results';
  save();
  showScreen('screen-results');
  const totals = teamTotals();
  $('#final-scoreboard').innerHTML = scoreboardHtml();
  let winner;
  if (totals[0] > totals[1]) winner = `🎉 ¡Gana ${escapeHtml(state.teamNames[0])}!`;
  else if (totals[1] > totals[0]) winner = `🎉 ¡Gana ${escapeHtml(state.teamNames[1])}!`;
  else winner = '🤝 ¡Empate!';
  $('#result-winner').innerHTML = winner;
  $('#result-emoji').textContent = totals[0] === totals[1] ? '🤝' : '🏆';

  // Tabla por rondas
  let html = `<tr><th>Ronda</th><th>${escapeHtml(state.teamNames[0])}</th><th>${escapeHtml(state.teamNames[1])}</th></tr>`;
  ROUNDS.forEach((r, i) => {
    const rs = state.roundScores[i] || [0, 0];
    html += `<tr><td>${r.badge} — ${r.title}</td><td>${rs[0]}</td><td>${rs[1]}</td></tr>`;
  });
  html += `<tr><th>Total</th><th>${totals[0]}</th><th>${totals[1]}</th></tr>`;
  $('#round-table').innerHTML = html;
}

/* Jugar otra vez con los mismos jugadores (vuelven a escribir palabras) */
function playAgain() {
  const players = state.players.map((p) => ({ name: p.name, done: false }));
  const wpp = state.wordsPerPlayer;
  const spt = state.secondsPerTurn;
  const teamNames = state.teamNames.slice();
  state = freshState();
  state.players = players;
  state.wordsPerPlayer = wpp;
  state.secondsPerTurn = spt;
  state.teamNames = teamNames;
  save();
  startWordsPhase();
}

function newGame() {
  clearSaved();
  state = freshState();
  showScreen('screen-players');
  renderPlayers();
}

/* ===================== Reanudar partida guardada ===================== */
function resumeInto(saved) {
  state = saved;
  switch (state.phase) {
    case 'players':
      showScreen('screen-players');
      $('#sel-words-per-player').value = String(state.wordsPerPlayer);
      $('#sel-seconds').value = String(state.secondsPerTurn);
      renderPlayers();
      break;
    case 'words':
      showScreen('screen-words');
      renderWordsPass();
      break;
    case 'teams':
      showScreen('screen-teams');
      renderTeams();
      break;
    case 'game':
      showScreen('screen-game');
      // Reanudamos al inicio de la ronda/turno actual por seguridad
      if (!state.bowl || state.bowl.length === 0) startRound();
      else showPass();
      break;
    case 'results':
      finishGame();
      break;
    default:
      newGame();
  }
}

/* ===================== Enlace de eventos ===================== */
function bindEvents() {
  // Home
  $('#btn-start').onclick = () => {
    if (state && state.phase !== 'players') {
      // ya había estado guardado; empezamos limpio salvo que el usuario continúe
    }
    if (!state) state = freshState();
    showScreen('screen-players');
    renderPlayers();
  };
  $('#btn-resume').onclick = () => {
    const saved = loadSaved();
    if (saved) resumeInto(saved);
  };

  // Botones "atrás"
  $$('[data-back]').forEach((b) => {
    b.onclick = () => showScreen(b.getAttribute('data-back'));
  });

  // Jugadores
  $('#form-add-player').onsubmit = (e) => {
    e.preventDefault();
    const inp = $('#input-player');
    addPlayer(inp.value);
    inp.value = '';
    inp.focus();
  };
  $('#btn-to-words').onclick = startWordsPhase;

  // Palabras
  $('#btn-words-ready').onclick = renderWordsForm;
  $('#btn-words-submit').onclick = submitWords;
  $('#form-words').onsubmit = (e) => { e.preventDefault(); submitWords(); };

  // Equipos
  $('#btn-shuffle').onclick = shuffleTeams;
  $('#btn-to-game').onclick = startGame;
  $$('.team-name-input').forEach((inp) => {
    inp.oninput = () => { state.teamNames[+inp.dataset.team] = inp.value; save(); };
  });

  // Juego
  $('#btn-round-start').onclick = showPass;
  $('#btn-turn-start').onclick = startTurn;
  $('#btn-got').onclick = markGot;
  $('#btn-skip').onclick = skipWord;
  $('#btn-next-turn').onclick = () => {
    if (state.bowl.length === 0) endRoundOrTurn(true);
    else showPass();
  };

  // Resultados
  $('#btn-play-again').onclick = playAgain;
  $('#btn-new-game').onclick = newGame;

  // Teclado: espacio/enter para adivinar durante el turno
  document.addEventListener('keydown', (e) => {
    if ($('#screen-game').classList.contains('active') && !$('#game-play').hidden) {
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); markGot(); }
      if (e.code === 'ArrowRight') { e.preventDefault(); skipWord(); }
    }
  });
}

/* ===================== Init ===================== */
function init() {
  bindEvents();
  const saved = loadSaved();
  if (saved && saved.players && saved.players.length) {
    $('#btn-resume').hidden = false;
  }
  state = freshState();
  showScreen('screen-home');
}

document.addEventListener('DOMContentLoaded', init);
