# Atlas backup and restore (DASI `dasi_lms`)

This procedure is for the Data Analytic Solution Institute database only. Do not connect to any other institution database.

No dump was taken during pre-deployment preparation. Atlas connectivity from this workstation failed because the current public IP is not on the cluster allowlist. Restore was **not** tested.

## What a backup would read and where it would be stored

A backup reads every document and index in the `dasi_lms` database (users, courses, payments, subscriptions, institution settings, enrollments, materials metadata, audit logs, refresh tokens, and related collections). It does **not** copy files under `MATERIAL_STORAGE_DIR`; those PDFs must be backed up separately from the Render disk.

Store dumps outside the git workspace, in a private directory the owner controls, with a unique timestamp so existing backups are never overwritten. Example local path pattern: `~/dasi-backups/dasi_lms-YYYYMMDD-HHMMSS/`. Do not commit dumps.

## Cluster backup options

`mongodump` and `mongorestore` are installed on this workstation. The Atlas CLI is not installed.

MongoDB Atlas M0/M2/M5 shared clusters do **not** include Cloud Backup (continuous backups / snapshots). Paid M10+ clusters can enable Cloud Backup. Confirm the cluster tier in Atlas → Database → Cluster → Overview. If the cluster is still a shared Free/Flex/M0 tier, use `mongodump` (below). If Cloud Backup is available, take a named snapshot in Atlas instead of a local dump.

## Owner steps before dump

1. In Atlas Network Access, add this workstation’s current IP (or a temporary `0.0.0.0/0` only for the dump window, then remove it).
2. Confirm the connection string’s database name is `dasi_lms`.
3. Confirm the database user is scoped only to `dasi_lms`.
4. Do not use a URI that names another institution.

## Dump (does not overwrite existing folders)

Replace `<URI>` with the Atlas URI for `dasi_lms`. Do not paste the URI into chat, tickets, or git.

```bash
STAMP=$(date -u +%Y%m%d-%H%M%S)
OUT="$HOME/dasi-backups/dasi_lms-$STAMP"
mkdir -p "$OUT"
mongodump --uri="<URI>" --db=dasi_lms --out="$OUT"
# Inventory without printing data
python3 - <<PY
import os, json
root = os.path.join(os.environ["OUT"] if False else "$OUT", "dasi_lms")
print("collections", sorted(os.listdir(root)))
PY
```

Required collections to confirm in the dump folder: `users`, `courses`, `payments`, `subscriptions`, `institutionsettings`. Indexes live in each collection’s `.metadata.json`. Expected application indexes include unique email on users, unique sparse `transactionReference` on payments (created on API connect), unique student+course on enrollments, and TTL indexes on refresh tokens and password-reset tokens.

## Isolated restore (never onto live `dasi_lms`)

Restore into a **new Atlas project** or a **new database name** such as `dasi_lms_restore_check`. Never use `--drop` against production `dasi_lms`.

```bash
mongorestore --uri="<ISOLATED_URI>" --db=dasi_lms_restore_check --nsFrom="dasi_lms.*" --nsTo="dasi_lms_restore_check.*" "$OUT/dasi_lms"
```

Then, in Compass or `mongosh` against the isolated database only:

- `db.users.countDocuments()` and a sample `_id`/role (no passwords)
- `db.courses.countDocuments()`
- `db.payments.countDocuments()`
- `db.subscriptions.countDocuments()`
- `db.institutionsettings.findOne({}, {instituteName:1, mpesaManualRecipient:1})`

Drop `dasi_lms_restore_check` after the check. Leave production `dasi_lms` untouched.

## Result of this preparation run

| Check | Result |
| --- | --- |
| Configured database name | Script refuses any URI whose path is not `dasi_lms`; Mubarak names are refused |
| Live connection | Failed: Atlas IP not allowlisted from this workstation |
| Atlas automated snapshots | Not confirmed (no Atlas UI/API session; typical shared tiers have none) |
| Dump created | No |
| Isolated restore tested | No |
| Live `dasi_lms` modified | No |
