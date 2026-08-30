#!/usr/bin/env node
/**
 * Проверка установки веб-комплекта.
 *
 * Печатает отчёт и кладёт рядом otchet-ustanovki.md — его можно просто
 * отправить куратору. Ничего не устанавливает, никуда не ходит по сети,
 * платных вызовов не делает.
 *
 * Запуск:  node self-check.mjs
 *          node self-check.mjs --project <путь>   если комплект лежит не в корне проекта
 */

import { existsSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT_DIR = dirname(fileURLToPath(import.meta.url));
const CLAUDE_HOME = join(homedir(), '.claude');

/**
 * Папка проекта, где ищем необязательный CLAUDE.md.
 *
 * По умолчанию — папка над комплектом: так лежит у студента, который
 * склонировал набор в корень своей рабочей папки. Любая другая раскладка
 * (например, комплект внутри `projects/`) даёт неверную догадку, поэтому
 * путь можно задать явно: `node self-check.mjs --project <путь к вашей папке>`.
 */
function resolveProjectDir() {
  const i = process.argv.indexOf('--project');
  if (i !== -1 && process.argv[i + 1]) return resolve(process.argv[i + 1]);
  return join(KIT_DIR, '..');
}
const WORK_DIR = resolveProjectDir();

/** Скиллы, которые ставит webkit-setup. Имя → блок установки, чтобы подсказать, что перезапустить. */
const EXPECTED_SKILLS = {
  'ui-ux-pro-max': 'блок 1',
  'design-taste-frontend': 'блок 1',
  'high-end-visual-design': 'блок 1',
  'redesign-existing-projects': 'блок 1',
  'imagegen-frontend-web': 'блок 1',
  'image-to-code': 'блок 1',
  impeccable: 'блок 1',
  accessibility: 'блок 2',
  'browser-qa': 'блок 2',
  'design-system': 'блок 2',
  'frontend-patterns': 'блок 2',
  'make-interfaces-feel-better': 'блок 2',
  'motion-ui': 'блок 2',
  'react-patterns': 'блок 2',
  'react-performance': 'блок 2',
  'web-design-guidelines': 'блок 3',
  copywriting: 'блок 4',
  cro: 'блок 4',
  offers: 'блок 4',
  'seo-audit': 'блок 4',
  'diagram-design': 'блок 5',
};

/**
 * Наш слой. Роутер ставится в ОБЩУЮ папку скиллов и носит планку качества,
 * канон и токены внутри себя — поэтому работает в любом проекте.
 *
 * Команды /landing-audit и /landing-fix здесь намеренно не проверяются —
 * они принадлежат отдельному комплекту аудита и ставятся своим установщиком.
 */
const ROUTER = join(CLAUDE_HOME, 'skills', 'web-design-router');
const OUR_LAYER = [
  { path: join(ROUTER, 'SKILL.md'), label: 'роутер задач web-design-router' },
  { path: join(ROUTER, 'knowledge', 'LANDING-QUALITY-BAR.md'), label: 'планка качества (внутри роутера)' },
  { path: join(ROUTER, 'knowledge', 'AUDIT-CANON.md'), label: 'канон аудита (внутри роутера)' },
  { path: join(ROUTER, 'knowledge', 'tokens', 'colors.css'), label: 'дизайн-токены (внутри роутера)' },
];

/** Необязательное: правила конкретного проекта. Отсутствие — не ошибка. */
const OPTIONAL_LAYER = [
  { path: join(WORK_DIR, 'CLAUDE.md'), label: 'CLAUDE.md — правила этой папки' },
];

const lines = [];
const say = (s = '') => { lines.push(s); console.log(s); };

function version(cmd, args = ['--version']) {
  try {
    return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], shell: process.platform === 'win32' })
      .trim().split('\n')[0];
  } catch {
    return null;
  }
}

/**
 * Ищем скиллы в обоих местах: глобальном (`skills add -g`) и проектном.
 * Проектный тоже засчитываем — скилл работает и оттуда.
 */
function installedSkills() {
  const found = new Set();
  for (const dir of [join(CLAUDE_HOME, 'skills'), join(WORK_DIR, '.claude', 'skills')]) {
    if (!existsSync(dir)) continue;
    try {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        if (e.isDirectory()) found.add(e.name);
      }
    } catch {
      // папка есть, но недоступна — считаем, что скиллов в ней нет
    }
  }
  return found;
}

