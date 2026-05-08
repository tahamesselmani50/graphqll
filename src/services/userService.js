const dbPromise = require('../db');
const deviceRepository = require('../data/deviceRepository');
const userRepository = require('../data/userRepository');
const { AppError } = require('./errors');

function cleanString(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeUserInput(input = {}) {
  return {
    name: cleanString(input.name),
    email: cleanString(input.email).toLowerCase(),
    password: cleanString(input.password)
  };
}

function sortUsers(users) {
  return [...users].sort((left, right) => {
    return (
      left.name.localeCompare(right.name, 'fr', { sensitivity: 'base' }) ||
      left.email.localeCompare(right.email, 'fr', { sensitivity: 'base' })
    );
  });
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

function validateUserPayload(payload) {
  for (const field of ['name', 'email', 'password']) {
    if (!payload[field]) {
      throw new AppError(`Le champ "${field}" est obligatoire`, 400);
    }
  }
}

async function ensureUniqueEmail(email, excludedId = null) {
  const existing = await userRepository.findByEmailDoc(email);

  if (existing && existing.primary !== excludedId) {
    throw new AppError('Adresse email deja utilisee', 400);
  }
}

async function attachDevices(user) {
  const devices = await deviceRepository.findByUserId(user.id);

  return {
    ...user,
    devices: sortDevices(devices)
  };
}

async function presentUser(user, options = {}) {
  const { includeDevices = false } = options;

  if (!user) {
    return null;
  }

  if (!includeDevices) {
    return user;
  }

  return attachDevices(user);
}

async function listUsers(options = {}) {
  const { includeDevices = false } = options;
  const users = sortUsers(await userRepository.findAll());

  if (!includeDevices) {
    return users;
  }

  return Promise.all(users.map((user) => attachDevices(user)));
}

async function getUserById(id, options = {}) {
  const user = await userRepository.findById(id);
  return presentUser(user, options);
}

async function createUser(input, options = {}) {
  const payload = normalizeUserInput(input);
  validateUserPayload(payload);
  await ensureUniqueEmail(payload.email);

  const createdUser = await userRepository.insert(payload);
  return presentUser(createdUser, options);
}

async function updateUser(id, input, options = {}) {
  const payload = normalizeUserInput(input);
  validateUserPayload(payload);

  const existingUser = await userRepository.findById(id);
  if (!existingUser) {
    return null;
  }

  await ensureUniqueEmail(payload.email, id);

  const updatedUser = await userRepository.update(id, payload);
  return presentUser(updatedUser, options);
}

async function deleteUser(id) {
  const existingUser = await userRepository.findById(id);
  if (!existingUser) {
    return false;
  }

  await deviceRepository.removeByUserId(id, { persist: false });
  await userRepository.remove(id, { persist: false });

  const { persistAll } = await dbPromise;
  await persistAll();

  return true;
}

module.exports = {
  listUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser
};
