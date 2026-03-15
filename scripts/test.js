/**
 * Integration test script — starts the server and tests all 4 endpoints
 */
const http = require('http');

const BASE = 'http://localhost:3001';
let passed = 0;
let failed = 0;

function request(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE + path);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method,
      headers: { 'Content-Type': 'application/json' }
    };
    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

function assert(label, condition, detail = '') {
  if (condition) {
    console.log(`  ✅ ${label}`);
    passed++;
  } else {
    console.log(`  ❌ ${label}${detail ? ' — ' + detail : ''}`);
    failed++;
  }
}

async function runTests() {
  console.log('\n=== TTCU Member API — Integration Tests ===\n');

  // Test 1: GET / health check
  console.log('1. GET / — health check');
  const health = await request('GET', '/');
  assert('Returns 200', health.status === 200);
  assert('Returns message', health.body.message === 'TTCU Member API — v1.0.0');

  // Test 2: POST /members — create valid member
  console.log('\n2. POST /members — create valid member');
  const created = await request('POST', '/members', {
    name: 'Test User',
    email: 'test.user@ttcu.test',
    account_type: 'Checking',
    balance: 500.00
  });
  assert('Returns 201', created.status === 201);
  assert('Returns id', typeof created.body.id === 'number');
  const newId = created.body.id;

  // Test 3: GET /members — list all
  console.log('\n3. GET /members — list all members');
  const list = await request('GET', '/members');
  assert('Returns 200', list.status === 200);
  assert('Returns array', Array.isArray(list.body));
  assert('Contains new member', list.body.some(m => m.email === 'test.user@ttcu.test'));

  // Test 4: GET /members/:id — get one
  console.log('\n4. GET /members/:id — get by ID');
  const one = await request('GET', `/members/${newId}`);
  assert('Returns 200', one.status === 200);
  assert('Correct name', one.body.name === 'Test User');

  // Test 5: GET /members/:id — not found
  console.log('\n5. GET /members/9999 — not found');
  const notFound = await request('GET', '/members/9999');
  assert('Returns 404', notFound.status === 404);

  // Test 6: PUT /members/:id/balance — update balance
  console.log('\n6. PUT /members/:id/balance — update balance');
  const updated = await request('PUT', `/members/${newId}/balance`, { balance: 1000.00 });
  assert('Returns 200', updated.status === 200);
  assert('Balance updated', updated.body.balance === 1000.00);

  // Test 7: POST /members — validation — missing name
  console.log('\n7. POST /members — reject missing name');
  const noName = await request('POST', '/members', { email: 'no.name@test.com', balance: 100 });
  assert('Returns 400', noName.status === 400);

  // Test 8: POST /members — validation — negative balance
  console.log('\n8. POST /members — reject negative balance');
  const negBal = await request('POST', '/members', { name: 'Bad', email: 'neg@test.com', balance: -50 });
  assert('Returns 400', negBal.status === 400);

  // Test 9: POST /members — duplicate email
  console.log('\n9. POST /members — reject duplicate email');
  const dup = await request('POST', '/members', { name: 'Dup', email: 'test.user@ttcu.test', balance: 0 });
  assert('Returns 409', dup.status === 409);

  console.log(`\n=== Results: ${passed} passed, ${failed} failed ===\n`);
  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch(err => { console.error(err); process.exit(1); });