/** Плагин frontend-design ставится через маркетплейс, а не через skills add. */
function frontendDesignPlugin() {
  const settings = join(CLAUDE_HOME, 'settings.json');
  if (!existsSync(settings)) return false;
  try {
    const raw = JSON.parse(readFileSync(settings, 'utf8'));
    return Object.keys(raw.enabledPlugins ?? {}).some((k) => k.startsWith('frontend-design@'));
  } catch {
    return false;
  }
}

const problems = [];

say('# Отчёт об установке веб-комплекта');
say('');
say(`Дата: ${new Date().toLocaleString('ru-RU')}`);
say(`Папка комплекта: ${KIT_DIR}`);
say(`Папка проекта:   ${WORK_DIR}`);
say('');

say('## Окружение');
say('');
// Версию Node берём у самих себя: мы уже запущены в нём, внешний вызов
// на Windows спотыкается о пробелы в пути к Program Files.
const node = process.version;
const nodeMajor = Number(node.replace(/^v/, '').split('.')[0]);
say(`- Node.js: ${node}${nodeMajor < 20 ? '  ← нужна 20 или новее' : ''}`);
if (nodeMajor < 20) problems.push('Node.js старее 20 — часть инструментов не запустится.');

for (const [cmd, label] of [['git', 'Git'], ['npx', 'npx']]) {
  const v = version(cmd);
  say(`- ${label}: ${v ?? 'НЕ НАЙДЕН'}`);
  if (!v) problems.push(`${label} не найден — установщик скиллов работать не будет.`);
}
say('');

say('## Скиллы');
say('');
const have = installedSkills();
const missing = [];
for (const [name, block] of Object.entries(EXPECTED_SKILLS)) {
  const ok = have.has(name);
  if (!ok) missing.push(`${name} (${block})`);
  say(`- ${ok ? '✓' : '✗'} ${name}`);
}
say('');
if (missing.length) {
  problems.push(`Не установлено скиллов: ${missing.length}. Повторить: ${[...new Set(missing.map((m) => m.match(/\((.+)\)/)[1]))].join(', ')}.`);
  say(`Отсутствуют: ${missing.join(', ')}`);
  say('');
}

say('## Плагин Anthropic');
say('');
const plugin = frontendDesignPlugin();
say(`- ${plugin ? '✓' : '✗'} frontend-design`);
if (!plugin) problems.push('Плагин frontend-design не подключён: /plugin marketplace add anthropics/claude-plugins-official, затем /plugin install frontend-design@claude-plugins-official');
say('');

say('## Наш слой');
say('');
for (const item of OUR_LAYER) {
  const ok = existsSync(item.path);
  if (!ok) problems.push(`Не на месте: ${item.label} (${item.path})`);
  say(`- ${ok ? '✓' : '✗'} ${item.label}`);
}
say('');
say('Роутер стоит в общей папке скиллов — работает во всех ваших проектах,');
say('ставить второй раз для нового проекта не нужно.');
say('');

say('## Необязательное');
say('');
for (const item of OPTIONAL_LAYER) {
  say(`- ${existsSync(item.path) ? '✓' : '—'} ${item.label}`);
}
say('');
say('Правила проекта не обязательны: роутер работает и без них.');
say('');

say('## Итог');
say('');
if (problems.length === 0) {
  say('Всё на месте.');
  say('');
  say('Но зелёный отчёт — это ещё не приёмка. Приёмка — собранная hero-секция');
  say('по планке качества, открытая в браузере. Пока вы не увидели её глазами,');
  say('установка не проверена.');
} else {
  say(`Проблем: ${problems.length}`);
  say('');
  for (const p of problems) say(`- ${p}`);
  say('');
  say('Если скиллы установлены, но здесь помечены крестиком — скорее всего,');
  say('не был перезапущен Claude Code. Скиллы читаются один раз при старте.');
}
say('');

const out = join(KIT_DIR, 'otchet-ustanovki.md');
writeFileSync(out, lines.join('\n'), 'utf8');
console.log(`\nОтчёт сохранён: ${out}`);
console.log('Его можно отправить куратору — ключей и личных данных в нём нет.');

process.exit(problems.length ? 1 : 0);
