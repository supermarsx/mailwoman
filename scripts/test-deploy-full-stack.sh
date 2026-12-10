#!/usr/bin/env bash
# Live sidecar and backup/restore checks; never starts or changes a real install.
# These globals are read by functions extracted from deploy.sh.
# shellcheck disable=SC2034
set -Eeuo pipefail
ROOT=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)
if (($# == 0)); then
    bash "$0" 16
    exec bash "$0" 19
fi
work=$(mktemp -d)
project="mw-stack-test-$$"
trap 'docker compose -p "$project" -f "$work/active/compose.yaml" down --remove-orphans >/dev/null 2>&1 || true; docker volume rm "${project}_postgres" "${project}_restored_postgres" "${project}_app" >/dev/null 2>&1 || true; rm -rf -- "$work"' EXIT
log() { printf '%s\n' "$*"; }
die() { printf 'FAIL: %s\n' "$*" >&2; exit 1; }
# Source just the renderer and formatting helper; the deployment's main entry
# point is exercised separately by the init/doctor checks.
source "$ROOT/scripts/deploy-stack.sh"
# shellcheck source=/dev/null
source <(awk '/^write_config\(\)/ { copy=1 } /^validate_app_env\(\)/ { copy=0 } copy { print }' "$ROOT/deploy.sh")
# shellcheck source=/dev/null
source <(awk '/^indent\(\)/ { copy=1 } /^verify\(\)/ { copy=0 } copy { print }' "$ROOT/deploy.sh")
compose() { local directory=$1; shift; docker compose -p "$project" --env-file /dev/null --project-directory "$directory" -f "$directory/compose.yaml" "$@"; }
PROJECT=$project STACK=full MODE=proxy EXPOSURE=local PUBLIC_URL=http://localhost:18182 PORT=18182
POSTGRES_MAJOR=$1
case "$POSTGRES_MAJOR" in
    16) POSTGRES_IMAGE=postgres:16 ;;
    19) POSTGRES_IMAGE=$(sed -n 's/^POSTGRES_19_IMAGE=//p' "$ROOT/deploy.sh") ;;
    *) die 'expected PostgreSQL major 16 or 19' ;;
esac
VALKEY_IMAGE=valkey/valkey:8 POSTGRES_VOLUME=${project}_postgres DATA_VOLUME=${project}_app
GEOIP_FILE=dbip-country-lite.mmdb
CPU_LIMIT='' MEMORY_LIMIT='' PROXY_NETWORK='' PROXY_SUBNETS='' UPSTREAM_DEFAULT='' IMAGE_DIGEST='' CADDY_ID=''
PROXY_PREFIX=172.30.70 CADDY_IMAGE=caddy:2-alpine CADDY_PROTOCOLS='h1 h2 h3' DOMAIN='' ACME_CA='' ACME_CA_ROOT=''
SIGNATURE_IDENTITY='' SIGNATURE_ISSUER='' IMAGE_REPOSITORY='' BACKUP_KEEP='' BACKUP_KEEP_DAYS='' BACKUP_RECIPIENT=''
BACKUP_HOOK='' BACKUP_TARGETS_FILE='' ALERT_HOOK='' STATE=$work ACTIVE=$work/active TIMEOUT=120 HELPER_CONTAINER=''
mkdir -p "$ACTIVE"
if [[ $POSTGRES_MAJOR == 19 ]]; then
    # CLI coverage on private, synthetic state without starting app containers.
    cli="$work/cli"
    bash "$ROOT/deploy.sh" init --no-pull --state-dir "$cli" --project "$project"
    postgres16_image=$(sed -n 's/^POSTGRES_16_IMAGE=//p' "$ROOT/deploy.sh")
    sed -i -e 's/^POSTGRES_MAJOR=.*/POSTGRES_MAJOR=16/' \
        -e "s|^POSTGRES_IMAGE=.*|POSTGRES_IMAGE=$postgres16_image|" "$cli/deploy.env"
    preview=$(bash "$ROOT/deploy.sh" deploy --dry-run --no-pull --state-dir "$cli" --full-stack 2>&1)
    grep -Fq 'Full stack: PostgreSQL 19' <<<"$preview" || die 'legacy SQLite config did not default to PostgreSQL 19'
    preview=$(bash "$ROOT/deploy.sh" deploy --dry-run --no-pull --state-dir "$cli" --postgres-major 16 2>&1)
    grep -Fq 'Full stack: PostgreSQL 16' <<<"$preview" || die 'SQLite conversion did not honor PostgreSQL 16 opt-in'
    sed -i '/^POSTGRES_MAJOR=/d' "$cli/deploy.env"
    preview=$(bash "$ROOT/deploy.sh" deploy --dry-run --no-pull --state-dir "$cli" --full-stack 2>&1)
    grep -Fq 'Full stack: PostgreSQL 19' <<<"$preview" || die 'SQLite config predating POSTGRES_MAJOR did not default to PostgreSQL 19'
    mkdir "$cli/active"
    sed 's/^STACK=single$/STACK=full/' "$cli/deploy.env" > "$cli/active/deploy.env"
    touch "$cli/active/release.env"
    cp "$cli/active/deploy.env" "$cli/deploy.env"
    preview=$(bash "$ROOT/deploy.sh" deploy --dry-run --no-pull --state-dir "$cli" --full-stack 2>&1)
    grep -Fq 'Full stack: PostgreSQL 16' <<<"$preview" || die 'routine deploy did not retain applied legacy PostgreSQL 16'
    if preview=$(bash "$ROOT/deploy.sh" deploy --dry-run --no-pull --state-dir "$cli" --postgres-major 19 2>&1); then
        die 'in-place PostgreSQL 16 to 19 was not refused'
    fi
    grep -Fq 'Applied PostgreSQL major is 16' <<<"$preview" || die 'major switch guard gave no actionable cause'
    bash "$ROOT/deploy.sh" init --no-pull --state-dir "$work/cli19" --project "$project" --full-stack
    grep -xq 'POSTGRES_MAJOR=19' "$work/cli19/deploy.env" || die 'PostgreSQL 19 was not saved'
    grep -Fxq "POSTGRES_IMAGE=$POSTGRES_IMAGE" "$work/cli19/deploy.env" || die 'PostgreSQL 19 image was not pinned'
    bash "$ROOT/deploy.sh" init --no-pull --state-dir "$work/cli16" --project "$project" --postgres-major 16
    grep -xq 'POSTGRES_MAJOR=16' "$work/cli16/deploy.env" || die 'PostgreSQL 16 opt-in was not saved'
    grep -Fxq "POSTGRES_IMAGE=$postgres16_image" "$work/cli16/deploy.env" || die 'PostgreSQL 16 opt-in image was not pinned'
    if preview=$(POSTGRES_MAJOR=16 stack_prepare 2>&1); then die 'PostgreSQL image major mismatch was not refused'; fi
    grep -Fq 'does not declare the PostgreSQL 16 data layout' <<<"$preview" ||
        die 'image layout guard gave no actionable cause'
