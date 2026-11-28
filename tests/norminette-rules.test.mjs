import { Linter } from 'eslint';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import eslint_config from '../tools/norminette/eslint.config.mjs';

function lint(source, filename = 'src/example.mjs', extra_config = []) {
  const linter = new Linter();
  const messages = linter.verify(source, [...eslint_config, ...extra_config], {
    filename,
  });
  return messages.map((message) => message.ruleId ?? message.message);
}

function check_naming() {
  const good = [
    "import { readFile as read_file, createWriteStream } from 'node:fs';",
    'class BotClient { constructor() {} async handle_message({ messageId: message_id }) {} }',
    'function process_message(...input_items) { let result_value; return result_value; }',
    'const AnotherClient = class Bot extends BotClient { *[Symbol.iterator]() {} toJSON() {} };',
  ].join('\n');
  const bad = [
    'class bot_client { handleMessage() {} }',
    'function badName({ badBinding }, badParam) { const badValue = 1; target.customMethod = () => {}; }',
  ].join('\n');
  const violations = Array(7).fill('norminette/naming');
  assert.deepEqual(lint(good), []);
  assert.deepEqual(lint(bad), violations);
}

function check_length() {
  const forty_lines =
    'const callback = async () => {\n' + '\n'.repeat(38) + '};';
  const forty_one_lines = forty_lines.replace('\n', '\n\n');
  const long_method =
    'class Bot {\n    async\n    start() {\n' + '\n'.repeat(39) + '}}';
  assert.deepEqual(lint(forty_lines), []);
  assert.deepEqual(lint(forty_one_lines), ['norminette/function-length']);
  assert.deepEqual(lint(long_method), ['norminette/function-length']);
}

function check_local_declarations() {
  const good =
    'function run(items) { "use strict"; const first = 1; for (const item of items) {} }';
  const bad =
    'function run(items) { work(); const first = 1; if (items) { const next = 2; } }';
  assert.deepEqual(lint(good), []);
  assert.deepEqual(lint(bad), Array(2).fill('norminette/local-declarations'));
}

function check_loops() {
  const good =
    'function run() { while (true) { for (;;) { do { keep(() => { while (true) {} }); } while (true); } } }';
  const bad =
    'async function run(items) { while (true) { for (;;) { for await (const item of items) { while (true) {} } } } }';
  assert.deepEqual(lint(good), []);
  assert.deepEqual(lint(bad), ['norminette/loop-depth']);
}

function check_top_level() {
  const good = 'const config = { supported: [1, 2] }; export { config };';
  const bad =
    'const result = start(); start(); class Bot { static state = create_state(); }';
  const dynamic_binding =
    'const { [get_key()]: key, item = get_value() } = {};';
  const commonjs =
    "const { readFile } = require('node:fs'); module.exports = { readFile };";
  const executable_key = 'exports[get_key()] = 1;';
  assert.deepEqual(lint(good), []);
  assert.deepEqual(lint(commonjs, 'src/example.cjs'), []);
  assert.deepEqual(lint(executable_key, 'src/example.cjs'), [
    'norminette/top-level',
  ]);
  assert.deepEqual(lint(bad), Array(3).fill('norminette/top-level'));
  assert.deepEqual(lint(dynamic_binding), ['norminette/top-level']);
}

function check_comments() {
  const good =
    '// Processing function.\nfunction run() {}\n/** Setting. */\nconst config = {};';
  const bad = 'function run(/* inside */) {} // trailing comment';
  const nested = 'function run() { return () => { /* inside */ }; }';
  assert.deepEqual(lint(good), []);
  assert.deepEqual(lint(bad), Array(2).fill('norminette/comments'));
  assert.deepEqual(lint(nested), ['norminette/comments']);
}

function register_tests() {
  test(
    'Checks local names and preserves required import identifiers',
    check_naming,
  );
  test('Counts physical lines in callbacks and methods', check_length);
  test('Checks local declaration placement', check_local_declarations);
  test('Measures loop depth within each function', check_loops);
  test('Detects executable logic outside functions', check_top_level);
  test('Detects internal and trailing comments', check_comments);
}

register_tests();
