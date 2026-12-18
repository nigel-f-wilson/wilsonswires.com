// Imports clients from a CSV download of the "All Clients (merged)" tab in
// WW Books - 2026 (File > Download > Comma-separated values).
//
//   pnpm db:import-clients path/to/file.csv           check only: prints what would change
//   pnpm db:import-clients path/to/file.csv --apply   writes to the database
//
// Each row is matched to the database by its form row or Drive folder, so running
// the import again updates those clients instead of adding copies. Rows that
// clients created through the website are never touched.
//
// The CSV holds client contact details: keep it out of the repo.
import { readFile } from 'node:fs/promises';
import postgres from 'postgres';

const OWN_EMAILS = new Set(['nigel@wilsonswires.com']);
const PLACEHOLDER_EMAILS = new Set(['unknown@gmail.com']);
const SAME_AS_ABOVE = /^((the )?same\b.*|n\/?a|none|\?+|-)?\.?$/i;
const STATE_CODES = new Set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' '));
const STATES = {
  louisiana: 'LA', la: 'LA', alabama: 'AL', al: 'AL', mississippi: 'MS', ms: 'MS', texas: 'TX', tx: 'TX',
  tennessee: 'TN', tn: 'TN', florida: 'FL', fl: 'FL', massachusetts: 'MA', ma: 'MA', georgia: 'GA', ga: 'GA',
};

// ---------- CSV ----------

// Parses CSV text into rows, handling quoted fields with commas, quotes and line breaks.
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += ch;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

// ---------- cleaning ----------

const tidy = (value) => (value ?? '').replace(/\s+/g, ' ').trim();

export function cleanEmails(value) {
  const found = [...new Set(((value ?? '').match(/[^\s,;<>()]+@[^\s,;<>()]+\.[a-z]{2,}/gi) ?? [])
    .map((e) => e.toLowerCase().replace(/\.$/, '')))];
  const warnings = [];
  const emails = found.filter((e) => {
    if (OWN_EMAILS.has(e)) { warnings.push(`email ${e} is Wilson's Wires' own address, left out`); return false; }
    if (PLACEHOLDER_EMAILS.has(e)) { warnings.push(`email ${e} looks like a placeholder, left out`); return false; }
    return true;
  });
  return { emails, warnings };
}

// Every 10-digit US phone number in the text, as digits.
export function cleanPhones(value) {
  const phones = [];
  const text = (value ?? '').replace(/[‭‬]/g, '');
  for (const match of text.matchAll(/(?:\+?1[\s.\-]*)?\(?(\d{3})\)?[\s.\-–]*(\d{3})[\s.\-–]*(\d{4})(?!\d)/g)) {
    const digits = match[1] + match[2] + match[3];
    if (/^[2-9]\d{2}[2-9]\d{6}$/.test(digits) && !phones.includes(digits)) phones.push(digits);
  }
  return phones;
}

// Splits "123 Main St, New Orleans, LA 70117" into parts. When the city or state
// can't be found, the whole address goes in street so nothing is lost.
const LA_CITIES = 'New Orleans|NOLA|Metairie|Kenner|Gretna|Harahan|Arabi|Chalmette|Slidell|Westwego|River Ridge|Laplace|LaPlace|Luling|Baton Rouge|Gonzales|Prairieville|Mandeville|Covington|Marrero|Harvey|Belle Chasse|Jefferson|Lafayette';
const CITY_AT_END = new RegExp(`(?:^|[\\s,])(${LA_CITIES})$`, 'i');

