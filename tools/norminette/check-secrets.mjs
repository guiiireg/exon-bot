import { execFileSync as exec_file_sync } from 'node:child_process';
import {
  lstatSync as lstat_sync,
  readFileSync as read_file_sync,
} from 'node:fs';
import { basename, resolve } from 'node:path';

const javascript_extension = /\.[cm]?js$/;
const discord_token =
  /(?<![\w-])(?:(?<account>[\w-]{23,27})\.[\w-]{6}\.[\w-]{24,44}|mfa\.[\w-]{84})(?![\w-])/g;
const snowflake = /^\d{17,20}$/;

function run_git(arguments_list, directory) {
  const options = {
    cwd: directory,
    encoding: 'utf8',
    maxBuffer: Infinity,
    stdio: ['ignore', 'pipe', 'pipe'],
  };

  return exec_file_sync('git', arguments_list, options);
}

function get_index(directory) {
  const output = run_git(['ls-files', '--stage', '-z'], directory);
  const entries = [];
  let tab;
  let mode;
  let object_id;

  for (const entry of output.split('\0').filter(Boolean)) {
    tab = entry.indexOf('\t');
    [mode, object_id] = entry.slice(0, tab).split(' ');
    entries.push({ mode, object_id, path: entry.slice(tab + 1) });
  }
  return entries;
}

function contains_discord_token(source) {
  let account;

  for (const match of source.matchAll(discord_token)) {
    account = match.groups.account;
    if (
      !account ||
      snowflake.test(Buffer.from(account, 'base64url').toString('ascii'))
    )
      return true;
  }
  return false;
}

function report_token(source, path, location) {
  const safe_path = JSON.stringify(path.replace(discord_token, '[redacted]'));

  if (contains_discord_token(source)) {
    console.error(`Potential Discord token in ${safe_path} (${location}).`);
    process.exitCode = 1;
  }
}

function scan_index(entries, directory) {
  let source;

  for (const entry of entries) {
    if (entry.mode.startsWith('100') && javascript_extension.test(entry.path)) {
      source = run_git(['cat-file', 'blob', entry.object_id], directory);
      report_token(source, entry.path, 'index Git');
    }
  }
}

function is_regular_file(directory, path) {
  const segments = path.split('/');
  const filename = segments.pop();
  let parent = directory;

  for (const segment of segments) {
    parent = resolve(parent, segment);
    if (!lstat_sync(parent, { throwIfNoEntry: false })?.isDirectory())
      return false;
  }
  return lstat_sync(resolve(parent, filename), {
    throwIfNoEntry: false,
  })?.isFile();
}

function scan_working_tree(entries, directory) {
  const output = run_git(
    ['ls-files', '--others', '--exclude-standard', '-z'],
    directory,
  );
  const paths = new Set([
    ...entries.map((entry) => entry.path),
    ...output.split('\0'),
  ]);
  let source;

  for (const path of paths) {
    if (javascript_extension.test(path) && is_regular_file(directory, path)) {
      source = read_file_sync(resolve(directory, path), 'utf8');
      report_token(source, path, 'espace de travail');
    }
  }
}

function scan_repository() {
  const directory = run_git(['rev-parse', '--show-toplevel']).replace(
    /\n$/,
    '',
  );
  const entries = get_index(directory);

  if (entries.some((entry) => basename(entry.path) === '.env')) {
    console.error('A .env file is present in the Git index.');
    process.exitCode = 1;
    return;
  }
  scan_index(entries, directory);
  scan_working_tree(entries, directory);
}

export function check_secrets() {
  try {
    scan_repository();
  } catch {
    console.error(
      'The secret check could not read the Git repository or source files.',
    );
    process.exitCode = 1;
  }
}
