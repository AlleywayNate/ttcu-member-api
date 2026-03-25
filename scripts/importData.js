/**
 * Seeds the database with sample member records from seed-data.json.
 * Run: npm run import:seed
 */
const db      = require("../db");
const members = require("./seed-data.json");

const insert = db.prepare(`
  INSERT OR IGNORE INTO members (first_name, last_name, email, phone, member_type, status)
  VALUES (@first_name, @last_name, @email, @phone, @member_type, @status)
`);

const insertMany = db.transaction((rows) => {
  let count = 0;
  for (const row of rows) {
    const result = insert.run(row);
    if (result.changes) count++;
  }
  return count;
});

const inserted = insertMany(members);
console.log(`Seeded ${inserted} members (${members.length - inserted} already existed).`);
