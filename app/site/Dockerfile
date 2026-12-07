# Internal preview of the site on Cloud Run (npm run studio:publish).
# Runs the same build steps as .github/workflows/deploy-pages.yml, inside the
# image, so the local working tree is never rewritten, then serves the result
# with the edit-server. With a .studio.json in the build context (gitignored:
# editor allow-list + database URL) the allow-listed editors can edit papers in
# the browser; without one the preview is read-only.
FROM node:22-alpine
WORKDIR /site
COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY . .
ENV BASE_URL=https://thevelocitywhitepapers.com
RUN node scripts/build-index.mjs \
 && node scripts/build-gallery.mjs \
 && node scripts/build-bundle.mjs --replace \
 && node scripts/build-sitemap.mjs --base "$BASE_URL" \
 && node scripts/prerender.mjs --base "$BASE_URL"
ENV VW_HOST=0.0.0.0 VW_EDIT=1
EXPOSE 8080
CMD ["node", "scripts/edit-server.mjs"]
