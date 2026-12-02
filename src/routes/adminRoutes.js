const router = require('express').Router();
const c = require('../controllers/adminController');
const { h } = require('../lib/http');
const { autenticar, somenteAdmin } = require('../lib/auth');

// Rotas públicas de autenticação
router.get('/auth/status', h(c.auth.status));
router.post('/auth/setup', h(c.auth.setup));
router.post('/auth/login', h(c.auth.login));
router.post('/auth/registrar', h(c.auth.registrar));
router.get('/auth/me', autenticar, c.auth.me);
router.post('/auth/senha', autenticar, h(c.auth.trocarSenha));

// Administração
const adm = [autenticar, somenteAdmin];
router.get('/usuarios', ...adm, h(c.usuarios.listar));
router.post('/usuarios', ...adm, h(c.usuarios.criar));
router.put('/usuarios/:id', ...adm, h(c.usuarios.atualizar));
router.delete('/usuarios/:id', ...adm, h(c.usuarios.remover));
router.get('/admin/logs', ...adm, h(c.logs));
router.get('/admin/backup', ...adm, h(c.backup));
router.post('/admin/restaurar', ...adm, h(c.restaurar));

module.exports = router;
