const prisma = require('../prisma');
const { HttpError } = require('../lib/http');
const { registrar } = require('../lib/auth');
const { prepararItens, estornar, somaItens, custoItens, aplicarDesconto, addMeses } = require('../lib/estoque');

const INC_ORC = { cliente: true, itens: true };
const INC_VENDA = { cliente: true, itens: true };

// ---------- Vendas ----------
async function criarVenda(tx, b, usuario) {
  if (!b.itens?.length) throw new HttpError(400, 'Adicione pelo menos um item');
  if (!b.formaPagamento) throw new HttpError(400, 'Informe a forma de pagamento');
  const venda0 = await tx.venda.create({ data: { clienteId: b.clienteId ? Number(b.clienteId) : null, clienteNome: b.clienteNome || null, subtotal: 0, total: 0, formaPagamento: b.formaPagamento, usuario } });
  const itens = await prepararItens(tx, b.itens, { baixar: true, motivo: `Venda #${venda0.id}`, usuario });
  const subtotal = somaItens(itens);
  const desconto = aplicarDesconto(subtotal, b.desconto, b.descontoTipo);
  const total = subtotal - desconto;
  await tx.vendaItem.createMany({ data: itens.map((i) => ({ ...i, vendaId: venda0.id })) });
  const agora = new Date();
  // Parcelamento: cada parcela vira uma conta a receber com vencimento mensal
  const n = Math.min(Math.max(parseInt(b.parcelas, 10) || 1, 1), 24);
  const pagoHoje = b.primeiraPaga === undefined ? true : b.primeiraPaga === true || b.primeiraPaga === 'true';
  const venc1 = b.primeiroVencimento ? new Date(`${String(b.primeiroVencimento).slice(0, 10)}T12:00:00`) : agora;
  const base = Math.floor((total / n) * 100) / 100;
  for (let k = 0; k < n; k++) {
    const valor = k === n - 1 ? Math.round((total - base * (n - 1)) * 100) / 100 : base;
    const pago = k === 0 && pagoHoje;
    await tx.lancamento.create({ data: {
      tipo: 'RECEITA', categoria: 'Vendas', descricao: n > 1 ? `Venda #${venda0.id} - parcela ${k + 1}/${n}` : `Venda #${venda0.id}`,
      valor, vencimento: addMeses(venc1, k), pago, dataPagamento: pago ? agora : null, vendaId: venda0.id,
    } });
  }
  for (const i of itens) {
    if (!i.produtoId) continue;
    const p = await tx.produto.findUnique({ where: { id: i.produtoId } });
    if (p.garantiaMeses > 0) {
      await tx.garantia.create({ data: { clienteId: venda0.clienteId, tipo: 'PRODUTO', vendaId: venda0.id, descricao: `${i.quantidade}x ${p.nome} (Venda #${venda0.id})`, inicio: agora, fim: addMeses(agora, p.garantiaMeses), observacoes: b.clienteNome || null } });
    }
  }
  return tx.venda.update({ where: { id: venda0.id }, data: { subtotal, desconto, total, custoTotal: custoItens(itens) }, include: INC_VENDA });
}

async function comParcelas(lista) {
  const ids = lista.map((v) => v.id);
  if (!ids.length) return lista;
  const ls = await prisma.lancamento.findMany({ where: { vendaId: { in: ids } }, orderBy: { vencimento: 'asc' } });
  return lista.map((v) => ({ ...v, parcelas: ls.filter((l) => l.vendaId === v.id) }));
}

const vendas = {
  listar: async (req, res) => {
    const where = {};
    if (req.query.inicio || req.query.fim) where.criadoEm = { gte: req.query.inicio ? new Date(req.query.inicio) : undefined, lte: req.query.fim ? new Date(`${req.query.fim}T23:59:59`) : undefined };
    if (req.query.clienteId) where.clienteId = Number(req.query.clienteId);
    res.json(await comParcelas(await prisma.venda.findMany({ where, include: INC_VENDA, orderBy: { criadoEm: 'desc' } })));
  },
  buscar: async (req, res) => {
    const v = await prisma.venda.findUnique({ where: { id: Number(req.params.id) }, include: INC_VENDA });
    if (!v) throw new HttpError(404, 'Venda não encontrada');
    res.json((await comParcelas([v]))[0]);
  },
  criar: async (req, res) => {
    const v = await prisma.$transaction((tx) => criarVenda(tx, req.body, req.usuario.nome));
    registrar(req, 'Registrou venda', `#${v.id} - R$ ${Number(v.total).toFixed(2)}`);
    res.status(201).json(v);
  },
  // Marca / desmarca uma parcela da venda como paga
  pagarParcela: async (req, res) => {
    const l = await prisma.lancamento.findFirst({ where: { id: Number(req.params.lid), vendaId: Number(req.params.id) } });
    if (!l) throw new HttpError(404, 'Parcela não encontrada');
    const r = await prisma.lancamento.update({ where: { id: l.id }, data: { pago: !l.pago, dataPagamento: l.pago ? null : new Date() } });
    registrar(req, r.pago ? 'Recebeu parcela' : 'Reabriu parcela', r.descricao);
    res.json(r);
  },
  remover: async (req, res) => {
    const id = Number(req.params.id);
    await prisma.$transaction(async (tx) => {
      const v = await tx.venda.findUnique({ where: { id }, include: { itens: true } });
      if (!v) throw new HttpError(404, 'Venda não encontrada');
      await estornar(tx, v.itens, `Cancelamento venda #${id}`, req.usuario.nome);
      await tx.lancamento.deleteMany({ where: { vendaId: id } });
      await tx.garantia.deleteMany({ where: { vendaId: id } });
      await tx.orcamento.updateMany({ where: { vendaId: id }, data: { vendaId: null, status: 'APROVADO' } });
      await tx.venda.delete({ where: { id } });
    });
    registrar(req, 'Cancelou venda', `#${id}`);
    res.status(204).end();
  },
};