fi
printf 'MW_SERVER_KEY=%064d\n' 0 > "$ACTIVE/app.env"
stack_secrets "$ACTIVE/app.env"
cp "$ACTIVE/app.env" "$work/original.env"
stack_secrets "$ACTIVE/app.env"
cmp "$ACTIVE/app.env" "$work/original.env" || die 'credentials changed on repeat'
stack_prepare
IMAGE_ID=$(docker image inspect --format '{{.Id}}' "$POSTGRES_IMAGE")
docker volume create "$DATA_VOLUME" >/dev/null
render "$ACTIVE"
compose "$ACTIVE" config --format json > "$work/config.json"
python3 - "$work/config.json" "$POSTGRES_MAJOR" <<'PY'
import json,sys
c=json.load(open(sys.argv[1])); s=c['services']; app=s['mailwoman']
assert set(s)=={'mailwoman','postgres','valkey'}
assert set(c['volumes'])=={'app_data','postgres_data'}, 'Caddy resources must be absent without managed HTTPS'
assert not s['postgres'].get('ports') and not s['valkey'].get('ports')
assert s['postgres']['volumes'][0]['target'] == ('/var/lib/postgresql' if sys.argv[2] == '19' else '/var/lib/postgresql/data')
assert c['networks']['store']['internal']
assert set(app['networks'])=={'default','store'}
assert app['environment']['MW_DB_PATH'].startswith('postgres://')
assert app['environment']['MW_REDIS_URL'].startswith('redis://:')
assert app['depends_on']['postgres']['condition']=='service_healthy'
command=s['postgres']['command']
assert command[0]=='postgres', command
settings=dict(command[i+1].split('=',1) for i in range(1,len(command),2) if command[i]=='-c')
assert set(settings)=={'idle_in_transaction_session_timeout','log_lock_waits','log_checkpoints','log_autovacuum_min_duration'}, settings
assert not {'fsync','full_page_writes','synchronous_commit','commit_delay'}&set(settings), 'the stack never changes durability settings'
PY
# Check both BYO proxy shapes and a managed-Caddy positive control using the
# real renderer and Compose merger. No proxy/app container is started here.
for exposure in external network caddy; do
    EXPOSURE=$exposure PUBLIC_URL=https://mail.example.test DOMAIN=mail.example.test
    PROXY_NETWORK=${project}_proxy CADDY_ID=$IMAGE_ID
    render "$ACTIVE"
    compose "$ACTIVE" config --format json > "$work/$exposure.json"
    python3 - "$work/$exposure.json" "$exposure" "$project" <<'PY'
