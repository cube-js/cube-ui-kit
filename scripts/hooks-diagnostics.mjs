#!/usr/bin/env node
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { ESLint } from 'eslint';

import { runtimePatterns, strictHooksConfig } from '../eslint.hooks.config.mjs';

import { usesEffectEvent } from './hooks-policy.mjs';

const root = resolve(import.meta.dirname, '..');
const require = createRequire(import.meta.url);
const baselinePath = resolve(root, 'scripts/hooks-baseline.json');
// The Form surface: the form system, the field components built on it, the
// field parts they render, and the helpers only they use. A component whose
// source calls a field hook joins by itself, so a new input needs no edit here.
// A call, with or without type arguments (`wrapWithField<Props>(`).
const FIELD_HOOK_CALL =
  /\b(?:useFieldProps|useFormProps|wrapWithField|withFieldChrome)(?:<[^()]*>)?\(/;
const FIELD_PARTS = [
  'ColorPanel',
  'ColorSwatch',
  'FieldWrapper',
  'Input',
  'Label',
  'ListBoxPopover',
  'TriggerActions',
  'ValidationIndicator',
];
const FORM_FILES = [
  'src/components/Dialog/DialogForm.tsx',
  'src/components/Dialog/ModernDialogForm.tsx',
  'src/hooks/use-validation-props.ts',
  'src/providers/ColorPopoverContext.ts',
  'src/types/form.ts',
  'src/utils/color/channels.ts',
  'src/utils/color/color.ts',
  'src/utils/field-chrome.ts',
  'src/utils/field-layout.ts',
  'src/utils/legacy-tooltip.ts',
  'src/utils/option-origin-press.ts',
  'src/utils/popover-width.ts',
  'src/utils/resolve-validation-props.ts',
  'src/utils/search-text-services.ts',
  'src/utils/wrap-with-field.tsx',
];
const SPEC = /\.(?:test|test-d|stories|fixture)\.tsx?$/;

function callsFieldHook(component) {
  const dir = resolve(root, 'src/components', component);

  return readdirSync(dir, { recursive: true, encoding: 'utf8' }).some(
    (file) =>
      /\.tsx?$/.test(file) &&
      !SPEC.test(file) &&
      FIELD_HOOK_CALL.test(readFileSync(resolve(dir, file), 'utf8')),
  );
}

const formComponents = new Set([
  ...FIELD_PARTS,
  ...readdirSync(resolve(root, 'src/components'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && callsFieldHook(entry.name))
    .map((entry) => entry.name),
]);
const formPatterns = [
  ...[...formComponents].map(
    (name) => `src/components/${name}/**/*.{ts,tsx}`,
  ),
  ...FORM_FILES,
];

export function isFormFile(file) {
  const component = /^src\/components\/([A-Z]\w*)\//.exec(file)?.[1];

  return formComponents.has(component) || FORM_FILES.includes(file);
}

export function aggregate(messages) {
  const files = {};
  const totals = {};
  for (const { file, rule } of messages) {
    files[file] ??= {};
    files[file][rule] = (files[file][rule] ?? 0) + 1;
    totals[rule] = (totals[rule] ?? 0) + 1;
  }
  const sorted = (object) =>
    Object.fromEntries(
      Object.entries(object).sort(([a], [b]) => a.localeCompare(b)),
    );
  return {
    files: sorted(
      Object.fromEntries(
        Object.entries(files).map(([file, rules]) => [file, sorted(rules)]),
      ),
    ),
    totals: sorted(totals),
  };
}

export function regressions(current, baseline) {
  const grown = [];
  for (const [file, rules] of Object.entries(current.files)) {
    for (const [rule, after] of Object.entries(rules)) {
      const before = baseline.files[file]?.[rule] ?? 0;
      if (after > before)
        grown.push(`${file} [${rule}]: ${before} -> ${after}`);
    }
  }
  return grown;
}

export function checkBaseline(current, baseline) {
  if (!baseline)
    throw new Error('Missing Hooks baseline; restore the reviewed baseline.');
  const grown = regressions(current, baseline);
  if (grown.length)
    throw new Error(`New Hooks diagnostics:\n${grown.join('\n')}`);
}

export function validateScan(results) {
  if (!results.length)
    throw new Error('Hooks scan is empty; check runtime source patterns.');
  for (const result of results) {
    for (const message of result.messages) {
      if (
        message.fatal ||
        message.severity === 2 ||
        !message.ruleId ||
        !message.ruleId.startsWith('react-hooks/')
      )
        throw new Error(
          `${result.filePath}:${message.line ?? 0}: ${message.message}`,
        );
    }
  }
}

export async function lintRuntime({
  cwd = root,
  patterns = runtimePatterns,
} = {}) {
  const eslint = new ESLint({
    cwd,
    overrideConfigFile: resolve(root, 'eslint.hooks.config.mjs'),
  });
  const results = await eslint.lintFiles(patterns);
  validateScan(results);
  const strict = new ESLint({
    cwd,
    overrideConfigFile: true,
    overrideConfig: strictHooksConfig,
    allowInlineConfig: false,
  });
  const adopters = results.filter((result) =>
    usesEffectEvent(readFileSync(result.filePath, 'utf8')),
  );
  if (adopters.length) {
    const strictResults = await strict.lintFiles(
      adopters.map((result) => result.filePath),
    );
    const failures = strictResults.flatMap((result) =>
      result.messages.map(
        (message) =>
          `${relative(cwd, result.filePath)}:${message.line ?? 0} [${message.ruleId ?? 'parse-error'}] ${message.message}`,
      ),
    );
    if (failures.length)
      throw new Error(
        `Strict Effect Event lint failed:\n${failures.join('\n')}`,
      );
  }
  return results;
}

export async function runDiagnostics({ formOnly = false } = {}) {
  const args = new Set(process.argv.slice(2));
  const results = await lintRuntime({
    patterns: formOnly ? formPatterns : runtimePatterns,
  });
  validateScan(results);
  const messages = results.flatMap((result) =>
    result.messages.map((message) => ({
      file: relative(root, result.filePath).replaceAll('\\', '/'),
      line: message.line,
      rule: message.ruleId,
      message: message.message,
    })),
  );
  const report = {
    tooling: Object.fromEntries(
      ['eslint', 'eslint-plugin-react-hooks', '@typescript-eslint/parser'].map(
        (name) => [name, require(`${name}/package.json`).version],
      ),
    ),
    filesLinted: results.length,
    ...aggregate(messages),
  };
  let baseline;
  try {
    baseline = JSON.parse(readFileSync(baselinePath, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  if (baseline && formOnly) {
    const messages = Object.entries(baseline.files)
      .filter(([file]) => isFormFile(file))
      .flatMap(([file, rules]) =>
        Object.entries(rules).flatMap(([rule, count]) =>
          Array.from({ length: count }, () => ({ file, rule })),
        ),
      );
    baseline = { ...baseline, ...aggregate(messages) };
  }
  if (args.has('--check') || args.has('--update'))
    checkBaseline(report, baseline);
  if (args.has('--update')) {
    if (formOnly)
      throw new Error(
        'Update the canonical baseline with diagnostics:hooks --update.',
      );
    const prettier = await import('prettier');
    writeFileSync(
      baselinePath,
      await prettier.format(JSON.stringify(report), {
        ...(await prettier.resolveConfig(baselinePath)),
        filepath: baselinePath,
      }),
    );
  }
  if (args.has('--json'))
    console.log(JSON.stringify({ ...report, messages }, null, 2));
  else {
    console.log(
      `${formOnly ? 'Form surface' : 'Runtime source'}: ${report.filesLinted} files, ${messages.length} Hooks diagnostics.`,
    );
    for (const [rule, count] of Object.entries(report.totals))
      console.log(
        `${rule}: ${count} (baseline ${baseline?.totals[rule] ?? 'new'})`,
      );
    if (args.has('--verbose'))
      for (const message of messages)
        console.log(
          `${message.file}:${message.line} [${message.rule}] ${message.message}`,
        );
    if (args.has('--check'))
      console.log('No new diagnostics; strict Effect Event lint passed.');
    if (args.has('--update')) console.log('Canonical Hooks baseline updated.');
  }
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === resolve(process.argv[1])
)
  await runDiagnostics();
