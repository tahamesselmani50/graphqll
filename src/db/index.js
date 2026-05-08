const fs = require('fs/promises');
const path = require('path');
const { createHash, randomUUID } = require('crypto');
const { addRxPlugin, createRxDatabase } = require('rxdb');
const { getRxStorageMemory } = require('rxdb/plugins/storage-memory');
const { wrappedValidateAjvStorage } = require('rxdb/plugins/validate-ajv');
const { RxDBUpdatePlugin } = require('rxdb/plugins/update');

addRxPlugin(RxDBUpdatePlugin);

const DATA_DIR = path.resolve(__dirname, '../../data');
const SNAPSHOT_FILES = {
  users: path.join(DATA_DIR, 'users.snapshot.json'),
  devices: path.join(DATA_DIR, 'devices.snapshot.json')
};

const userSchema = {
  title: 'user schema',
  version: 0,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id: { type: 'string', maxLength: 100 },
    name: { type: 'string', minLength: 1, maxLength: 120 },
    email: { type: 'string', format: 'email', minLength: 3, maxLength: 190 },
    password: { type: 'string', minLength: 1, maxLength: 255 }
  },
  required: ['id', 'name', 'email', 'password'],
  indexes: ['email']
};

const deviceSchema = {
  title: 'device schema',
  version: 0,
  primaryKey: 'id',
  type: 'object',
  properties: {
    id: { type: 'string', maxLength: 100 },
    userId: { type: 'string', maxLength: 100 },
    name: { type: 'string', minLength: 1, maxLength: 120 },
    type: {
      type: 'string',
      enum: ['laptop', 'smartphone', 'tablet', 'server']
    },
    serialNumber: { type: 'string', minLength: 3, maxLength: 120 },
    status: {
      type: 'string',
      enum: ['active', 'inactive', 'maintenance']
    }
  },
  required: ['id', 'userId', 'name', 'type', 'serialNumber', 'status'],
  indexes: ['userId', 'serialNumber']
};

async function hashFunction(input) {
  if (input instanceof ArrayBuffer) {
    input = Buffer.from(input);
  }

  if (typeof Blob !== 'undefined' && input instanceof Blob) {
    input = Buffer.from(await input.arrayBuffer());
  }

  if (!Buffer.isBuffer(input)) {
    input = Buffer.from(String(input));
  }

  return createHash('sha256').update(input).digest('hex');
}

async function readSnapshot(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    if (error.code === 'ENOENT') {
      return [];
    }

    throw error;
  }
}

async function writeSnapshot(filePath, documents) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(documents, null, 2), 'utf8');
}

async function persistCollection(snapshotKey, collection) {
  const docs = await collection.find().exec();
  const documents = docs.map((doc) => doc.toJSON());
  await writeSnapshot(SNAPSHOT_FILES[snapshotKey], documents);
}

async function loadInitialDocuments(db) {
  const [users, devices] = await Promise.all([
    readSnapshot(SNAPSHOT_FILES.users),
    readSnapshot(SNAPSHOT_FILES.devices)
  ]);

  if (users.length > 0) {
    await db.users.bulkInsert(users);
  }

  if (devices.length > 0) {
    await db.devices.bulkInsert(devices);
  }
}

async function initDatabase() {
  const storage = wrappedValidateAjvStorage({
    storage: getRxStorageMemory()
  });

  const db = await createRxDatabase({
    name: 'tp6-rest-graphql-rxdb',
    storage,
    eventReduce: true,
    multiInstance: false,
    hashFunction
  });

  await db.addCollections({
    users: { schema: userSchema },
    devices: { schema: deviceSchema }
  });

  await loadInitialDocuments(db);

  return {
    db,
    users: db.users,
    devices: db.devices,
    createId: () => randomUUID(),
    persistUsers: () => persistCollection('users', db.users),
    persistDevices: () => persistCollection('devices', db.devices),
    persistAll: () =>
      Promise.all([
        persistCollection('users', db.users),
        persistCollection('devices', db.devices)
      ])
  };
}

module.exports = initDatabase();
