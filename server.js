const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// In-memory store (resets on restart)
let counter = 0;
const messages = [];
const moods = { '😊': 0, '🚀': 0, '😴': 0, '🎉': 0 };
const leaderboard = [];
let messageId = 0;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- Counter (kept for demo) ---
app.get('/api/counter', (req, res) => res.json({ value: counter }));
app.post('/api/counter/increment', (req, res) => {
  counter += 1;
  res.json({ value: counter });
});
app.post('/api/counter/reset', (req, res) => {
  counter = 0;
  res.json({ value: counter });
});

// --- Live message board ---
app.get('/api/messages', (req, res) => {
  res.json(messages.slice().reverse());
});
app.post('/api/messages', (req, res) => {
  const author = (req.body.author || 'Anonymous').slice(0, 30);
  const text = (req.body.text || '').slice(0, 200).trim();
  if (!text) return res.status(400).json({ error: 'Message required' });
  const msg = { id: ++messageId, author, text, createdAt: Date.now() };
  messages.push(msg);
  if (messages.length > 50) messages.shift();
  res.status(201).json(msg);
});

// --- Mood tracker ---
app.get('/api/moods', (req, res) => res.json({ ...moods }));
app.post('/api/moods', (req, res) => {
  const emoji = req.body.emoji;
  if (emoji && moods[emoji] !== undefined) {
    moods[emoji] += 1;
  }
  res.json({ ...moods });
});

// --- Click game leaderboard ---
app.get('/api/scores', (req, res) => {
  const top = leaderboard.slice().sort((a, b) => b.score - a.score).slice(0, 10);
  res.json(top);
});
app.post('/api/scores', (req, res) => {
  const name = (req.body.name || 'Anonymous').slice(0, 20);
  const score = Math.max(0, Math.floor(Number(req.body.score)) || 0);
  leaderboard.push({ name, score });
  const top = leaderboard.slice().sort((a, b) => b.score - a.score).slice(0, 10);
  res.status(201).json({ rank: top.findIndex(e => e.name === name && e.score === score) + 1, top });
});

// Landing page is served as index.html from public/
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// If port is in use, try the next one (up to +10)
function start(port) {
  const maxPort = port + 10;
  const server = app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
  });
  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && port < maxPort) {
      console.warn(`Port ${port} in use, trying ${port + 1}...`);
      start(port + 1);
    } else {
      throw err;
    }
  });
}
start(PORT);
