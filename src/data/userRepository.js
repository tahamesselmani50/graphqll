const dbPromise = require('../db');

function toJson(doc) {
  return doc ? doc.toJSON() : null;
}

async function findAll() {
  const { users } = await dbPromise;
  const docs = await users.find().exec();
  return docs.map((doc) => doc.toJSON());
}

async function findById(id) {
  const { users } = await dbPromise;
  const doc = await users.findOne(id).exec();
  return toJson(doc);
}

async function findByEmailDoc(email) {
  const { users } = await dbPromise;
  return users.findOne({ selector: { email } }).exec();
}

async function insert(userData, options = {}) {
  const { persist = true } = options;
  const { users, createId, persistUsers } = await dbPromise;

  const inserted = await users.insert({
    id: createId(),
    ...userData
  });

  if (persist) {
    await persistUsers();
  }

  return inserted.toJSON();
}

async function update(id, userData, options = {}) {
  const { persist = true } = options;
  const { users, persistUsers } = await dbPromise;
  const doc = await users.findOne(id).exec();

  if (!doc) {
    return null;
  }

  const updatedDoc = await doc.incrementalPatch(userData);

  if (persist) {
    await persistUsers();
  }

  return updatedDoc.toJSON();
}

async function remove(id, options = {}) {
  const { persist = true } = options;
  const { users, persistUsers } = await dbPromise;
  const doc = await users.findOne(id).exec();

  if (!doc) {
    return false;
  }

  await doc.remove();

  if (persist) {
    await persistUsers();
  }

  return true;
}

module.exports = {
  findAll,
  findById,
  findByEmailDoc,
  insert,
  update,
  remove
};
