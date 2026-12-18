// Prints an ADMIN_PASSWORD_HASH line for the password you type.
// The password itself is never stored anywhere. Run with `pnpm admin:hash-password`.
import { randomBytes, scryptSync } from 'node:crypto';

function ask(question) {
  return new Promise((resolve) => {
    const { stdin, stdout } = process;
    stdout.write(question);
    let value = '';
    const raw = stdin.isTTY;
    if (raw) stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === '\r' || ch === '\n') {
          if (raw) stdin.setRawMode(false);
          stdin.pause();
          stdin.off('data', onData);
          stdout.write('\n');
          resolve(value);
          return;
        }
        if (ch === '\u0003') process.exit(1); // Ctrl-C
        if (ch === '\u007f') value = value.slice(0, -1); // Backspace
        else value += ch;
      }
    };
    stdin.on('data', onData);
  });
}

const password = await ask('New admin password (typing is hidden): ');
if (password.length < 12) {
  console.error('Use at least 12 characters.');
  process.exit(1);
}
const again = await ask('Type it again: ');
if (again !== password) {
  console.error('The two entries did not match.');
  process.exit(1);
}
const salt = randomBytes(16);
const hash = scryptSync(password, salt, 64);
console.log('\nAdd this to Vercel (and .env.local for local testing):\n');
console.log(`ADMIN_PASSWORD_HASH=scrypt$${salt.toString('base64url')}$${hash.toString('base64url')}`);
