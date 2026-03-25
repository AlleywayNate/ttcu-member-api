const db = require("../db");

const VALID_TYPES   = ["checking", "savings", "loan", "business"];
const VALID_STATUSES = ["active", "inactive", "frozen"];

// GET /members
function getAll(req, res) {
  const { status, type } = req.query;
  let sql = "SELECT * FROM members";
  const params = [];
  const conditions = [];

  if (status) { conditions.push("status = ?"); params.push(status); }
  if (type)   { conditions.push("member_type = ?"); params.push(type); }
  if (conditions.length) sql += " WHERE " + conditions.join(" AND ");
  sql += " ORDER BY last_name, first_name";

  const rows = db.prepare(sql).all(...params);
  res.json({ count: rows.length, members: rows });
}

// GET /members/:id
function getOne(req, res) {
  const member = db.prepare("SELECT * FROM members WHERE id = ?").get(req.params.id);
  if (!member) return res.status(404).json({ error: "Member not found" });
  res.json(member);
}

// POST /members
function create(req, res) {
  const { first_name, last_name, email, phone, member_type, status } = req.body;
  try {
    const result = db.prepare(`
      INSERT INTO members (first_name, last_name, email, phone, member_type, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(first_name, last_name, email, phone || null,
           member_type || "checking", status || "active");

    const created = db.prepare("SELECT * FROM members WHERE id = ?").get(result.lastInsertRowid);
    res.status(201).json(created);
  } catch (err) {
    if (err.message.includes("UNIQUE")) {
      return res.status(409).json({ error: "Email already registered" });
    }
    res.status(500).json({ error: err.message });
  }
}

// PATCH /members/:id
function update(req, res) {
  const member = db.prepare("SELECT * FROM members WHERE id = ?").get(req.params.id);
  if (!member) return res.status(404).json({ error: "Member not found" });

  const allowed = ["first_name", "last_name", "email", "phone", "member_type", "status"];
  const fields  = Object.keys(req.body).filter(k => allowed.includes(k));
  if (!fields.length) return res.status(400).json({ error: "No valid fields provided" });

  const setClauses = fields.map(f => `${f} = ?`).join(", ");
  const values     = fields.map(f => req.body[f]);

  try {
    db.prepare(`UPDATE members SET ${setClauses} WHERE id = ?`).run(...values, req.params.id);
    const updated = db.prepare("SELECT * FROM members WHERE id = ?").get(req.params.id);
    res.json(updated);
  } catch (err) {
    if (err.message.includes("UNIQUE")) {
      return res.status(409).json({ error: "Email already registered" });
    }
    res.status(500).json({ error: err.message });
  }
}

// DELETE /members/:id
function remove(req, res) {
  const member = db.prepare("SELECT * FROM members WHERE id = ?").get(req.params.id);
  if (!member) return res.status(404).json({ error: "Member not found" });
  db.prepare("DELETE FROM members WHERE id = ?").run(req.params.id);
  res.status(204).send();
}

module.exports = { getAll, getOne, create, update, remove };
