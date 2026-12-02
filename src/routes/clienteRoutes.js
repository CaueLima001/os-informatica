const router = require('express').Router();
const c = require('../controllers/clienteController');
const { rotas } = require('../lib/crud');

rotas(router, '/clientes', c);
rotas(router, '/equipamentos', c.equipamentos);

module.exports = router;
