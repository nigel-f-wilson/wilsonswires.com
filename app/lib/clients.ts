// Reading clients for the admin search and the Claude API. Server-side only.
import { getDb } from '@/app/lib/db';

export interface ClientSummary {
  id: string;
  clientType: 'personal' | 'business';
  name: string;
  businessName: string | null;
  email: string | null;
  phone: string | null;
  billingStreet: string | null;
  billingUnit: string | null;
  billingCity: string | null;
  billingState: string | null;
  billingZip: string | null;
  workAddress: string | null;
  driveFolderUrl: string | null;
  status: string | null;
  notes: string | null;
  doNotContact: boolean;
  source: 'website' | 'google_form' | 'drive_folder';
  emailVerified: boolean;
  createdAt: string;
}

const MAX_TERMS = 8;
const MAX_RESULTS = 300;

// Makes a search term safe inside LIKE, where % and _ are wildcards.
function likePattern(term: string): string {
  return `%${term.replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
}

// Substring search. Each word of the query must appear somewhere in the client's
// name, business, email, phone, addresses or notes, so "1218 burdette" and
// "brooks 70118" both work. An empty query lists every client.
export async function searchClients(query: string): Promise<ClientSummary[]> {
  const sql = getDb();
  const terms = query.trim().split(/\s+/).filter(Boolean).slice(0, MAX_TERMS);

  const conditions = terms.map((term) => {
    const pattern = likePattern(term);
    const digits = term.replace(/\D/g, '');
    // Phones are stored as digits, so "504-323" also finds "5043234935".
    const phoneMatch = digits.length >= 3 ? sql`OR phone LIKE ${likePattern(digits)}` : sql``;
    return sql`(
      name ILIKE ${pattern} OR business_name ILIKE ${pattern} OR email ILIKE ${pattern}
      OR billing_street ILIKE ${pattern} OR billing_unit ILIKE ${pattern} OR billing_city ILIKE ${pattern}
      OR billing_zip ILIKE ${pattern} OR work_address ILIKE ${pattern} OR notes ILIKE ${pattern}
      ${phoneMatch}
    )`;
  });
  const where = conditions.length
    ? conditions.reduce((all, condition) => sql`${all} AND ${condition}`)
    : sql`TRUE`;

  const rows = await sql`
    SELECT id, client_type, name, business_name, email, phone,
           billing_street, billing_unit, billing_city, billing_state, billing_zip,
           work_address, drive_folder_url, status, notes, do_not_contact, source,
           email_verified_at IS NOT NULL AS email_verified, created_at
    FROM clients
    WHERE ${where}
    ORDER BY lower(coalesce(business_name, name)), lower(name)
    LIMIT ${MAX_RESULTS}
  `;
  return rows.map((row) => ({
    id: row.id,
    clientType: row.client_type,
    name: row.name,
    businessName: row.business_name,
    email: row.email,
    phone: row.phone,
    billingStreet: row.billing_street,
    billingUnit: row.billing_unit,
    billingCity: row.billing_city,
    billingState: row.billing_state,
    billingZip: row.billing_zip,
    workAddress: row.work_address,
    driveFolderUrl: row.drive_folder_url,
    status: row.status,
    notes: row.notes,
    doNotContact: row.do_not_contact,
    source: row.source,
    emailVerified: row.email_verified,
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

// "Street, Unit, City, ST 70117" with whatever parts are known.
export function billingAddress(client: ClientSummary): string {
  const cityLine = [client.billingCity, [client.billingState, client.billingZip].filter(Boolean).join(' ')]
    .filter(Boolean).join(', ');
  return [client.billingStreet, client.billingUnit, cityLine].filter(Boolean).join(', ');
}
