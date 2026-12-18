# The Fitter of Frontend Focus (a Claude Code plugin)

The Fitter is the second half of Frontend Focus. The Studio lets you choose a design and hands you a **Vision**: seven files (`VISION.md` and six more) that describe the design for an AI coding tool. The Fitter makes Claude build one page from a Vision, measure that page in a real browser, and repair it. The measurement is called the **Fit check**, and its report is the **receipt**.

## What you need, and why

1. **Node 22.18 or newer.** The Fit check is a program written in TypeScript, and Node from version 22.18 runs TypeScript directly. Check with `node --version`.
2. **Playwright 1.65 and its Chromium browser.** Playwright is the library that opens a real browser for the measurement. In this folder, run `npm install` once (it fetches Playwright), then `npx playwright install chromium` once (it fetches the browser, which is a large download). If the second command ends without an error, the browser is there.
3. **A Vision folder that comes from your own Studio.** The Fit check trusts the Vision folder as the statement of your design. Do not point it at a folder from someone else.

What can go wrong: if Node is older, the program stops with a syntax error at its first line. If the browser is missing, the program says "The Fit check stopped" and names the missing browser. On a machine whose Chromium is elsewhere, set the environment variable `PW_CHROMIUM` to its path.

## How to load the plugin

Start Claude Code with `claude --plugin-dir <path to this folder>`. Claude Code then shows six commands. It names a plugin's command with the plugin's name in front: `/frontend-focus-fitter:fit-build`, `/frontend-focus-fitter:fit-check`, `/frontend-focus-fitter:fit-repair`, `/frontend-focus-fitter:fit-look`, `/frontend-focus-fitter:fit-sample-default`, and `/frontend-focus-fitter:fit-critique`. (Nobody has yet run these commands in a Claude Code session; the folder passed Claude Code's own check of a plugin's form, `claude plugin validate`, with one remark: it has no install line for a marketplace.)

Claude Code asks you each time before it runs the program. That is intended: the commands pre-approve reading and writing files, not running programs.

## The commands

| Command | What it does |
|---|---|
| `fit-build <folder of the Vision> <output file>` | Claude reads the seven files, builds one page, writes down what it judged by eye, and runs the Fit check |
| `fit-check <build.html> <folder of the Vision> <result folder>` | The program measures the page and writes `RECEIPT.md` (for you) and `receipt.json` (for programs) into the result folder |
| `fit-repair <build.html> <folder of the Vision> <result folder>` | Claude repairs the smallest thing for each deviation and checks again, at most three rounds |
| `fit-look <build.html> <folder of the Vision> <result folder> [folder of font files]` | A second program (the look) draws the page and the Vision's Mockup at three window widths and saves the pictures and a report, `look/LOOK.md`, into the result folder; Claude reads them and says what differs. Use it after `fit-check`: the Fit check reads style values and never sees the page. The look is advice: nothing in it is a deviation, and it changes no status |
| `fit-sample-default <file of the Brief> <folder for the samples> [3 to 5]` | Claude starts separate helpers (it asks you first) that each build a page from the Brief with a plain prompt and no Vision; a third program (the taste reading) records what those pages share in `default-look.json`. The default look of a model moves from release to release, and a model cannot describe its own, so it is sampled |
| `fit-critique <build.html> <folder of the Vision> <result folder> [default-look.json]` | The taste reading counts ten tells of the long-standing default look (a default typeface, the stock purple, a glass blur, three equal cards, and others) and, with a default-look file, measures how far the build's colors stand from the sampled pages; it writes `taste/TASTE.md`. Claude then reads the look's pictures and critiques the page against `fit/taste/RUBRIC.md`, keeping apart what the program measured and what Claude judged. With the Vision, the reading marks tells that the Vision chose and says where the business name, the headline, and the primary action first stand on a phone. The taste reading is advice: it changes no status |

An example: `/frontend-focus-fitter:fit-check build/index.html vision/ result/`, then open `result/RECEIPT.md`.

## What the program's status means, and what you do

| Status | Meaning | What you do |
|---|---|---|
| 0 | No deviation in the measures that count. The contrast of some texts may still be unread; the program's one line and the receipt say how many | Read "Still needs a person" in the receipt, and look at the page |
| 1 | At least one deviation, or something that the program could not measure | Read the deviation lines; repair by hand or with `fit-repair` |
| 2 | The program refused and wrote no receipt (a file is missing, the files do not belong together, the repair budget is spent) | Read its one line; it says why |

## The three repair rounds

