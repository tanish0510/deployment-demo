// ----- Counter -----
const counterEl = document.getElementById('counter-value');
const btnIncrement = document.getElementById('btn-increment');
const btnReset = document.getElementById('btn-reset');

async function fetchCounter() {
  const res = await fetch('/api/counter');
  const data = await res.json();
  counterEl.textContent = data.value;
}

async function increment() {
  const res = await fetch('/api/counter/increment', { method: 'POST' });
  const data = await res.json();
  counterEl.textContent = data.value;
}

async function resetCounter() {
  const res = await fetch('/api/counter/reset', { method: 'POST' });
  const data = await res.json();
  counterEl.textContent = data.value;
}

btnIncrement.addEventListener('click', increment);
btnReset.addEventListener('click', resetCounter);
fetchCounter();

// ----- Mood tracker -----
const MOODS = ['😊', '🚀', '😴', '🎉'];
const moodButtonsEl = document.getElementById('mood-buttons');
const moodBarsEl = document.getElementById('mood-bars');

function renderMoodButtons() {
  moodButtonsEl.innerHTML = MOODS.map(emoji =>
    `<button type="button" class="mood-btn" data-emoji="${emoji}">${emoji}</button>`
  ).join('');
  moodButtonsEl.querySelectorAll('.mood-btn').forEach(btn => {
    btn.addEventListener('click', () => voteMood(btn.dataset.emoji));
  });
}

function renderMoodBars(data) {
  const max = Math.max(1, ...Object.values(data));
  moodBarsEl.innerHTML = MOODS.map(emoji => {
    const count = data[emoji] || 0;
    const pct = (count / max) * 100;
    return `
      <div class="mood-row">
        <span class="mood-emoji">${emoji}</span>
        <div class="mood-bar-wrap"><div class="mood-bar" style="width:${pct}%"></div></div>
        <span class="mood-count">${count}</span>
      </div>`;
  }).join('');
}

async function fetchMoods() {
  const res = await fetch('/api/moods');
  const data = await res.json();
  renderMoodBars(data);
}

async function voteMood(emoji) {
  await fetch('/api/moods', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ emoji })
  });
  fetchMoods();
}

renderMoodButtons();
fetchMoods();

// ----- Click game -----
const gameStatus = document.getElementById('game-status');
const btnStart = document.getElementById('btn-start');
const btnClick = document.getElementById('btn-click');
const scoreSubmit = document.getElementById('score-submit');
const playerName = document.getElementById('player-name');
const btnSubmitScore = document.getElementById('btn-submit-score');
const leaderboardList = document.getElementById('leaderboard-list');

const GAME_DURATION = 5000;
let clicks = 0;
let gameTimer = null;

function endGame() {
  clearInterval(gameTimer);
  btnClick.disabled = true;
  btnClick.classList.remove('active');
  gameStatus.textContent = `Time's up! You got ${clicks} clicks.`;
  scoreSubmit.classList.remove('hidden');
  playerName.focus();
}

btnStart.addEventListener('click', () => {
  clicks = 0;
  gameStatus.textContent = '3... 2... 1... GO!';
  scoreSubmit.classList.add('hidden');
  btnClick.disabled = false;
  btnClick.classList.add('active');
  btnClick.focus();
  setTimeout(() => {
    gameStatus.textContent = 'Click like crazy!';
  }, 500);
  gameTimer = setTimeout(endGame, GAME_DURATION);
});

btnClick.addEventListener('click', () => {
  clicks++;
  gameStatus.textContent = `${clicks} clicks — keep going!`;
});

btnSubmitScore.addEventListener('click', async () => {
  const name = playerName.value.trim() || 'Anonymous';
  await fetch('/api/scores', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, score: clicks })
  });
  scoreSubmit.classList.add('hidden');
  fetchLeaderboard();
  gameStatus.textContent = 'Score submitted! Play again?';
  btnStart.focus();
});

async function fetchLeaderboard() {
  const res = await fetch('/api/scores');
  const top = await res.json();
  if (top.length === 0) {
    leaderboardList.innerHTML = '<li class="empty">No scores yet. Be the first!</li>';
    return;
  }
  leaderboardList.innerHTML = top.map((entry, i) => {
    const rankClass = i < 3 ? `rank-${i + 1}` : '';
    return `<li class="${rankClass}">${i + 1}. ${entry.name}: ${entry.score}</li>`;
  }).join('');
}

fetchLeaderboard();

// ----- Message board -----
const messageForm = document.getElementById('message-form');
const msgAuthor = document.getElementById('msg-author');
const msgText = document.getElementById('msg-text');
const messageList = document.getElementById('message-list');
const btnRefreshMessages = document.getElementById('btn-refresh-messages');

function formatTime(ts) {
  const d = new Date(ts);
  const now = new Date();
  const diff = (now - d) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function renderMessages(msgs) {
  if (!msgs.length) {
    messageList.innerHTML = '<p class="empty">No messages yet. Say something!</p>';
    return;
  }
  messageList.innerHTML = msgs.map(m =>
    `<div class="message">
      <span class="author">${escapeHtml(m.author)}</span>
      <span class="time">${formatTime(m.createdAt)}</span><br>
      <span class="text">${escapeHtml(m.text)}</span>
    </div>`
  ).join('');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

async function fetchMessages() {
  const res = await fetch('/api/messages');
  const data = await res.json();
  renderMessages(data);
}

messageForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const author = msgAuthor.value.trim() || 'Anonymous';
  const text = msgText.value.trim();
  if (!text) return;
  try {
    await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ author, text })
    });
    msgText.value = '';
    fetchMessages();
  } catch (err) {
    console.error(err);
  }
});

btnRefreshMessages.addEventListener('click', fetchMessages);

fetchMessages();
