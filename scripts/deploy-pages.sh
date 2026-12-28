#!/usr/bin/env bash
# Builds the test site and pushes it to the gh-pages branch, which GitHub Pages serves.
set -euo pipefail
cd "$(dirname "$0")/.."
npx astro build --root site
touch site/dist/.nojekyll
tree=$(GIT_INDEX_FILE=$(mktemp -u) bash -c 'git --work-tree=site/dist add -A -f . && git write-tree')
parent=$(git rev-parse -q --verify refs/heads/gh-pages || true)
commit=$(git commit-tree "$tree" ${parent:+-p "$parent"} -m "Deploy test pages from $(git rev-parse --short HEAD)")
git update-ref refs/heads/gh-pages "$commit"
git push origin gh-pages
