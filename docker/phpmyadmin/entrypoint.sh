#!/bin/bash
set -euo pipefail

: "${BASIC_AUTH_USER:?BASIC_AUTH_USER must be set}"
: "${BASIC_AUTH_PASSWORD:?BASIC_AUTH_PASSWORD must be set}"

htpasswd -cb /etc/apache2/.htpasswd "$BASIC_AUTH_USER" "$BASIC_AUTH_PASSWORD"

# Hand off to the base phpmyadmin image's own entrypoint, which generates
# config.inc.php from PMA_HOST/etc and then execs "$@" itself.
exec /docker-entrypoint.sh "$@"
