const express = require('express');
const matchController = require('../controllers/matchController');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/:itemId', optionalAuth, matchController.getMatches);

module.exports = router;
