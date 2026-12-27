# Backup Restore Drill

A backup you have never restored is a hope, not a backup. Do this drill once before launch, then once a term. It takes
about 30 minutes and never touches the live project.

**What the daily backup covers:** the whole database (every table, including accounts in `auth.users`, planner data,
groups, plans and billing records). **What it doesn't:** files in Storage (people's uploads in `studioso-files`, and the
`theme-packs` bucket). Theme packs can be rebuilt from the repo at any time (`node scripts/theme-packs.js` then
`node scripts/upload-theme-packs.mjs`). People's uploaded files have no second copy. See "Storage files" at the end.

---

## 1. Turn the daily backup on (once)

The **Back up Supabase** workflow has failed every day because `BACKUP_PASSPHRASE` was never added. `SUPABASE_DB_URL`
is already there, because the SQL deploy uses it.

1. Make a long random passphrase, for example in a terminal: `openssl rand -base64 33`.
2. Save it in your password manager first, as **Studyboard backup passphrase**. Without it, every backup is unreadable,
   to you as much as anyone.
3. GitHub > the repository > Settings > Secrets and variables > Actions > New repository secret:
   name `BACKUP_PASSPHRASE`, value the passphrase.
4. Actions > **Back up Supabase** > Run workflow. It should be green in about 5 minutes, with a
   `supabase-backup-<run id>` file under Artifacts.

Why it must be long: this repository is **public**, and anyone signed in to GitHub can download a public repository's
workflow artifacts. The file is AES-256 encrypted, so the passphrase is the only thing protecting every account's data.
The workflow refuses passphrases under 24 characters.

The job connects the same way the SQL deploy does: the address in `SUPABASE_DB_URL` if it works, otherwise Supabase's
IPv4 session pooler (GitHub's runners have no IPv6, and Supabase's direct database address is IPv6 only). If your
project isn't in `us-east-1`, add a repository **variable** (not a secret) `SUPABASE_REGION`, for example `eu-west-2`.

Backups are kept 30 days. For anything older, download one a month and keep it somewhere else (a drive you own, or
cloud storage).

## 2. Make a scratch project to restore into

Supabase > New project, named `studyboard-restore-drill`, in any region, on the Free plan. Wait for it to finish setting
up, then copy its **Session pooler** connection string (Connect > Session pooler) and its database password.

Never restore into the live project during a drill.

## 3. Download and unlock the backup

On your computer, with `gpg` and `psql` installed (Mac: `brew install gnupg libpq`, then `brew link --force libpq`):

```sh
# Actions > Back up Supabase > the newest green run > Artifacts > download, then unzip it
cd ~/Downloads
gpg --decrypt supabase-backup-YYYY-MM-DD.tar.gz.gpg > backup.tar.gz   # asks for the passphrase
tar -xzf backup.tar.gz                                                 # makes backup/roles.sql, schema.sql, data.sql
ls -l backup
```

## 4. Restore

This is Supabase's own restore command. It runs as one transaction, so it either restores everything or changes nothing:

```sh
psql "postgresql://postgres.<scratch-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres" \
  --single-transaction --variable ON_ERROR_STOP=1 \
  --file backup/roles.sql \
  --file backup/schema.sql \
  --command 'SET session_replication_role = replica' \
  --file backup/data.sql
```

If it stops with an error, note the line and keep the error. That is exactly what this drill exists to find, and it's
much better found now than during an outage.

## 5. Check it

Run the same query on the **live** project (SQL Editor) and on the **scratch** project. The counts should match, apart
from anything that changed since the backup ran (03:37 UTC):

```sql
select 'accounts' what, count(*) from auth.users
union all select 'planner items', count(*) from public.items
union all select 'groups', count(*) from public.study_groups
union all select 'group messages', count(*) from public.group_messages
union all select 'plans (entitlements)', count(*) from public.studyboard_entitlements
union all select 'shared decks', count(*) from public.shared_decks
order by 1;
```

Then check one real account end to end, your own, on both projects (put in your own sign-in email):

```sql
select i.kind, count(*), max(i.updated_at) last_change
from public.items i join auth.users u on u.id = i.user_id
where u.email = 'you@example.com'
group by i.kind order by i.kind;
```

The kinds and counts should match. A restore that loses one person's courses or decks shows up here even when the
totals look close.

## 6. Clean up and write it down

- Delete the scratch project (Settings > General > Delete project), and the downloaded `backup/` folder and
  `backup.tar.gz` from your computer. They hold everyone's data unencrypted.
- Add a line below with the date, how long it took, and anything that went wrong.

| Date | Backup used | Restored? | Counts matched? | Time | Notes |
|---|---|---|---|---|---|
| | | | | | |

---

## Storage files

The database backup doesn't include file contents. Supabase's Free plan has no Storage backups. Before launch, choose
one of these:

- **Pro plan** ($25/month): daily database backups kept 7 days, on top of this workflow. Storage still isn't included,
  but a project-level outage is covered.
- **A second copy of uploads**: a scheduled job that copies new objects in `studioso-files` to Cloudflare R2 or another
  bucket. Ask Claude to add it if you want it.
- **Accept the risk**, and say in the privacy policy or FAQ that uploaded files have no second copy, so people keep
  their own originals.
