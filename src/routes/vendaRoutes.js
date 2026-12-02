const router = require('express').Router();
const { vendas, orcamentos } = require('../controllers/vendaController');
const { rotas } = require('../lib/crud');
const { h } = require('../lib/http');
const { somenteAdmin } = require('../lib/auth');

router.get('/vendas', h(vendas.listar));
router.get('/vendas/:id', h(vendas.buscar));
router.post('/vendas', h(vendas.criar));
router.post('/vendas/:id/parcelas/:lid/pagar', h(vendas.pagarParcela));
router.delete('/vendas/:id', somenteAdmin, h(vendas.remover));
router.post('/orcamentos/:id/converter', h(orcamentos.converter));
rotas(router, '/orcamentos', orcamentos);

module.exports = router;
