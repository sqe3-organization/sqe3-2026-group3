const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadDataset, loadJson, loadCsv } = require('../data-loader');

const write = (name, content) => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'data-')), name);
  fs.writeFileSync(file, content);
  return file;
};

describe('data loader', () => {
  test('loadJson reads a JSON file', () => {
    expect(loadJson(write('a.json', '[{"id":"TXT-01"}]'))).toEqual([{ id: 'TXT-01' }]);
  });

  test('loadCsv uses the first line as header and skips comments and empty lines', () => {
    const file = write('a.csv', 'id,date,valid\n# comment\n\nDATE-01,2026-02-28,yes\n');
    expect(loadCsv(file)).toEqual([{ id: 'DATE-01', date: '2026-02-28', valid: 'yes' }]);
  });

  test('loadCsv works with Windows line endings', () => {
    const file = write('a.csv', 'id,title\r\nA-1,one\r\nA-2,two\r\n');
    expect(loadCsv(file)).toEqual([
      { id: 'A-1', title: 'one' },
      { id: 'A-2', title: 'two' }
    ]);
  });

  test('loadCsv keeps commas and double quotes inside quoted values', () => {
    const file = write('a.csv', 'id,title\nA-1,"one, two"\nA-2,"say ""hi"""\n');
    expect(loadCsv(file)).toEqual([
      { id: 'A-1', title: 'one, two' },
      { id: 'A-2', title: 'say "hi"' }
    ]);
  });

  test('loadCsv gives an empty value to missing columns and trims spaces', () => {
    const file = write('a.csv', 'id,date,time\n DATE-01 , 2026-02-28 \n');
    expect(loadCsv(file)).toEqual([{ id: 'DATE-01', date: '2026-02-28', time: '' }]);
  });

  test('loadDataset chooses the reader by the extension', () => {
    expect(loadDataset(write('a.csv', 'id\nX\n'))).toEqual([{ id: 'X' }]);
    expect(loadDataset(write('a.json', '{"id":"X"}'))).toEqual({ id: 'X' });
  });

  test('a broken JSON file throws', () => {
    expect(() => loadJson(write('a.json', '{id:'))).toThrow(SyntaxError);
  });
});
