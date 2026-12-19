const config = require('./config');
const { createDb } = require('./db');
const { seed } = require('./seed');
const { createApp } = require('./app');

const db = createDb(config.dbPath);
if (seed(db)) console.log('Empty database detected: seeded demo data.'); // auto-seed keeps first deploy zero-config

createApp(db).listen(config.port, () => console.log(`API listening on port ${config.port}`));
