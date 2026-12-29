#!/usr/bin/env bash
# Builds the test site and pushes it to the gh-pages branch, which GitHub Pages serves.
# Folders in KEEP are published some other way (one-offs/ holds finished test rounds, each built with the library as
# it was then), so they are carried over from what is live now instead of being rebuilt.
set -euo pipefail
cd "$(dirname "$0")/.."
KEEP="one-offs"
npx astro build --root site
touch site/dist/.nojekyll
git fetch -q origin gh-pages
live=$(git rev-parse FETCH_HEAD)
export GIT_INDEX_FILE; GIT_INDEX_FILE=$(mktemp -u)
git --work-tree=site/dist add -A -f .
for dir in $KEEP; do
  if git rev-parse -q --verify "$live:$dir" >/dev/null; then
    git rm -r -q --cached --ignore-unmatch "$dir"
    git read-tree --prefix="$dir/" "$live:$dir"
  fi
done
tree=$(git write-tree)
unset GIT_INDEX_FILE
commit=$(git commit-tree "$tree" -p "$live" -m "Deploy test pages from $(git rev-parse --short HEAD)")
git push origin "$commit:refs/heads/gh-pages"
