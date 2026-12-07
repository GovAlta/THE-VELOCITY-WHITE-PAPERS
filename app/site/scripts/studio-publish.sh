#!/usr/bin/env bash
# studio-publish.sh — republish the internal preview (Cloud Run app "whitepapers").
#
#   npm run studio:publish
#
# 1. Pulls browser edits out of the preview into the repo, and stops if any
#    conflict with the repo, so a republish never buries an edit.
# 2. Rebuilds the generated index and runs the evals.
# 3. Builds and deploys with the platform's publish-app.
# 4. Pins the service to one instance: the editor writes to the container's
#    disk as well as the database, so two instances would show different text.
set -euo pipefail
cd "$(dirname "$0")/.."

node scripts/studio-pull.mjs || { echo "Resolve the conflicts above, then run this again."; exit 1; }
node scripts/build-index.mjs >/dev/null   # papers.json is generated; pulled edits may have changed titles or status
npm run --silent eval || { echo "Evals failed; not publishing."; exit 1; }

# The Markdown guides live outside app/site; give the image a copy for the editor.
rm -rf .studio-guides && mkdir -p .studio-guides && cp ../../style-guide/01-style-guide.md .studio-guides/

# publish-app uses the active gcloud login. When that has expired, fall back
# to the sandbox service account.
if ! gcloud auth print-access-token >/dev/null 2>&1; then
  SA=$(gcloud auth list --format='value(account)' 2>/dev/null | grep -m1 'gserviceaccount.com' || true)
  [ -n "$SA" ] && export CLOUDSDK_CORE_ACCOUNT="$SA" && echo "gcloud login expired; deploying as $SA"
fi

# Other builds on this machine sometimes race Docker's layer cache ("parent snapshot does not exist"); one retry clears it.
publish-app whitepapers --min-instances 1 --memory 1Gi || { echo "publish-app failed; retrying once"; publish-app whitepapers --min-instances 1 --memory 1Gi; }
source ~/.sandbox-env
gcloud run services update "shell-app-${DEV_NAME}-whitepapers" --region northamerica-northeast1 \
  --project "$(gcloud config get-value project 2>/dev/null)" --max-instances 1 --quiet >/dev/null && echo "    ✓ Pinned to one instance"
