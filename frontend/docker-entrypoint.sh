#!/bin/sh
set -eu
envsubst '${API_BASE_URL} ${POWER_BI_EMBED_URL}' < /usr/share/nginx/html/config.template.js > /usr/share/nginx/html/config.js
exec nginx -g 'daemon off;'
