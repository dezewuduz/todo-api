const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');

const app = express();
app.use(cors());
app.use(express.json());

const db = new Database('todos.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS todos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task TEXT NOT NULL,
    completed INTEGER DEFAULT 0,
    due_date TEXT
  )
`);

// due_date ፊልድ ገና ከሌለ (ነባር database ላይ) ጨምር
try {
  db.exec(`ALTER TABLE todos ADD COLUMN due_date TEXT`);
} catch (e) {
  // ፊልዱ ቀድሞውኑ ካለ ችላ በል
}

const count = db.prepare('SELECT COUNT(*) as count FROM todos').get();
if (count.count === 0) {
  db.prepare('INSERT INTO todos (task) VALUES (?)').run('ገበያ ሂድ');
  db.prepare('INSERT INTO todos (task) VALUES (?)').run('Angular ተማር');
}

app.get('/todos', (req, res) => {
  const todos = db.prepare('SELECT * FROM todos').all();
  res.json(todos.map(t => ({ ...t, completed: !!t.completed })));
});

app.post('/todos', (req, res) => {
  const result = db.prepare('INSERT INTO todos (task, due_date) VALUES (?, ?)').run(req.body.task, req.body.due_date || null);
  const newTodo = db.prepare('SELECT * FROM todos WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ ...newTodo, completed: !!newTodo.completed });
});

app.put('/todos/:id', (req, res) => {
  const id = req.params.id;
  const existing = db.prepare('SELECT * FROM todos WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ message: "Todo አልተገኘም" });

  const task = req.body.task ?? existing.task;
  const completed = req.body.completed !== undefined ? (req.body.completed ? 1 : 0) : existing.completed;
  const due_date = req.body.due_date !== undefined ? req.body.due_date : existing.due_date;

  db.prepare('UPDATE todos SET task = ?, completed = ?, due_date = ? WHERE id = ?').run(task, completed, due_date, id);
  const updated = db.prepare('SELECT * FROM todos WHERE id = ?').get(id);
  res.json({ ...updated, completed: !!updated.completed });
});

app.delete('/todos/:id', (req, res) => {
  db.prepare('DELETE FROM todos WHERE id = ?').run(req.params.id);
  res.json({ message: "ተሰርዟል" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});