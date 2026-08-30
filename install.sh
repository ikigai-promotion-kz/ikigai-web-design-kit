#!/usr/bin/env bash
# Раскладывает наш слой комплекта.
#
# Роутер задач вместе с планкой качества и токенами ставится в ОБЩУЮ папку
# скиллов (~/.claude/skills) — так он работает во всех ваших проектах, а не
# только в текущем. Ставить второй раз для нового проекта не нужно.
#
# CLAUDE.md — единственное, что относится к конкретной папке, и он
# необязателен: роутер работает и без него.
#
# Ничего не перезаписывает молча. Запускать можно сколько угодно раз.
#
#   bash install.sh              # роутер глобально + CLAUDE.md в папку над комплектом
#   bash install.sh --project /путь/к/папке   # CLAUDE.md в другую папку
#   bash install.sh --no-claude-md            # только роутер, без правил проекта
#   bash install.sh --force                   # перезаписать существующее

set -euo pipefail

KIT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$KIT_DIR/.." && pwd)"
SKILLS_DIR="${HOME}/.claude/skills"
FORCE=0
WITH_CLAUDE_MD=1

while [[ $# -gt 0 ]]; do
  case "$1" in
    --project)      PROJECT_DIR="$(cd "$2" && pwd)"; shift 2 ;;
    --no-claude-md) WITH_CLAUDE_MD=0; shift ;;
    --force)        FORCE=1; shift ;;
    *) echo "Неизвестный параметр: $1" >&2; exit 2 ;;
  esac
done

echo "Комплект:        $KIT_DIR"
echo "Общие скиллы:    $SKILLS_DIR"
[ "$WITH_CLAUDE_MD" -eq 1 ] && echo "Правила проекта: $PROJECT_DIR"
echo

mkdir -p "$SKILLS_DIR"

placed=0
skipped=0

place() {
  local src="$1" dst="$2" label="$3"
  if [[ -e "$dst" && $FORCE -eq 0 ]]; then
    echo "  = $label — уже есть, оставляю ваш"
    skipped=$((skipped + 1))
    return
  fi
  rm -rf "$dst"
  cp -R "$src" "$dst"
  echo "  + $label"
  placed=$((placed + 1))
}

echo "Роутер задач (работает во всех проектах):"
place "$KIT_DIR/plugins/web-design-kit/skills/web-design-router" \
      "$SKILLS_DIR/web-design-router" \
      "web-design-router — вместе с планкой качества, каноном аудита и токенами"

if [ "$WITH_CLAUDE_MD" -eq 1 ]; then
  echo "Правила проекта (необязательно, но полезно):"
  place "$KIT_DIR/CLAUDE.md.template" "$PROJECT_DIR/CLAUDE.md" "CLAUDE.md"
fi

echo
echo "Разложено: $placed, оставлено без изменений: $skipped"
echo
echo "Дальше — два шага, которые скрипт сделать не может:"
echo "  1. Поставить внешние скиллы: команды в УСТАНОВКА.md, шаг 2"
echo "  2. Перезапустить Claude Code — скиллы читаются один раз при старте"
echo
echo "Проверить: node self-check.mjs"
echo
echo "Проверять готовую страницу умеет отдельный комплект аудита"
echo "(команды /landing-audit и /landing-fix) — он ставится своим установщиком."
