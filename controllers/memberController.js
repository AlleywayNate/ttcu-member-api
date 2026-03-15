const db = require('../db');
const { body, validationResult } = require('express-validator');

exports.validateMember = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Must be a valid email'),
  body('account_type').optional().isIn(['Checking', 'Savings']).withMessage('account_type must be Checking or Savings'),
  body('balance').optional().isFloat({ min: 0 }).withMessage('Balance cannot be negative'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    next();
  }
];

exports.validateBalanceUpdate = [
  body('balance').isFloat({ min: 0 }).withMessage('Balance cannot be negative'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    next();
  }
];

exports.getAllMembers = (req, res) => {
  const rows = db.prepare('SELECT * FROM members').all();
  res.json(rows);
};

exports.getMemberById = (req, res) => {
  const row = db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Member not found' });
  res.json(row);
};

exports.createMember = (req, res) => {
  const { name, email, account_type = 'Checking', balance = 0.0 } = req.body;
  try {
    const info = db.prepare(
      'INSERT INTO members (name, email, account_type, balance) VALUES (?, ?, ?, ?)'
    ).run(name, email, account_type, balance);
    res.status(201).json({ id: info.lastInsertRowid, name, email, account_type, balance });
  } catch (err) {
    if (err.message.includes('UNIQUE')) return res.status(409).json({ error: 'Email already exists' });
    res.status(500).json({ error: err.message });
  }
};

exports.updateBalance = (req, res) => {
  const { balance } = req.body;
  const existing = db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Member not found' });

  // Atomic transaction — ensures no partial update (compliance requirement)
  const updateTransaction = db.transaction(() => {
    db.prepare('UPDATE members SET balance = ? WHERE id = ?').run(balance, req.params.id);
    return db.prepare('SELECT * FROM members WHERE id = ?').get(req.params.id);
  });

  const updated = updateTransaction();
  res.json(updated);
};
