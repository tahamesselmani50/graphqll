const express = require('express');

const asyncHandler = require('../http/asyncHandler');
const deviceService = require('../services/deviceService');

const router = express.Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const devices = req.query.userId
      ? await deviceService.listDevicesByUserId(req.query.userId, {
          ensureParentExists: true
        })
      : await deviceService.listDevices();

    res.json(devices);
  })
);

router.post(
  '/',
  asyncHandler(async (req, res) => {
    const createdDevice = await deviceService.createDevice(req.body);
    res.status(201).json(createdDevice);
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const device = await deviceService.getDeviceById(req.params.id);

    if (!device) {
      return res.status(404).json({ error: 'Device non trouve' });
    }

    res.json(device);
  })
);

router.put(
  '/:id',
  asyncHandler(async (req, res) => {
    const updatedDevice = await deviceService.updateDevice(
      req.params.id,
      req.body
    );

    if (!updatedDevice) {
      return res.status(404).json({ error: 'Device non trouve' });
    }

    res.json(updatedDevice);
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const deleted = await deviceService.deleteDevice(req.params.id);

    if (!deleted) {
      return res.status(404).json({ error: 'Device non trouve' });
    }

    res.json({ message: 'Device supprime avec succes' });
  })
);

module.exports = router;
