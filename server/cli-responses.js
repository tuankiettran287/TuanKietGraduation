import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRsvpStore } from './store.js';

const CSV_COLUMNS = [
  'id',
  'guestName',
  'attendance',
  'guestsCount',
  'message',
  'invitationTo',
  'templateId',
  'createdAt',
  'updatedAt',
];

function escapeCsvCell(value) {
  const str = value === undefined || value === null ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatResponsesCsv(submissions) {
  const lines = [CSV_COLUMNS.join(',')];
  for (const item of submissions) {
    const row = CSV_COLUMNS.map((col) => escapeCsvCell(item[col]));
    lines.push(row.join(','));
  }
  return `${lines.join('\r\n')}\r\n`;
}

export function computeResponseStats(submissions) {
  let attendingResponses = 0;
  let totalAttendingGuests = 0;
  let tentativeResponses = 0;
  let wishesResponses = 0;

  for (const item of submissions) {
    if (item.attendance === 'attending') {
      attendingResponses += 1;
      totalAttendingGuests += Number.isInteger(item.guestsCount) ? item.guestsCount : 0;
    } else if (item.attendance === 'tentative') {
      tentativeResponses += 1;
    } else if (item.attendance === 'wishes') {
      wishesResponses += 1;
    }
  }

  return {
    totalResponses: submissions.length,
    attendingResponses,
    totalAttendingGuests,
    tentativeResponses,
    wishesResponses,
  };
}

export function formatResponsesSummary(submissions, filePath) {
  const stats = computeResponseStats(submissions);
  const lines = [
    '========================================',
    'LOCAL RSVP RESPONSES',
    '========================================',
    `Store: ${filePath}`,
    `Total responses: ${stats.totalResponses}`,
    `  - Attending: ${stats.attendingResponses} (${stats.totalAttendingGuests} guests)`,
    `  - Tentative: ${stats.tentativeResponses}`,
    `  - Wishes only: ${stats.wishesResponses}`,
  ];

  if (submissions.length === 0) {
    lines.push('', 'No RSVP submissions stored yet.');
    return `${lines.join('\n')}\n`;
  }

  const ordered = [...submissions].sort((a, b) =>
    String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
  );

  lines.push('');
  ordered.forEach((item, index) => {
    lines.push(`[${index + 1}] ${item.guestName} (${item.attendance}, guests: ${item.guestsCount})`);
    lines.push(`    ID: ${item.id}`);
    lines.push(`    Updated: ${item.updatedAt} (Created: ${item.createdAt})`);
    if (item.invitationTo) {
      lines.push(`    Invitation To: ${item.invitationTo}`);
    }
    if (item.templateId) {
      lines.push(`    Template: ${item.templateId}`);
    }
    if (item.message) {
      lines.push(`    Message: ${item.message.replace(/\n/g, '\n             ')}`);
    }
  });

  return `${lines.join('\n')}\n`;
}

function parseCliArgs(argv) {
  const options = {
    format: null,
    outPath: '',
    useDefaultExportPath: false,
    dataDir: '',
    dataFile: '',
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--json') {
      options.format = 'json';
    } else if (arg === '--csv') {
      options.format = 'csv';
    } else if (arg === '--out' || arg === '--export') {
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) {
        if (arg === '--export') {
          options.useDefaultExportPath = true;
        } else {
          throw new Error(`Missing file path after ${arg}`);
        }
      } else {
        options.outPath = next;
        i += 1;
      }
    } else if (arg === '--data-dir') {
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) {
        throw new Error('Missing directory path after --data-dir');
      }
      options.dataDir = next;
      i += 1;
    } else if (arg === '--data-file') {
      const next = argv[i + 1];
      if (!next || next.startsWith('-')) {
        throw new Error('Missing file path after --data-file');
      }
      options.dataFile = next;
      i += 1;
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  return options;
}

function printHelp(write = console.log) {
  write(`Usage: npm run responses -- [options]

Inspect or export locally stored RSVP submissions (reads .data/rsvps.json; no network calls).
By default prints to stdout only; --export writes to gitignored exports/ directory.

Options:
  --json                 Print responses as JSON
  --csv                  Print responses as CSV
  --export [path]        Export to a gitignored file (default: exports/rsvps-export.<json|csv>)
  --out <path>           Write export to a specific local file (.csv or .json)
  --data-dir <dir>       Override RSVP data directory (default: .data or RSVP_DATA_DIR)
  --data-file <file>     Override exact RSVP JSON file path
  -h, --help             Show this help message

Examples:
  npm run responses
  npm run responses -- --json
  npm run responses -- --csv --export
  npm run responses -- --csv --out exports/rsvps.csv
`);
}

export async function runResponsesCli(
  argv = process.argv.slice(2),
  io = { stdout: console.log, stderr: console.error, writeStdout: (text) => process.stdout.write(text) }
) {
  const options = parseCliArgs(argv);
  if (options.help) {
    printHelp(io.stdout);
    return 0;
  }

  const store = createRsvpStore({
    dataDir: options.dataDir || undefined,
    dataFile: options.dataFile || undefined,
  });

  const submissions = await store.list();

  let outPath = options.outPath;
  let format = options.format;

  if (!outPath && options.useDefaultExportPath) {
    const ext = format === 'csv' ? 'csv' : 'json';
    outPath = path.join('exports', `rsvps-export.${ext}`);
  }

  if (!format && outPath) {
    const ext = path.extname(outPath).toLowerCase();
    format = ext === '.csv' ? 'csv' : 'json';
  }
  if (!format) {
    format = 'summary';
  }

  let output;
  if (format === 'json') {
    output = `${JSON.stringify({ count: submissions.length, submissions }, null, 2)}\n`;
  } else if (format === 'csv') {
    output = formatResponsesCsv(submissions);
  } else {
    output = formatResponsesSummary(submissions, store.filePath);
  }

  if (outPath) {
    const resolvedOut = path.resolve(outPath);
    await fs.mkdir(path.dirname(resolvedOut), { recursive: true });
    await fs.writeFile(resolvedOut, output, 'utf8');
    io.stdout(
      `Exported ${submissions.length} response(s) (${format}) to ${resolvedOut}. Keep exported guest files local and untracked.`
    );
    return 0;
  }

  const writeStdout = io.writeStdout || ((text) => process.stdout.write(text));
  writeStdout(output);
  return 0;
}

const isMain =
  process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  runResponsesCli().catch((err) => {
    console.error(`[responses] ${err?.message || err}`);
    process.exit(1);
  });
}