// ---------- Orçamentos ----------
function dadosOrcamento(b) {
  const d = {};
  for (const k of ['clienteNome', 'observacoes']) if (k in b) d[k] = b[k] ? String(b[k]).trim() : null;
  if ('clienteId' in b) d.clienteId = b.clienteId ? Number(b.clienteId) : null;
  if ('descontoTipo' in b) d.descontoTipo = b.descontoTipo === 'PERCENT' ? 'PERCENT' : 'VALOR';
  if ('desconto' in b) d.desconto = Number(b.desconto) || 0;
  if ('validadeDias' in b) d.validadeDias = parseInt(b.validadeDias, 10) || 7;
  if (b.status && ['ABERTO', 'APROVADO', 'RECUSADO'].includes(b.status)) d.status = b.status;
  return d;
}

const orcamentos = {
  listar: async (req, res) => {
    const where = req.query.status ? { status: req.query.status } : {};
    res.json(await prisma.orcamento.findMany({ where, include: INC_ORC, orderBy: { criadoEm: 'desc' } }));
  },
  buscar: async (req, res) => {
    const o = await prisma.orcamento.findUnique({ where: { id: Number(req.params.id) }, include: INC_ORC });
    if (!o) throw new HttpError(404, 'Orçamento não encontrado');
    res.json(o);
  },
  criar: async (req, res) => {
    if (!req.body.itens?.length) throw new HttpError(400, 'Adicione pelo menos um item');
    const o = await prisma.$transaction(async (tx) => {
      const itens = await prepararItens(tx, req.body.itens);
      return tx.orcamento.create({ data: { ...dadosOrcamento(req.body), itens: { create: itens } }, include: INC_ORC });
    });
    registrar(req, 'Criou orçamento', `#${o.id}`);
    res.status(201).json(o);
  },
  atualizar: async (req, res) => {
    const id = Number(req.params.id);
    const o = await prisma.$transaction(async (tx) => {
      const atual = await tx.orcamento.findUnique({ where: { id } });
      if (!atual) throw new HttpError(404, 'Orçamento não encontrado');
      if (atual.status === 'CONVERTIDO') throw new HttpError(400, 'Orçamento já convertido em venda');
      if (Array.isArray(req.body.itens)) {
        const itens = await prepararItens(tx, req.body.itens);
        await tx.orcamentoItem.deleteMany({ where: { orcamentoId: id } });
        await tx.orcamentoItem.createMany({ data: itens.map((i) => ({ ...i, orcamentoId: id })) });
      }
      return tx.orcamento.update({ where: { id }, data: dadosOrcamento(req.body), include: INC_ORC });
    });
    registrar(req, 'Editou orçamento', `#${id}`);
    res.json(o);
  },
  remover: async (req, res) => {
    await prisma.orcamento.delete({ where: { id: Number(req.params.id) } });
    registrar(req, 'Excluiu orçamento', `#${req.params.id}`);
    res.status(204).end();
  },
  converter: async (req, res) => {
    const id = Number(req.params.id);
    const venda = await prisma.$transaction(async (tx) => {
      const o = await tx.orcamento.findUnique({ where: { id }, include: INC_ORC });
      if (!o) throw new HttpError(404, 'Orçamento não encontrado');
      if (o.status === 'CONVERTIDO') throw new HttpError(400, 'Orçamento já convertido');
      const v = await criarVenda(tx, { ...o, clienteNome: o.clienteNome || o.cliente?.nome, formaPagamento: req.body.formaPagamento, parcelas: req.body.parcelas, primeiroVencimento: req.body.primeiroVencimento, primeiraPaga: req.body.primeiraPaga }, req.usuario.nome);
      await tx.orcamento.update({ where: { id }, data: { status: 'CONVERTIDO', vendaId: v.id } });
      return v;
    });
    registrar(req, 'Converteu orçamento em venda', `Orçamento #${id} → Venda #${venda.id}`);
    res.status(201).json(venda);
  },
};

module.exports = { vendas, orcamentos };
