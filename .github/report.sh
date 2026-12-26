#!/bin/bash
# Кладёт результаты проверки в отдельную ветку report-<имя>:  bash .github/report.sh папка имя
cd "$1" || exit 1
if ls *.png >/dev/null 2>&1; then
  if command -v sips >/dev/null; then
    for f in *.png; do sips -s format jpeg -s formatOptions 80 --resampleHeightWidthMax 1600 "$f" --out "${f%.png}.jpg" >/dev/null 2>&1 && rm "$f"; done
  else
    command -v mogrify >/dev/null || { sudo apt-get update -qq; sudo apt-get install -y -qq imagemagick >/dev/null; }
    mogrify -format jpg -quality 80 -resize '1600x1600>' ./*.png && rm ./*.png
  fi
fi
rm -rf .git; git init -q -b "report-$2"
git config user.name 'github-actions[bot]'; git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
git add -A; git commit -q -m "Результаты проверки: $2"
for _ in 1 2 3; do git push -q -f "https://x-access-token:$GITHUB_TOKEN@github.com/$GITHUB_REPOSITORY" "report-$2" && exit 0; sleep 5; done
exit 1
