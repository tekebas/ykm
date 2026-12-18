#!/usr/bin/env bash
# PostToolUse hook: dosya düzenlemesinden sonra site kurallarını denetler; ihlal varsa Claude'a geri bildirir.
cd "${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel)}" || exit 0
out=$(bash scripts/check-site.sh 2>&1) && exit 0
echo "$out" | grep -A40 "✗" >&2
exit 2
