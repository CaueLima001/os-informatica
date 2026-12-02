const router = require('express').Router();
const c = require('../controllers/ordemController');
const { rotas } = require('../lib/crud');

const { h } = require('../lib/http');

router.get('/ordens/:id/fotos', h(c.fotos.listar));
router.post('/ordens/:id/fotos', h(c.fotos.criar));
router.delete('/ordens/:id/fotos/:fid', h(c.fotos.remover));
rotas(router, '/ordens', c);

module.exports = router;
