process.env.JWT_SECRET = require('crypto').randomBytes(32).toString('hex');
const jwt = require('jsonwebtoken');
const { app } = require('../server');

const patient = jwt.sign({ id: '507f1f77bcf86cd799439011', role: 'patient' }, process.env.JWT_SECRET);
const doctor = jwt.sign({ id: '507f1f77bcf86cd799439012', role: 'doctor' }, process.env.JWT_SECRET);

async function main() {
  const server = app.listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const cases = [
    ['missing JWT', '/api/v1/appointments/my', undefined, 401],
    ['invalid JWT', '/api/v1/appointments/my', 'Bearer invalid', 401],
    ['doctor on patient route', '/api/v1/appointments/my', `Bearer ${doctor}`, 403],
    ['patient on doctor route', '/api/v1/doctors/507f1f77bcf86cd799439011', `Bearer ${patient}`, 403, 'PATCH'],
    ['unknown route', '/missing', undefined, 404]
  ];
  try {
    for (const [name, path, authorization, expected, method = 'GET'] of cases) {
      const response = await fetch(base + path, { method, headers: authorization ? { Authorization: authorization } : {} });
      const body = await response.json();
      if (response.status !== expected) throw new Error(`${name}: expected ${expected}, received ${response.status}`);
      console.log(`${name}: ${response.status} ${body.message}`);
    }
  } finally { await new Promise(resolve => server.close(resolve)); }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
