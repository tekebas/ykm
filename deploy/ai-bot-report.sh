#!/bin/sh
# Yapay zekâ botları HTML mi Markdown mı okuyor? nginx'in /var/log/ykm/bots.log kaydından özet (nginx-domain.conf).
# Kullanım: sh ai-bot-report.sh [BAŞLANGIÇ YYYY-AA-GG]     Başka dosya: BOT_LOG=/yol sh ai-bot-report.sh
# Bot adları User-Agent beyanıdır, sahtesi olabilir. Yalnız 200/304 yanıtlar sayılır.
set -eu
LOG="${BOT_LOG:-/var/log/ykm/bots.log}"
[ -r "$LOG" ] || { echo "Kayıt okunamıyor: $LOG" >&2; exit 1; }
awk -F '\t' -v since="${1:-}" '
  substr($1, 1, 10) < since || ($2 != 200 && $2 != 304) { next }
  {
    bot = $3 != "" ? $3 : "diger (" substr($6, 1, 40) ")"
    if ($5 ~ /\.md$/) { kind = "md"; pages[$5]++ }
    else if ($4 != "" && $5 ~ /\/$/) { kind = "accept"; pages[$5 " (Accept)"]++ }
    else if ($5 ~ /llms(-full)?\.txt$/) kind = "llms"
    else if ($5 ~ /\/$/) kind = "html"
    else next
    n[bot, kind]++; bots[bot] = 1
    if (first == "") first = substr($1, 1, 10)
    last = substr($1, 1, 10)
  }
  END {
    if (first == "") { print "Bu aralıkta kayıt yok."; exit }
    printf "%s - %s\n\n%-44s %8s %8s %10s %8s\n", first, last, "Bot", "HTML", ".md", "Accept md", "llms.txt"
    for (b in bots) printf "%-44s %8d %8d %10d %8d\n", b, n[b, "html"], n[b, "md"], n[b, "accept"], n[b, "llms"]
    print "\nMarkdown olarak okunan sayfalar:"
    for (p in pages) printf "%6d  %s\n", pages[p], p | "sort -rn | head -20"
  }' "$LOG"
