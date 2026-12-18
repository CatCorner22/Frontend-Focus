// The command line of the taste reading (SPEC.md section 2.33; decision D83).
//   node plugin/fit/src/taste-cli.ts sample <default-look.json> <page.html> [<page.html> ...]
//     Reads 1 to 20 pages that a plain prompt built for one Brief and writes their fingerprints into a new default-look file. It never
//     overwrites a file: a sample is evidence, and a new sample gets a new name.
//   node plugin/fit/src/taste-cli.ts read [--run-scripts] [--default <default-look.json>] [--vision <folder of the Vision>] <build.html> <result folder>
//     Reads one build and writes `TASTE.md` and `taste.json` into the folder `taste` inside the result folder. With the Vision, a tell
//     that the Vision chose is marked as chosen, and the reading says where the three required texts first stand on a phone.
// Status 0: everything was read. Status 1: a part could not be read (the report says which). Status 2: the program refused, and it
// wrote nothing. The reading is advice: a found tell or a build near the default look does not change the status.
import { closeSync, constants, lstatSync, mkdirSync, openSync, readFileSync, readdirSync, rmSync, statSync, writeSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DEFAULT_LOOK_KIND, SAMPLES_MAX, compareToDefault, paletteDistance, readDefaultLook, safeFamily, tasteMarkdown, type DefaultLook, type Fingerprint } from './taste.ts';
import { readTaste } from './taste-read.ts';
import { FitError, READ_FILES, readDesignValues } from './vision.ts';

const USAGE = [
  'Usage: node plugin/fit/src/taste-cli.ts sample <default-look.json> <page.html> [<page.html> ...]',
  '       node plugin/fit/src/taste-cli.ts read [--run-scripts] [--default <default-look.json>] [--vision <folder of the Vision>] <build.html> <result folder>',
].join('\n');
const FOLDER = 'taste';
const OWN_FILE = /^(?:TASTE\.md|taste\.json)$/;
const FILE_MAX_BYTES = 5_000_000;

const isLink = (path: string): boolean => {
  try {
    return lstatSync(path).isSymbolicLink();
  } catch {
    return false;
  }
};
const exists = (path: string): boolean => {
  try {
    lstatSync(path);
    return true;
  } catch {
    return false;
  }
};

/** Writes a file and refuses a link at its place (O_NOFOLLOW), as the Fit check and the look do. With `fresh`, it also refuses a file that exists. */
function writeNoFollow(path: string, data: string, fresh = false): void {
  const flags = constants.O_WRONLY | constants.O_CREAT | constants.O_NOFOLLOW | (fresh ? constants.O_EXCL : constants.O_TRUNC);
  const fd = openSync(path, flags, 0o644);
  try {
    writeSync(fd, data);
  } finally {
    closeSync(fd);
  }
}

function readText(path: string, what: string): string {
  let text: string;
  try {
    // Only an ordinary file is read, measured where a link leads: a pipe or a device would make the program wait for ever or fill
    // the memory (review finding SEC3-03, the same defect as G-S09 of the Fit check).
    const stat = statSync(path);
    if (!stat.isFile()) throw new FitError(`Cannot read ${what}: it is not an ordinary file.`);
    if (stat.size > FILE_MAX_BYTES) throw new FitError(`${what} is larger than 5 megabytes: ${path}`);
    text = readFileSync(path, 'utf8');
  } catch (error) {
    if (error instanceof FitError) throw error;
    throw new FitError(`Cannot read ${what}: ${path}`);
  }
  return text;
}

const launch = (): { executablePath?: string } => (process.env['PW_CHROMIUM'] ? { executablePath: process.env['PW_CHROMIUM'] } : {});

async function sample(args: string[]): Promise<number> {
  const [out, ...pages] = args;
  if (!out || pages.length === 0) throw new FitError(USAGE);
  if (pages.length > SAMPLES_MAX) throw new FitError(`A default look holds at most ${String(SAMPLES_MAX)} pages.`);
  const target = resolve(out);
  if (exists(target)) throw new FitError('The default-look file already exists. The program does not overwrite a sample; name a new file. It wrote nothing.');
  const htmls = pages.map((page) => readText(resolve(page), 'a sample page'));
  const prints: Fingerprint[] = [];
  for (const [at, html] of htmls.entries()) {
    const read = await readTaste({ html, launch: launch() });
    if (!read.fingerprint) throw new FitError(`Sample page ${String(at + 1)} could not be read, and a default look with a page missing would mislead. The program wrote nothing.`);
    prints.push(read.fingerprint);
  }
  const look: DefaultLook = { kind: DEFAULT_LOOK_KIND, version: 1, made: new Date().toISOString().slice(0, 10), pages: prints };
  writeNoFollow(target, `${JSON.stringify(look)}\n`, true);
  let spread = 0;
  for (let i = 0; i < prints.length; i++) for (let j = i + 1; j < prints.length; j++) spread = Math.max(spread, paletteDistance((prints[i] as Fingerprint).palette, (prints[j] as Fingerprint).palette));
  const note = prints.length < 3 ? ' Fewer than 3 pages: nobody can tell from this whether the model keeps to one look.' : ` The samples stand up to ${spread.toFixed(1)} RGB units apart in palette.`;
  process.stdout.write(`${String(prints.length)} pages sampled into ${target}.${note}\n`);
  return 0;
}

