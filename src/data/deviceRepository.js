const dbPromise = require('../db');

function toJson(doc) {
  return doc ? doc.toJSON() : null;
}

async function findAll() {
  const { devices } = await dbPromise;
  const docs = await devices.find().exec();
  return docs.map((doc) => doc.toJSON());
}

async function findById(id) {
  const { devices } = await dbPromise;
  const doc = await devices.findOne(id).exec();
  return toJson(doc);
}

async function findByUserId(userId) {
  const { devices } = await dbPromise;
  const docs = await devices.find({ selector: { userId } }).exec();
  return docs.map((doc) => doc.toJSON());
}

async function findBySerialNumberDoc(serialNumber) {
  const { devices } = await dbPromise;
  return devices.findOne({ selector: { serialNumber } }).exec();
}

async function insert(deviceData, options = {}) {
  const { persist = true } = options;
  const { devices, createId, persistDevices } = await dbPromise;

  const inserted = await devices.insert({
    id: createId(),
    ...deviceData
  });

  if (persist) {
    await persistDevices();
  }

  return inserted.toJSON();
}

async function update(id, deviceData, options = {}) {
  const { persist = true } = options;
  const { devices, persistDevices } = await dbPromise;
  const doc = await devices.findOne(id).exec();

  if (!doc) {
    return null;
  }

  const updatedDoc = await doc.incrementalPatch(deviceData);

  if (persist) {
    await persistDevices();
  }

  return updatedDoc.toJSON();
}

async function remove(id, options = {}) {
  const { persist = true } = options;
  const { devices, persistDevices } = await dbPromise;
  const doc = await devices.findOne(id).exec();

  if (!doc) {
    return false;
  }

  await doc.remove();

  if (persist) {
    await persistDevices();
  }

  return true;
}

async function removeByUserId(userId, options = {}) {
  const { persist = true } = options;
  const { devices, persistDevices } = await dbPromise;
  const docs = await devices.find({ selector: { userId } }).exec();

  if (docs.length === 0) {
    return 0;
  }

  await Promise.all(docs.map((doc) => doc.remove()));

  if (persist) {
    await persistDevices();
  }

  return docs.length;
}

module.exports = {
  findAll,
  findById,
  findByUserId,
  findBySerialNumberDoc,
  insert,
  update,
  remove,
  removeByUserId
};
