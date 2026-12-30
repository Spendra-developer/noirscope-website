#!/bin/bash
# Checks the website, puts it live, or goes back to the version before. Jenkins runs this; it also works by hand.
# Usage: tools/site.sh check|deploy|back    (deploy and back need SITE_SERVER and SITE_URL)
set -euo pipefail
cd "$(dirname "$0")/.."

check() {
  node build.mjs # stops on a broken link
  [ -z "$(git status --porcelain docs)" ] || { echo "docs/ is not what src/ makes. Run node build.mjs and commit docs/."; git status --short docs | head; exit 1; }
  for f in src/*.js; do node --check "$f"; done
  if grep -rniE '\bdemo\b|sample data|open source|free forever|not there yet' src --include='*.html' --include='*.json'; then echo "These words must not be on the website."; exit 1; fi
  # The guide must not tell people to install something that they cannot download.
  node -e '
    const c = require("./config.json"), get = async (repo, tag) => {
      const t = (await (await fetch(`https://ghcr.io/token?scope=repository:${repo}:pull`)).json()).token;
      const r = await fetch(`https://ghcr.io/v2/${repo}/manifests/${tag}`, { headers: { authorization: `Bearer ${t}`, accept: "application/vnd.oci.image.index.v1+json, application/vnd.oci.image.manifest.v1+json, application/vnd.docker.distribution.manifest.list.v2+json" } });
      if (!r.ok) { console.error(`${repo}:${tag} is not public (${r.status})`); process.exitCode = 1; } else console.log(`${repo}:${tag} is public`);
    };
    const path = s => s.replace(/^oci:\/\//, "").replace(/^ghcr\.io\//, "").replace(/:[^/]*$/, "");
    Promise.all([get(path(c.image), c.version), get(path(c.chart), c.version)]).catch(e => { console.error(e.message); process.exitCode = 1; });'
}

server() { ssh -o BatchMode=yes -o ConnectTimeout=15 "${SITE_SERVER:?}" "$@"; }

# Every file that people get must be the file in this folder. A slow connection is tried again, and is not called a wrong file.
same() {
  local bad t; t=$(mktemp -d)
  bad=$(cd "$1" && find . -type f ! -name .DS_Store | sed 's|^\./||' | T=$t xargs -P 6 -n 1 sh -c 'f=$T/$$
    for i in 1 2 3 4; do curl -fsS --connect-timeout 5 -m 12 -o "$f" "$0/$1" 2>/dev/null && { cmp -s "$f" "$1" || echo "other content: $1"; exit 0; }; sleep 1; done
    echo "no answer: $1"' "${SITE_URL:?}")
  rm -rf "$t"; [ -z "$bad" ] || { echo "not the same on ${SITE_URL}:"; echo "$bad" | head; return 1; }
}

# Changes the live folder and the one before. Nothing else on the server is touched.
swap() {
  server sh -s <<'R'
set -eu
W=/var/www/noirscope
[ -f $W.old/index.html ] || { echo "there is no version before"; exit 1; }
sudo -n rm -rf $W.bad; sudo -n mv $W $W.bad
sudo -n mv $W.old $W || { sudo -n mv $W.bad $W; exit 1; }
sudo -n mv $W.bad $W.old
R
}

deploy() {
  COPYFILE_DISABLE=1 tar czf - --exclude .DS_Store -C docs . | server 'cat > /tmp/noirscope-site.tgz'
  server sh -s <<'R'
set -eu
W=/var/www/noirscope
[ -f $W/index.html ] || { echo "the website is not in $W"; exit 1; }
sudo -n rm -rf $W.new; sudo -n mkdir $W.new
sudo -n tar xzf /tmp/noirscope-site.tgz -C $W.new; rm -f /tmp/noirscope-site.tgz
[ -f $W.new/index.html ] || { echo "the new files did not arrive"; exit 1; }
sudo -n chown -R root:root $W.new; sudo -n chmod -R u=rwX,go=rX $W.new
sudo -n rm -rf $W.old; sudo -n mv $W $W.old
sudo -n mv $W.new $W || { sudo -n mv $W.old $W; exit 1; }
R
  for i in 1 2 3; do same docs && { echo "Live: $SITE_URL"; return; }; sleep 3; done
  echo "The new version does not arrive. Going back."; swap; exit 1
}

case "${1:-}" in
  check) check ;;
  deploy) deploy ;;
  back) swap; curl -fsS -m 20 -o /dev/null "${SITE_URL:?}/"; echo "The version before is live again: $SITE_URL" ;;
  *) echo "usage: tools/site.sh check|deploy|back" >&2; exit 2 ;;
esac
