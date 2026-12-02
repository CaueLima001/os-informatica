const router = require('express').Router();
const c = require('../controllers/financeiroController');
const { rotas } = require('../lib/crud');
const { h } = require('../lib/http');
const { somenteAdmin } = require('../lib/auth');

router.get('/financeiro/resumo', somenteAdmin, h(c.resumo));
router.post('/lancamentos/:id/pagar', somenteAdmin, h(c.pagar));
rotas(router, '/lancamentos', c.lancamentos, somenteAdmin);

module.exports = router;
