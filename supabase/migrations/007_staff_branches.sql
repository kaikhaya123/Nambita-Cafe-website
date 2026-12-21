-- Run this once in the Supabase SQL editor to give staff a home branch. Someone with a branch sees only that
-- branch on the Daily Checklist and Stock List (no branch picker). Someone without one (e.g. a manager) can pick.
-- Until this is run, everyone keeps the branch picker. Branch ids are the ones in lib/cafe-locations.ts.

alter table staff_accounts add column if not exists branch_id text;

-- Current staff branches.
update staff_accounts set branch_id = 'waterloo' where lower(name) = 'sinothando';
update staff_accounts set branch_id = 'kwamashu' where lower(name) = 'wendy ngubane';