export function parseAddress(value) {
  let text = tidy((value ?? '').replace(/\n/g, ', ')).replace(/\s+,/g, ',').replace(/,+/g, ',').replace(/\b(NOLA|LA)\.(?=\s|,|$)/gi, '$1');
  if (!text) return null;
  // Invoice headers lost the line break between street and city: "Main StreetNew Orleans".
  text = text.replace(new RegExp(`([a-z0-9.])(${LA_CITIES}|Suite\\b)`, 'g'), '$1, $2');
  // "Suite 317New Port Richey" -> "Suite 317, New Port Richey"
  text = text.replace(/\b((?:Suite|Ste\.?|Unit|Apt\.?)\s*#?\d+)(?=[A-Z])/g, '$1, ');
  // "Pa19444" -> "PA 19444"
  text = text.replace(/\b([A-Za-z]{2})(\d{5})\b/, (m, st, zip) => `${st.toUpperCase()} ${zip}`);
  const zipMatch = text.match(/\b(\d{5})(?:-(\d{4}))?\s*\.?$/);
  const zip = zipMatch ? zipMatch[0].trim().replace(/\.$/, '') : null;
  const withoutZip = zipMatch ? text.slice(0, zipMatch.index).replace(/[,\s]+$/, '') : text;
  const stateMatch = withoutZip.match(/[,\s]+([A-Za-z]{2}|Louisiana|Alabama|Mississippi|Texas|Tennessee|Florida|Massachusetts|Georgia)\.?$/i);
  let state = stateMatch ? STATES[stateMatch[1].toLowerCase()] ?? (STATE_CODES.has(stateMatch[1].toUpperCase()) ? stateMatch[1].toUpperCase() : null) : null;
  // No state written but the city is in Louisiana: "2719 Edge St New Orleans 70122".
  if (!state && CITY_AT_END.test(withoutZip)) {
    const city = withoutZip.match(CITY_AT_END);
    const street = tidy(withoutZip.slice(0, city.index)).replace(/,$/, '');
    return { street, city: /^nola$/i.test(city[1]) ? 'New Orleans' : city[1], state: 'LA', zip, complete: Boolean(zip) };
  }
  if (stateMatch && state) {
    const beforeState = withoutZip.slice(0, stateMatch.index).replace(/[,\s]+$/, '');
    const comma = beforeState.lastIndexOf(',');
    if (comma > 0) {
      return { street: tidy(beforeState.slice(0, comma)), city: tidy(beforeState.slice(comma + 1)), state, zip, complete: Boolean(zip) };
    }
    // "123 Main St New Orleans LA": find a known city at the end.
    const city = beforeState.match(CITY_AT_END) ?? beforeState.match(/\s([A-Z][a-z]+(?: [A-Z][a-z]+){0,2})$/);
    if (city) {
      return { street: tidy(beforeState.slice(0, city.index)).replace(/,$/, ''), city: /^nola$/i.test(city[1]) ? 'New Orleans' : city[1], state, zip, complete: Boolean(zip) };
    }
  }
  return { street: text, city: null, state: null, zip: null, complete: false };
}

const fullName = (first, last) => tidy(`${tidy(first)} ${tidy(last)}`);

// Turns one CSV row (keyed by header) into a client record plus warnings.
export function cleanRow(row) {
  const warnings = [];
  const source = tidy(row['Source']);
  const isForm = source === 'Form';
  const folders = (row['Drive Folder'] ?? '').match(/https:\/\/drive\.google\.com\/drive\/folders\/[\w-]+/g) ?? [];
  const folderId = folders[0]?.split('/').pop();
  const formRow = tidy(row['Form Row']);
  const externalRef = isForm ? (formRow ? `form:${formRow}` : null) : folderId ? `folder:${folderId}` : null;

  const clientName = tidy(row['Client Name']).replace(/\s*-\s*DO NOT WORK\s*$/i, '');
  let company = tidy(row['Company']);
  const [beforeCo, afterCo] = clientName.split(/\s+c\/o\s+/i);
  if (!company && afterCo) company = beforeCo;
  let name = fullName(row['First Name'], row['Last Name']);
  if (!name) name = tidy(afterCo ?? '') || clientName;
  if (!name) name = company;

  const { emails, warnings: emailWarnings } = cleanEmails(row['Email']);
  warnings.push(...emailWarnings);
  const phones = cleanPhones(row['Phone']);
  if (tidy(row['Phone']) && phones.length === 0) warnings.push(`phone "${tidy(row['Phone'])}" is not a 10-digit number, kept in notes`);

  // The pre-form tab's job site column sometimes holds a contact name instead.
  const workRaw = tidy(row['Work Address']);
  const work = /\d/.test(workRaw) && !/^https?:/i.test(workRaw) ? workRaw : SAME_AS_ABOVE.test(workRaw) ? workRaw : '';
  if (workRaw && !work) warnings.push(`work address "${workRaw}" does not look like an address, left out`);
  const billingRaw = tidy(row['Billing Address']);
  const billingText = billingRaw && !SAME_AS_ABOVE.test(billingRaw) && !/^https?:/i.test(billingRaw) && !/^footprint project$/i.test(billingRaw) ? billingRaw : (SAME_AS_ABOVE.test(work) ? '' : work);
  const address = parseAddress(billingText);
  if (!address) warnings.push('no address');
  else if (!address.city) warnings.push(`address "${address.street}" needs a city, state and ZIP`);
  else if (!address.zip) warnings.push(`address "${address.street}, ${address.city}" is missing a ZIP code`);

  const extras = [];
  if (emails.length > 1) extras.push(`Other emails: ${emails.slice(1).join(', ')}`);
  if (phones.length > 1) extras.push(`Other phones: ${phones.slice(1).map(formatPhone).join(', ')}`);
  if (tidy(row['Phone']) && phones.length === 0) extras.push(`Phone as entered: ${tidy(row['Phone'])}`);
  if (folders.length > 1) extras.push(`Other folders: ${folders.slice(1).join(' ')}`);
  if (clientName && clientName !== name && clientName !== company) extras.push(`Listed as: ${clientName}`);
  if (tidy(row['How They Heard About Us'])) extras.push(`Heard about us: ${tidy(row['How They Heard About Us'])}`);
  const notes = [tidy(row['Notes']), ...extras].filter(Boolean).join('\n') || null;

  if (!externalRef) warnings.push('no form row or Drive folder, so it cannot be matched on a later import; skipped');

  return {
    record: {
      external_ref: externalRef,
      source: isForm ? 'google_form' : 'drive_folder',
      client_type: company ? 'business' : 'personal',
      name,
      business_name: company || null,
      email: emails[0] ?? null,
      phone: phones[0] ?? null,
      billing_street: address?.street ?? null,
      billing_city: address?.city ?? null,
      billing_state: address?.state ?? null,
      billing_zip: address?.zip ?? null,
      work_address: work && !SAME_AS_ABOVE.test(work) ? work.replace(/\s*\n\s*/g, ', ') : null,
      drive_folder_url: folders[0] ?? null,
      status: tidy(row['Status']) || null,
      notes,
      do_not_contact: /^true$/i.test(tidy(row['DO NOT WORK OR SEND EMAILS'])),
    },
    warnings,
  };
}

function formatPhone(digits) {
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
}

// ---------- main ----------

async function main() {
  const args = process.argv.slice(2);
  const apply = args.includes('--apply');
  const file = args.find((a) => !a.startsWith('--'));
  if (!file) {
    console.error('Usage: pnpm db:import-clients path/to/all-clients.csv [--apply]');
    process.exit(1);
  }

  const [header, ...lines] = parseCsv(await readFile(file, 'utf8'));
  for (const column of ['Source', 'Client Name', 'Email', 'Phone', 'Drive Folder', 'Form Row']) {
    if (!header.includes(column)) {
      console.error(`The CSV has no "${column}" column. Download the "All Clients (merged)" tab.`);
      process.exit(1);
    }
  }
  const rows = lines.map((cells) => Object.fromEntries(header.map((h, i) => [h, cells[i] ?? ''])));

  const records = [];
  let warningCount = 0;
  for (const row of rows) {
    const { record, warnings } = cleanRow(row);
    if (warnings.length) {
      warningCount += warnings.length;
      console.log(`- ${record.name || '(no name)'} [${record.external_ref ?? 'no ref'}]`);
      for (const w of warnings) console.log(`    ${w}`);
    }
    if (record.external_ref) records.push(record);
  }

  // Shared email addresses are allowed for imported clients, but worth a look.
  const byEmail = new Map();
  for (const r of records) if (r.email) byEmail.set(r.email, [...(byEmail.get(r.email) ?? []), r.name]);
  const shared = [...byEmail].filter(([, names]) => names.length > 1);

  console.log('');
  console.log(`${rows.length} rows read, ${records.length} ready to import, ${warningCount} warnings.`);
  console.log(`With email: ${records.filter((r) => r.email).length}, with phone: ${records.filter((r) => r.phone).length}, with a full address: ${records.filter((r) => r.billing_zip).length}, do not contact: ${records.filter((r) => r.do_not_contact).length}.`);
  if (shared.length) {
    console.log('Emails shared by more than one client:');
    for (const [email, names] of shared) console.log(`    ${email}: ${names.join(' / ')}`);
  }

  if (!apply) {
    console.log('\nNothing was written. Run again with --apply to import.');
    return;
  }

  const url = process.env.POSTGRES_URL_NON_POOLING ?? process.env.POSTGRES_URL ?? process.env.DATABASE_URL;
  if (!url) {
    console.error('No database configured. Set POSTGRES_URL (see .env.example).');
    process.exit(1);
  }
  const sql = postgres(url, { max: 1, onnotice: () => {} });
  try {
    const columns = Object.keys(records[0]);
    const updates = columns.filter((c) => c !== 'external_ref');
    let inserted = 0;
    await sql.begin(async (tx) => {
      for (const r of records) {
        const [result] = await tx`
          INSERT INTO clients ${tx(r, columns)}
          ON CONFLICT (external_ref) DO UPDATE SET ${tx(r, updates)}
          WHERE clients.source <> 'website'
          RETURNING (xmax = 0) AS inserted
        `;
        if (result?.inserted) inserted++;
      }
    });
    console.log(`\nImported: ${inserted} new, ${records.length - inserted} updated.`);
  } finally {
    await sql.end();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error(error.message ?? error);
    process.exitCode = 1;
  });
}
