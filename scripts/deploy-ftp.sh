#!/usr/bin/env bash
# Upload the contents of dist/ (including .htaccess) to htdocs/ on InfinityFree over FTP.
#   1. Fill site/.env.deploy (gitignored):  FTP_HOST=ftpupload.net  FTP_USER=if0_...  (FTP_PASS may stay empty)
#   2. npm run build
#   3. bash scripts/deploy-ftp.sh            (asks for the FTP password if FTP_PASS is empty; never prints it)
# Uses lftp (mirror -R) when installed, otherwise curl, one file at a time. Existing files are overwritten;
# nothing is deleted on the server.
set -euo pipefail
cd "$(dirname "$0")/.."

[ -f .env.deploy ] || { echo "Missing site/.env.deploy (FTP_HOST, FTP_USER, FTP_PASS)"; exit 1; }
grep -q '^\.env\.deploy' .gitignore || { echo ".env.deploy is not in .gitignore - refusing to run"; exit 1; }
set -a; . ./.env.deploy; set +a
: "${FTP_HOST:?FTP_HOST is empty in .env.deploy}"
: "${FTP_USER:?FTP_USER is empty in .env.deploy}"
REMOTE_DIR="${FTP_DIR:-htdocs}"
[ -f dist/index.html ] && [ -f dist/.htaccess ] || { echo "dist/ is incomplete: run npm run build first"; exit 1; }

if [ -z "${FTP_PASS:-}" ]; then
  read -r -s -p "FTP password for $FTP_USER@$FTP_HOST: " FTP_PASS; echo
fi

# Credentials go to a private temporary netrc file, so they never appear in the process list or the log.
NETRC="$(mktemp)"; chmod 600 "$NETRC"
trap 'rm -f "$NETRC"' EXIT
printf 'machine %s login %s password %s\n' "$FTP_HOST" "$FTP_USER" "$FTP_PASS" > "$NETRC"
unset FTP_PASS

if command -v lftp >/dev/null; then
  echo "Uploading with lftp to $FTP_HOST:/$REMOTE_DIR ..."
  # --env-password reads LFTP_PASSWORD from the environment (not from the command line).
  LFTP_PASSWORD="$(awk '{print $6}' "$NETRC")" lftp --env-password -u "$FTP_USER" \
    -e "set ftp:ssl-allow yes; set net:max-retries 3; mirror -R --verbose dist/ /$REMOTE_DIR/; bye" "$FTP_HOST"
else
  echo "Uploading with curl to $FTP_HOST:/$REMOTE_DIR ..."
  count=0
  while IFS= read -r -d '' file; do
    rel="${file#dist/}"
    curl --silent --show-error --fail --ssl --netrc-file "$NETRC" --ftp-create-dirs \
      --retry 3 -T "$file" "ftp://$FTP_HOST/$REMOTE_DIR/$rel"
    count=$((count + 1))
    printf '\r  %d files' "$count"
  done < <(find dist -type f -print0)
  echo
fi
echo "Done. Next: open https://yernazar.freedev.app and run: BASE_URL=https://yernazar.freedev.app npm run test:live"
