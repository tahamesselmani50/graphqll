const deviceRepository = require('../data/deviceRepository');
const userRepository = require('../data/userRepository');
const { AppError } = require('./errors');

const DEVICE_TYPES = ['laptop', 'smartphone', 'tablet', 'server'];
const DEVICE_STATUSES = ['active', 'inactive', 'maintenance'];

function cleanString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeDeviceInput(input = {}) {
  return {
    userId: cleanString(input.userId),
    name: cleanString(input.name),
    type: cleanString(input.type),
    serialNumber: cleanString(input.serialNumber),
    status: cleanString(input.status)
  };
}

function sortDevices(devices) {
  return [...devices].sort((left, right) => {
    return (
      left.name.localeCompare(right.name, 'fr', { sensitivity: 'base' }) ||
      left.serialNumber.localeCompare(right.serialNumber, 'fr', {
        sensitivity: 'base'
      })
    );
  });
}

function validateDevicePayload(payload) {
  for (const field of ['userId', 'name', 'type', 'serialNumber', 'status']) {
    if (!payload[field]) {
      throw new AppError(`Le champ "${field}" est obligatoire`, 400);
    }
  }

  if (!DEVICE_TYPES.includes(payload.type)) {
    throw new AppError(
      `Le type doit etre l'une de ces valeurs: ${DEVICE_TYPES.join(', ')}`,
      400
    );
  }

  if (!DEVICE_STATUSES.includes(payload.status)) {
    throw new AppError(
      `Le status doit etre l'une de ces valeurs: ${DEVICE_STATUSES.join(', ')}`,
      400
    );
  }
}

async function ensureUserExists(userId) {
  const user = await userRepository.findById(userId);

  if (!user) {
    throw new AppError('Utilisateur non trouve pour ce device', 404);
  }
}

async function ensureUniqueSerialNumber(serialNumber, excludedId = null) {
  const existing = await deviceRepository.findBySerialNumberDoc(serialNumber);

  if (existing && existing.primary !== excludedId) {
    throw new AppError('Le numero de serie est deja utilise', 400);
  }
}

async function listDevices() {
  return sortDevices(await deviceRepository.findAll());
}

async function getDeviceById(id) {
  return deviceRepository.findById(id);
}

async function listDevicesByUserId(userId, options = {}) {
  const { ensureParentExists = false } = options;

  if (ensureParentExists) {
    await ensureUserExists(userId);
  }

  return sortDevices(await deviceRepository.findByUserId(userId));
}

async function createDevice(input) {
  const payload = normalizeDeviceInput(input);
  validateDevicePayload(payload);
  await ensureUserExists(payload.userId);
  await ensureUniqueSerialNumber(payload.serialNumber);
  return deviceRepository.insert(payload);
}

async function updateDevice(id, input) {
  const payload = normalizeDeviceInput(input);
  validateDevicePayload(payload);

  const existing = await deviceRepository.findById(id);
  if (!existing) {
    return null;
  }

  await ensureUserExists(payload.userId);
  await ensureUniqueSerialNumber(payload.serialNumber, id);
  return deviceRepository.update(id, payload);
}

async function deleteDevice(id) {
  return deviceRepository.remove(id);
}

module.exports = {
  DEVICE_TYPES,
  DEVICE_STATUSES,
  listDevices,
  getDeviceById,
  listDevicesByUserId,
  createDevice,
  updateDevice,
  deleteDevice
};
