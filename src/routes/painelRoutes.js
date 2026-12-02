const router = require('express').Router();
const c = require('../controllers/painelController');
const { rotas } = require('../lib/crud');
const { h } = require('../lib/http');

router.get('/dashboard', h(c.dashboard));
router.get('/relatorios/:tipo', h(c.relatorio));
rotas(router, '/garantias', c.garantias);
rotas(router, '/montagens', c.montagens);

module.exports = router;
