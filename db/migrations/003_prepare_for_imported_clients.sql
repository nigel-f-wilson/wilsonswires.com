-- Lets the clients table hold clients imported from the Google Form sheet and
-- the older Drive folders, whose details are often incomplete.

-- Imported clients may be missing any of these.
ALTER TABLE clients
  ALTER COLUMN email          DROP NOT NULL,
  ALTER COLUMN phone          DROP NOT NULL,
  ALTER COLUMN billing_street DROP NOT NULL,
  ALTER COLUMN billing_city   DROP NOT NULL,
  ALTER COLUMN billing_state  DROP NOT NULL,
  ALTER COLUMN billing_zip    DROP NOT NULL;

ALTER TABLE clients
  -- Where the row came from: the website form, the Google Form sheet, or a Drive folder.
  ADD COLUMN source text NOT NULL DEFAULT 'website'
    CHECK (source IN ('website', 'google_form', 'drive_folder')),
  -- Identifies an imported row so re-running the import updates it instead of
  -- adding a copy, e.g. 'form:23' or 'folder:<Drive folder id>'.
  ADD COLUMN external_ref text UNIQUE,
  ADD COLUMN work_address text,
  ADD COLUMN drive_folder_url text,
  ADD COLUMN status text,                       -- e.g. 'Not pursuing'
  ADD COLUMN notes text,
  ADD COLUMN do_not_contact boolean NOT NULL DEFAULT false;  -- do not work for or email

-- Imported data has shared addresses (a realtor for two owners, one person with a
-- personal and a business account), so an email is only unique among website
-- signups. The website still refuses a signup whose email is already on file.
DROP INDEX clients_email_key;
CREATE UNIQUE INDEX clients_website_email_key ON clients (email) WHERE source = 'website';
CREATE INDEX clients_email_idx ON clients (email);
