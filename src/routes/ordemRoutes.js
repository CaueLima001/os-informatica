const router = require('express').Router();
const c = require('../controllers/ordemController');
const { rotas } = require('../lib/crud');

rotas(router, '/ordens', c);

module.exports = router;