A repair has a budget of three rounds. Claude counts the rounds and passes the number to the program; the program writes the number into the receipt and refuses a fourth. After round 3, if the page still deviates, the receipt says that the budget is spent. Then you decide: accept the page with the listed deviations, repair it by hand, or change the design in the Studio and write the Vision again.

## What the receipt says, and what it does not

The receipt keeps three things apart: what the program measured, what the model judged, and what still needs a person. It never says that a page is good, finished, or that it meets a standard.

- The program compares colors, typefaces, corner radii, contrast, the three required texts, the width, and requests to other sites with the Vision, at 375, 768, and 1280 pixels.
- The program checks only **a part** of some Floor requirements (for example, for requirement A2 it checks that every image has an `alt` attribute, not that the words fit the picture). The receipt lists that part for each requirement, by its id.
- The program reads the Floors in one wording, called an edition. A Vision from an older Studio may word a requirement differently; the program then checks none of the Floors and says so. Write the Vision again from the Studio.

## Two proposed checks (not part of the Fit check yet)

Two programs stand in `fit/src/` as proposals (decision D94). Neither changes the receipt, the status, or any Floor; nothing calls them yet. Each has browser or text tests in `fit/e2e/`.

| Program | What it does | Why it exists | What can go wrong |
|---|---|---|---|
| `explore.ts` (the explorer) | Uses the page the way a keyboard user would: presses Tab through every control, opens up to five disclosure or dialog triggers with Enter and closes them with Escape, then submits each form empty and again filled with valid values. It returns one line per check: holds or does not hold, with the counts | The Fit check reads style values and never uses the page. On 20 test pages (book "Frontend Everything", chapter 39f) the explorer ran 56 checks and caught 1 defect that the static checks missed: a form that marked no field invalid after an empty submit | It fills fields by their type and `autocomplete` token, so a field with neither gets a name; a form that needs a specific value can fail the valid submit although a person would pass it. It reads a confirmation by words ("thank", "received", "booked", "sent", "confirm"), so a confirmation in other words reads as missing. It judges no wording and replaces no person with a screen reader |
| `token-reuse.ts` (token reuse) | Counts, in the page's `<style>` elements, how many color declarations and how many spacing and type-size declarations use a design token (`var(--...)`) and how many use a literal value. The proposed rule holds at 90 percent or more for both | A build that types its own values drifts from the Vision a little at a time. On 18 builder pages, 73 to 97 percent of color declarations used tokens but only 0 to 22 percent of spacing and type sizes did; no page reached 90 percent for both | It reads text with patterns, not a full CSS parser; it skips `style=""` attributes and every rule whose selector contains `:root`. It counts a declaration, not how much of the page that declaration paints |

A third proposal needs no program: **one recorded Direction per build.** In the book's experiment 3, six builders given six different assigned Directions produced six distinct pages (near-match colors 0.46, against 0.79 to 0.89 when builders shared one prompt with examples), and a blind matcher paired each page with its Direction 6 of 6. Experiment 2 showed the opposite risk: an example written into repeated instructions becomes the default, and every builder copied it. The proposal: `fit-build` names the Direction that the owner picked, from the Vision, and repeated instructions carry no single worked example. The owner decides whether to adopt it.

## Running the program without Claude Code

`node fit/src/cli.ts [--run-scripts] [--with-folder] [--round <0 to 3>] [--judged <file>] <build.html> <folder of the Vision> <result folder>`

| Option | What it does |
|---|---|
| `--run-scripts` | The page's own scripts run, as in a visitor's browser, and the program reads the page from a place that those scripts cannot reach. Without the option no script of the page runs: the program reads the page as its markup stands, so a page that draws its text or its style with a script reads as empty until you pass the option |
| `--with-folder` | For a site that is a folder: the page beside its style sheets, fonts, and pictures. The program reads every file below the page's folder before the browser starts and serves those files, and only those, at the site's own address; every other request is still stopped. It follows no link in the folder. It reads no file or folder whose name begins with a dot (such as `.env`, `.npmrc`, or `.git`, which often hold secrets) and no `node_modules`. It names, and does not read, a hard link, a pipe, a socket, or a device. It refuses a folder of more than 2,000 files or 200 MB, and checks each file's size before it reads it (decision D98). The receipt names how many files it served and one fingerprint of them. Without the option the program serves the page alone, so a page that keeps its style in another file is measured unstyled (decision D90) |
| `--round <n>` | The round of repair after which this check runs: 0 for a first check (the default), 1 to 3 after a repair. The program refuses 4 and above |
| `--judged <file>` | A text file in which the model wrote one judgment on each line. The receipt shows at most 20 of them, apart from what the program measured |

In the repository of Frontend Focus, `npm run fit -- <the same arguments>` runs the same program.
