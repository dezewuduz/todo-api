const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');

const app = express();
app.use(cors());
app.use(express.json());

// Database ፍጠር/ክፈት
const db = new Database('todos.db');

// ሠንጠረዥ ፍጠር (ገና ከሌለ)
db.exec(`
  CREATE TABLE IF NOT EXISTS todos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    task TEXT NOT NULL,
    completed INTEGER DEFAULT 0
  )
`);

// ገና ባዶ ከሆነ የመጀመሪያ ዳታ ጨምር
const count = db.prepare('SELECT COUNT(*) as count FROM todos').get();
if (count.count === 0) {
  db.prepare('INSERT INTO todos (task) VALUES (?)').run('ገበያ ሂድ');
  db.prepare('INSERT INTO todos (task) VALUES (?)').run('Angular ተማር');
}

// 1. ሁሉንም todos አምጣ
app.get('/todos', (req, res) => {
  const todos = db.prepare('SELECT * FROM todos').all();
  res.json(todos.map(t => ({ ...t, completed: !!t.completed })));
});

// 2. አዲስ todo ጨምር
app.post('/todos', (req, res) => {
  const result = db.prepare('INSERT INTO todos (task) VALUES (?)').run(req.body.task);
  const newTodo = db.prepare('SELECT * FROM todos WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ ...newTodo, completed: !!newTodo.completed });
});

// 3. todo አዘምን
app.put('/todos/:id', (req, res) => {
  const id = req.params.id;
  const existing = db.prepare('SELECT * FROM todos WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ message: "Todo አልተገኘም" });

  const task = req.body.task ?? existing.task;
  const completed = req.body.completed !== undefined ? (req.body.completed ? 1 : 0) : existing.completed;

  db.prepare('UPDATE todos SET task = ?, completed = ? WHERE id = ?').run(task, completed, id);
  const updated = db.prepare('SELECT * FROM todos WHERE id = ?').get(id);
  res.json({ ...updated, completed: !!updated.completed });
});

// 4. todo ሰርዝ
app.delete('/todos/:id', (req, res) => {
  db.prepare('DELETE FROM todos WHERE id = ?').run(req.params.id);
  res.json({ message: "ተሰርዟል" });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});