import json,sys
c=json.load(open(sys.argv[1])); exposure=sys.argv[2]; project=sys.argv[3]
s=c['services']; app=s['mailwoman']; managed=exposure=='caddy'
assert set(s)==({'mailwoman','postgres','valkey','caddy'} if managed else {'mailwoman','postgres','valkey'})
assert set(c['volumes'])==({'app_data','postgres_data','caddy_data','caddy_config'} if managed else {'app_data','postgres_data'})
assert app['environment']['MW_COOKIE_SECURE']=='true'
assert app['environment']['MW_PUBLIC_URL']=='https://mail.example.test'
assert not s['postgres'].get('ports') and not s['valkey'].get('ports')
assert set(s['postgres']['networks'])=={'store'} and set(s['valkey']['networks'])=={'store'}
assert c['networks']['store']['internal']
if exposure=='network':
    assert not app.get('ports')
    assert set(app['networks'])=={'proxy','store'}
    assert c['networks']['proxy']['external']
    assert c['networks']['proxy']['name']==project+'_proxy'
    assert project in app['networks']['proxy']['aliases']
else:
    assert set(app['networks'])=={'default','store'}
    if exposure=='external':
        assert len(app['ports'])==1 and app['ports'][0]['host_ip']=='127.0.0.1'
        assert app['ports'][0]['target']==8080
PY
done
EXPOSURE=local PUBLIC_URL=http://localhost:18182 DOMAIN='' CADDY_ID=''
# render() adds managed trust to its effective app.env; keep the original
# operator configuration for subsequent backup/restore checks.
cp "$work/original.env" "$ACTIVE/app.env"
render "$ACTIVE"
compose "$ACTIVE" up -d --wait --wait-timeout "$TIMEOUT" postgres valkey
[[ $(compose "$ACTIVE" exec -T postgres psql -U mailwoman -d mailwoman -Atc 'SHOW idle_in_transaction_session_timeout') == 10min ]] || die 'PostgreSQL did not start with the rendered settings'
[[ $(compose "$ACTIVE" exec -T postgres psql -U mailwoman -d mailwoman -Atc 'SHOW synchronous_commit') == on ]] || die 'synchronous_commit must stay on'
compose "$ACTIVE" exec -T postgres psql -U mailwoman -d mailwoman -v ON_ERROR_STOP=1 -c "CREATE TABLE fixture (content text NOT NULL); INSERT INTO fixture VALUES ('backup retained');" >/dev/null
compose "$ACTIVE" up -d --force-recreate --wait --wait-timeout "$TIMEOUT" postgres
value=$(compose "$ACTIVE" exec -T postgres psql -U mailwoman -d mailwoman -Atc 'SELECT content FROM fixture')
[[ $value == 'backup retained' ]] || die 'PostgreSQL data did not persist across container replacement'
mkdir "$work/backup"
tar -cf "$work/backup/data.tar" --files-from /dev/null
stack_dump "$work/backup"
tar -tf "$work/backup/data.tar" | grep -qx '.deploy-postgres.dump' || die 'backup omitted PostgreSQL'
# Copy the archive into the new app volume as restore_snapshot does.
HELPER_CONTAINER=$(docker create --network none --mount "type=volume,src=$DATA_VOLUME,dst=/data" "$IMAGE_ID")
docker cp -a - "$HELPER_CONTAINER:/data" < "$work/backup/data.tar"
docker rm "$HELPER_CONTAINER" >/dev/null
HELPER_CONTAINER=''
compose "$ACTIVE" stop postgres >/dev/null
POSTGRES_VOLUME=${project}_restored_postgres
stack_prepare
render "$ACTIVE"
stack_restore_database "$ACTIVE"
value=$(compose "$ACTIVE" exec -T postgres psql -U mailwoman -d mailwoman -Atc 'SELECT content FROM fixture')
[[ $value == 'backup retained' ]] || die 'PostgreSQL restore lost content'
# Reverse-proxy deployments retain that connection alongside the isolated store.
EXPOSURE=network PROXY_NETWORK=${project}_proxy
render "$ACTIVE"
compose "$ACTIVE" config --format json > "$work/network.json"
python3 - "$work/network.json" <<'PY'
import json,sys
c=json.load(open(sys.argv[1])); assert set(c['services']['mailwoman']['networks'])=={'proxy','store'}
PY
printf 'PASS: PostgreSQL %s volume persistence and backup/restore, stable secrets, private sidecars, readiness, external proxy and managed HTTPS topology\n' "$POSTGRES_MAJOR"
