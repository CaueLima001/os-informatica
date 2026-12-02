const router = require('express').Router();
const c = require('../controllers/estoqueController');
const { rotas } = require('../lib/crud');
const { h } = require('../lib/http');

router.get('/estoque/movimentos', h(c.movimentos));
router.post('/produtos/:id/movimentar', h(c.movimentarProduto));
rotas(router, '/produtos', c.produtos);
rotas(router, '/fornecedores', c.fornecedores);

module.exports = router;