async function read(args: string[]): Promise<number> {
  const rest: string[] = [];
  let runScripts = false;
  let defaultPath: string | undefined;
  let visionPath: string | undefined;
  for (let at = 0; at < args.length; at++) {
    const arg = args[at] ?? '';
    if (arg === '--run-scripts') runScripts = true;
    else if (arg === '--vision') {
      visionPath = args[++at];
      if (!visionPath) throw new FitError(USAGE);
    }
    else if (arg === '--default') {
      defaultPath = args[++at];
      if (!defaultPath) throw new FitError(USAGE);
    } else rest.push(arg);
  }
  const [buildPath, outFolder] = rest;
  if (rest.length !== 2 || !buildPath || !outFolder) throw new FitError(USAGE);
  const target = join(resolve(outFolder), FOLDER);
  if (isLink(resolve(outFolder)) || isLink(target)) throw new FitError('The result folder, or its folder "taste", is a link. The program does not write through a link, and it wrote nothing.');
  const look = defaultPath === undefined ? null : readDefaultLook(readText(resolve(defaultPath), 'the default-look file'));
  let vision: { choices: { typefaces: ReadonlySet<string>; colors: ReadonlySet<string> }; mockup: string } | undefined;
  if (visionPath !== undefined) {
    const files: Record<string, string> = {};
    for (const name of new Set([...READ_FILES, 'mockup.html'])) {
      try {
        files[name] = readText(join(resolve(visionPath), name), `the Vision's file ${name}`);
      } catch {
        // A missing file is named by the check of the Vision below.
      }
    }
    // The same check of the Vision as the Fit check: the files must be there and belong together.
    const design = readDesignValues(files);
    const mockup = files['mockup.html'];
    if (mockup === undefined) throw new FitError('The folder has no file "mockup.html".');
    vision = { choices: { typefaces: design.typefaces, colors: design.colors }, mockup };
  }
  const html = readText(resolve(buildPath), 'the build');
  // A report of an earlier build would look current after a refusal; the program's own files go first.
  let earlier: string[] = [];
  try {
    earlier = readdirSync(target);
  } catch {
    // The folder does not exist yet.
  }
  for (const name of earlier) if (OWN_FILE.test(name)) rmSync(join(target, name), { force: true });
  const result = await readTaste({ html, launch: launch(), runScripts, ...(vision ? { vision } : {}) });
  const failures = [...result.failures];
  let comparison = null;
  if (look !== null) {
    if (result.fingerprint) comparison = compareToDefault(result.fingerprint, look);
    else failures.push('The distance from the default look was not measured, because the picture was not read.');
  }
  const family = result.signals ? safeFamily(result.fingerprint?.family ?? null) : null;
  const report = { tells: result.tells, family, comparison, failures, sha256: result.sha256, firstScreen: result.firstScreen };
  mkdirSync(target, { recursive: true });
  if (isLink(target)) throw new FitError('The folder "taste" in the result folder is a link. The program does not write through a link, and it wrote nothing.');
  // taste.json holds what TASTE.md holds: fixed words, counts, and numbers. No text that the page chose.
  writeNoFollow(join(target, 'taste.json'), `${JSON.stringify({ kind: 'frontend-focus-taste', version: 1, ...report, stopped: result.stopped }, null, 2)}\n`);
  writeNoFollow(join(target, 'TASTE.md'), tasteMarkdown(report));
  const found = result.tells.filter((t) => t.found).length;
  const distance = comparison === null ? '' : comparison.near ? ' Near the default look.' : ' Away from the default look.';
  process.stdout.write(`${String(found)} of ${String(result.tells.length)} tells found.${distance}${failures.length > 0 ? ` ${String(failures.length)} parts not read.` : ''} Read first: ${join(target, 'TASTE.md')}\n`);
  return failures.length > 0 ? 1 : 0;
}

async function main(args: string[]): Promise<number> {
  const [mode, ...rest] = args;
  if (mode === 'sample') return sample(rest);
  if (mode === 'read') return read(rest);
  throw new FitError(USAGE);
}

main(process.argv.slice(2)).then(
  (status) => process.exit(status),
  (error: unknown) => {
    process.stderr.write(`${error instanceof FitError ? error.message : `The taste reading stopped: ${error instanceof Error ? error.message : String(error)}`}\n`);
    process.exit(2);
  },
);
