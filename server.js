import express from 'express';
import multer from 'multer';
import { pool, initDB } from './db.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '10mb' }));
app.use(express.static('public'));

const storage = multer.memoryStorage();
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

// СЕССИИ (для простоты храним в памяти, при перезагрузке сервера слетят)
let sessions = {};

// --- АВТОРИЗАЦИЯ ---
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  if (username === 'elenaV' && password === '348301') {
    const token = Math.random().toString(36).substring(2) + Date.now().toString(36);
    sessions[token] = username;
    return res.json({ token });
  }
  res.status(401).json({ error: 'Неверный логин или пароль' });
});

app.post('/api/logout', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (token) delete sessions[token];
  res.json({ ok: true });
});

function auth(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token || !sessions[token]) return res.status(401).json({ error: 'Не авторизован' });
  next();
}

// --- ПРОФИЛЬ ---
app.get('/api/profile', async (req, res) => {
  const result = await pool.query('SELECT * FROM teacher_profile LIMIT 1');
  res.json(result.rows[0]);
});

app.put('/api/profile', auth, async (req, res) => {
  const { name, title, about, avatar_url } = req.body;
  await pool.query(
    'UPDATE teacher_profile SET name = $1, title = $2, about = $3, avatar_url = $4 WHERE id = 1',
    [name, title, about, avatar_url]
  );
  res.json({ ok: true });
});

// --- ПОСТЫ ---
app.get('/api/posts/:type', async (req, res) => {
  const { type } = req.params;
  const result = await pool.query('SELECT * FROM posts WHERE type = $1 ORDER BY created_at DESC', [type]);
  res.json(result.rows);
});

app.post('/api/posts', auth, upload.single('image'), async (req, res) => {
  const { type, title, description } = req.body;
  let image_url = null;
  if (req.file) {
    image_url = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
  }
  const result = await pool.query(
    'INSERT INTO posts (type, title, description, image_url) VALUES ($1, $2, $3, $4) RETURNING *',
    [type, title, description, image_url]
  );
  res.json(result.rows[0]);
});

app.delete('/api/posts/:id', auth, async (req, res) => {
  await pool.query('DELETE FROM posts WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
});

initDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});