# Раскладывает наш слой комплекта.
#
# Роутер задач вместе с планкой качества и токенами ставится в ОБЩУЮ папку
# скиллов (~\.claude\skills) — так он работает во всех ваших проектах, а не
# только в текущем. Ставить второй раз для нового проекта не нужно.
#
# CLAUDE.md — единственное, что относится к конкретной папке, и он
# необязателен: роутер работает и без него.
#
# Ничего не перезаписывает молча. Запускать можно сколько угодно раз.
#
#   powershell -ExecutionPolicy Bypass -File install.ps1
#   powershell -ExecutionPolicy Bypass -File install.ps1 -Project C:\путь\к\папке
#   powershell -ExecutionPolicy Bypass -File install.ps1 -NoClaudeMd
#   powershell -ExecutionPolicy Bypass -File install.ps1 -Force

param(
    [string]$Project,
    [switch]$NoClaudeMd,
    [switch]$Force
)

$ErrorActionPreference = 'Stop'
$OutputEncoding = [System.Text.Encoding]::UTF8

$KitDir = $PSScriptRoot
$ProjectDir = if ($Project) { (Resolve-Path $Project).Path } else { (Resolve-Path (Join-Path $KitDir '..')).Path }
$SkillsDir = Join-Path $HOME '.claude\skills'

Write-Host "Комплект:        $KitDir"
Write-Host "Общие скиллы:    $SkillsDir"
if (-not $NoClaudeMd) { Write-Host "Правила проекта: $ProjectDir" }
Write-Host ""

New-Item -ItemType Directory -Force -Path $SkillsDir | Out-Null

$script:placed = 0
$script:skipped = 0
$script:ForceFlag = $Force.IsPresent

function Place-Item {
    param([string]$Source, [string]$Target, [string]$Label)

    if ((Test-Path $Target) -and (-not $script:ForceFlag)) {
        Write-Host "  = $Label — уже есть, оставляю ваш"
        $script:skipped++
        return
    }
    if (Test-Path $Target) { Remove-Item -Recurse -Force $Target }
    Copy-Item -Recurse -Force -Path $Source -Destination $Target
    Write-Host "  + $Label"
    $script:placed++
}

Write-Host "Роутер задач (работает во всех проектах):"
Place-Item -Source (Join-Path $KitDir 'plugins\web-design-kit\skills\web-design-router') `
           -Target (Join-Path $SkillsDir 'web-design-router') `
           -Label 'web-design-router — вместе с планкой качества, каноном аудита и токенами'

if (-not $NoClaudeMd) {
    Write-Host "Правила проекта (необязательно, но полезно):"
    Place-Item -Source (Join-Path $KitDir 'CLAUDE.md.template') `
               -Target (Join-Path $ProjectDir 'CLAUDE.md') `
               -Label 'CLAUDE.md'
}

Write-Host ""
Write-Host "Разложено: $script:placed, оставлено без изменений: $script:skipped"
Write-Host ""
Write-Host "Дальше — два шага, которые скрипт сделать не может:"
Write-Host "  1. Поставить внешние скиллы: команды в УСТАНОВКА.md, шаг 2"
Write-Host "  2. Перезапустить Claude Code — скиллы читаются один раз при старте"
Write-Host ""
Write-Host "Проверить: node self-check.mjs"
Write-Host ""
Write-Host "Проверять готовую страницу умеет отдельный комплект аудита"
Write-Host "(команды /landing-audit и /landing-fix) — он ставится своим установщиком."
