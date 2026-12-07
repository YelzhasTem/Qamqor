// The shared password of the LOCAL demo accounts. It is written down in one
// place only, docs/DEMO.md; scripts read it from there (or from DEMO_PASSWORD).
const fs = require('node:fs');
const path = require('node:path');

function demoPassword() {
  if (process.env.DEMO_PASSWORD) return process.env.DEMO_PASSWORD;
  const file = path.join(__dirname, '..', '..', 'docs', 'DEMO.md');
  const match = fs.readFileSync(file, 'utf8').match(/password for every demo account:\*\*\s*`([^`]+)`/i);
  if (!match) throw new Error('Demo password not found: set DEMO_PASSWORD or keep it in docs/DEMO.md');
  return match[1];
}

module.exports = { demoPassword };
