const express = require('express');

const asyncHandler = require('../http/asyncHandler');
const deviceService = require('../services/deviceService');
const userService = require('../services/userService');

const router = express.Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const users = await userService.listUsers();
    res.json(users);
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const createdUser = await userService.createUser(req.body);
    res.status(201).json(createdUser);
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const user = await userService.getUserById(req.params.id);

    if (!user) {
      return res.status(404).json({ error: 'Utilisateur non trouve' });
    }

    res.json(user);
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const updatedUser = await userService.updateUser(req.params.id, req.body);

    if (!updatedUser) {
      return res.status(404).json({ error: 'Utilisateur non trouve' });
    }

    res.json(updatedUser);
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const deleted = await userService.deleteUser(req.params.id);

    if (!deleted) {
      return res.status(404).json({ error: 'Utilisateur non trouve' });
    }

    res.json({ message: 'Utilisateur supprime avec succes' });
  })
);

router.get(
  '/:userId/devices',
  asyncHandler(async (req, res) => {
    const devices = await deviceService.listDevicesByUserId(req.params.userId, {
      ensureParentExists: true
    });

    res.json(devices);
  })
);

router.post(
  '/:userId/devices',
  asyncHandler(async (req, res) => {
    const createdDevice = await deviceService.createDevice({
      ...req.body,
      userId: req.params.userId
    });

    res.status(201).json(createdDevice);
  })
);

module.exports = router;
