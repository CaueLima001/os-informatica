// Fábrica de controllers CRUD reaproveitada pelos módulos simples
const prisma = require('../prisma');
const { HttpError, h } = require('./http');
const { registrar } = require('./auth');

// Converte os campos permitidos de acordo com o tipo, ignorando o resto do body
function limpar(body, campos, parcial) {
  const out = {};
  for (const [campo, tipo] of Object.entries(campos)) {
    if (!(campo in body)) continue;
    let v = body[campo];
    if (v === '' || v === undefined) v = null;
    if (v !== null) {
      if (tipo === 'num') v = Number(v) || 0;
      else if (tipo === 'int') v = parseInt(v, 10) || 0;
      else if (tipo === 'id') v = parseInt(v, 10) || null;
      else if (tipo === 'bool') v = v === true || v === 'true' || v === 'on';
      else if (tipo === 'date') v = new Date(v);
      else if (tipo === 'json') v = typeof v === 'string' ? JSON.parse(v) : v;
      else v = String(v).trim();
    } else if (tipo === 'num' || tipo === 'int') v = 0;
    else if (tipo === 'bool') v = false;
    out[campo] = v;
  }
  if (!parcial) {
    for (const [campo, tipo] of Object.entries(campos)) {
      if (tipo === 'str!' && !out[campo]) throw new HttpError(400, `Campo obrigatório: ${campo}`);
    }
  }
  return out;
}

function crud(model, { campos, include, orderBy = { id: 'desc' }, busca = [], rotulo = model, filtros = {} }) {
  const tabela = prisma[model];
  return {
    listar: async (req, res) => {
      const where = {};
      const q = (req.query.q || '').trim();
      if (q && busca.length) where.OR = busca.map((c) => ({ [c]: { contains: q, mode: 'insensitive' } }));
      for (const [param, fn] of Object.entries(filtros)) if (req.query[param]) Object.assign(where, fn(req.query[param]));
      res.json(await tabela.findMany({ where, include, orderBy }));
    },
    buscar: async (req, res) => {
      const item = await tabela.findUnique({ where: { id: Number(req.params.id) }, include });
      if (!item) throw new HttpError(404, 'Registro não encontrado');
      res.json(item);
    },
    criar: async (req, res) => {
      const item = await tabela.create({ data: limpar(req.body, campos) });
      registrar(req, `Criou ${rotulo}`, `#${item.id}`);
      res.status(201).json(item);
    },
    atualizar: async (req, res) => {
      const item = await tabela.update({ where: { id: Number(req.params.id) }, data: limpar(req.body, campos, true) });
      registrar(req, `Editou ${rotulo}`, `#${item.id}`);
      res.json(item);
    },
    remover: async (req, res) => {
      await tabela.delete({ where: { id: Number(req.params.id) } });
      registrar(req, `Excluiu ${rotulo}`, `#${req.params.id}`);
      res.status(204).end();
    },
  };
}

// Registra as 5 rotas REST de um controller em um router
function rotas(router, base, c, ...mw) {
  router.get(base, ...mw, h(c.listar));
  router.get(`${base}/:id`, ...mw, h(c.buscar));
  router.post(base, ...mw, h(c.criar));
  router.put(`${base}/:id`, ...mw, h(c.atualizar));
  router.delete(`${base}/:id`, ...mw, h(c.remover));
}

module.exports = { crud, rotas, limpar };
