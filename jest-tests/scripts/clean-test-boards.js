// Deletes the test boards that a run left behind, for example when it was stopped with Ctrl+C.
// usage: npm run clean:boards               -> only lists them
//        npm run clean:boards -- --delete   -> deletes them
// A test board has the AT prefix and the time of the run in UTC at the end of its name.
// Boards of the last 60 minutes are kept, so a run that is still going is not broken.
const { boardsApi } = require('../main/api/boards-api');

const KEEP_MINUTES = 60;
const STAMP = /^AT - .* (\d{4}-\d{2}-\d{2} \d{2}:\d{2})$/;

function leftBoards(boards, now = Date.now()) {
  return boards.filter((board) => {
    const stamp = board.name.match(STAMP)?.[1];
    return stamp && now - Date.parse(`${stamp.replace(' ', 'T')}:00Z`) > KEEP_MINUTES * 60000;
  });
}

async function main() {
  const remove = process.argv.includes('--delete');
  const old = leftBoards(await boardsApi.list());
  process.stdout.write(`${old.length} test board(s) older than ${KEEP_MINUTES} minutes\n`);
  for (const board of old) {
    if (remove) await boardsApi.delete(board.id);
    process.stdout.write(`${remove ? 'deleted' : 'found  '} ${board.id} ${board.name}\n`);
  }
  if (old.length && !remove) process.stdout.write('Run again with -- --delete to delete them.\n');
}

if (require.main === module) {
  main().catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exit(1);
  });
}

module.exports = { leftBoards };
