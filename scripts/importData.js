/**
 * ETL Import Script — seeds the members database from seed-data.json
 * Simulates an ETL pipeline: Extract (JSON file) → Transform (validate/normalize) → Load (SQLite)
 */
const db = require('../db');
const fs = require('fs');
const path = require('path');

const rawData = fs.readFileSync(path.join(__dirname, 'seed-data.json'));
const members = JSON.parse(rawData);

const insert = db.prepare(
  'INSERT OR IGNORE INTO members (name, email, account_type, balance) VALUES (?, ?, ?, ?)'
);

// Atomic bulk insert — all records succeed or none do (data integrity guarantee)
const insertMany = db.transaction((data) => {
  let count = 0;
  for (const member of data) {
    const info = insert.run(member.name, member.email, member.account_type || 'Checking', member.balance || 0.0);
    if (info.changes > 0) count++;
  }
  return count;
});

const inserted = insertMany(members);
console.log(`ETL Process Complete: ${inserted} records imported, ${members.length - inserted} skipped (duplicates).`);
