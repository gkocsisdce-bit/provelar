# Közös beállítások a tesztkörnyezet szkriptjeihez (nem önálló szkript).
LIVE_DIR=/opt/provelar
APP_DIR=/opt/provelar-staging
APP_USER=provelar-staging
DB_NAME=provelar_staging
DATA_DIR=/var/lib/provelar-staging
ENV_FILE=/etc/provelar/staging.env
DOMAIN=staging.provelar.hu
BRANCH=staging
DEPLOY_KEY=/root/.ssh/provelar_deploy

say()  { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
ok()   { printf '\033[1;32m    ✔ %s\033[0m\n' "$*"; }
warn() { printf '\033[1;33m    ! %s\033[0m\n' "$*"; }
die()  { printf '\033[1;31mHIBA: %s\033[0m\n' "$*" >&2; exit 1; }

as_app() { sudo -u "$APP_USER" -H bash -c "set -a; . '$ENV_FILE'; set +a; cd '$APP_DIR'; export COREPACK_ENABLE_DOWNLOAD_PROMPT=0 HOME='$DATA_DIR'; $*"; }
git_app() { GIT_SSH_COMMAND="ssh -i $DEPLOY_KEY -o IdentitiesOnly=yes" git -C "$APP_DIR" "$@"; }

seed_all() {
  say "Alapadatok és tesztfiókok"
  as_app "npx tsx scripts/seed.ts" >/dev/null
  as_app "npx tsx scripts/seed-staging.ts"
}
