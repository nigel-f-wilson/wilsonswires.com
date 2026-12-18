// Token check for the read-only API that Claude uses. Server-side only.
import { createHash, timingSafeEqual } from 'node:crypto';

const digest = (text: string) => createHash('sha256').update(text).digest();

// True when the request carries "Authorization: Bearer <CLAUDE_API_TOKEN>".
// Changing or removing CLAUDE_API_TOKEN in Vercel revokes access at once.
export function hasClaudeToken(request: Request): boolean {
  const expected = process.env.CLAUDE_API_TOKEN;
  if (!expected || expected.length < 32) return false;
  const header = request.headers.get('authorization') ?? '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) return false;
  return timingSafeEqual(digest(match[1].trim()), digest(expected));
}
