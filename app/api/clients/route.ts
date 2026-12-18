// GET /api/clients?q=...  Read-only client search for Claude.
// Same search as the admin page. Requires the CLAUDE_API_TOKEN bearer token.
import { hasClaudeToken } from '@/app/lib/apiAuth';
import { searchClients } from '@/app/lib/clients';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!hasClaudeToken(request)) {
    return Response.json({ error: 'Unauthorized' }, { status: 401, headers: { 'Cache-Control': 'no-store' } });
  }
  const query = (new URL(request.url).searchParams.get('q') ?? '').slice(0, 200);
  try {
    const clients = await searchClients(query);
    return Response.json({ query, count: clients.length, clients }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Client API search failed', error);
    return Response.json({ error: 'Search failed' }, { status: 500, headers: { 'Cache-Control': 'no-store' } });
  }
}
