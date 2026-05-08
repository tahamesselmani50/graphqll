const deviceService = require('../services/deviceService');
const userService = require('../services/userService');

module.exports = {
  user: ({ id }) => userService.getUserById(id, { includeDevices: true }),
  users: () => userService.listUsers({ includeDevices: true }),
  device: ({ id }) => deviceService.getDeviceById(id),
  devices: () => deviceService.listDevices(),
  devicesByUser: ({ userId }) =>
    deviceService.listDevicesByUserId(userId, { ensureParentExists: true }),
  addUser: ({ name, email, password }) =>
    userService.createUser(
      { name, email, password },
      { includeDevices: true }
    ),
  updateUser: ({ id, name, email, password }) =>
    userService.updateUser(
      id,
      { name, email, password },
      { includeDevices: true }
    ),
  deleteUser: ({ id }) => userService.deleteUser(id),
  addDevice: ({ userId, name, type, serialNumber, status }) =>
    deviceService.createDevice({
      userId,
      name,
      type,
      serialNumber,
      status
    }),
  updateDevice: ({ id, userId, name, type, serialNumber, status }) =>
    deviceService.updateDevice(id, {
      userId,
      name,
      type,
      serialNumber,
      status
    }),
  deleteDevice: ({ id }) => deviceService.deleteDevice(id)
};
