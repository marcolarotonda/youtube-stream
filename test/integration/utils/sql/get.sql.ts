import fs from 'node:fs/promises';

const schema = await fs.readFile('test/integration/utils/sql/init.sql', 'utf8');
const truncate = await fs.readFile(
    'test/integration/utils/sql/truncate.sql',
    'utf8',
);

export default { schema, truncate };
