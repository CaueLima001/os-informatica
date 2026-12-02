const prisma = require('../prisma');
const { crud, limpar } = require('../lib/crud');
const { HttpError } = require('../lib/http');
const { registrar } = require('../lib/auth');

const mesRange = (mes) => {
  const [a, m] = (mes || new Date().toISOString().slice(0, 7)).split('-').map(Number);
  return { gte: new Date(a, m - 1, 1), lt: new Date(a, m, 1) };
};

const CAMPOS = { tipo: 'str!', categoria: 'str!', descricao: 'str!', valor: 'num', vencimento: 'date', pago: 'bool', dataPagamento: 'date', fixa: 'bool' };

const lancamentos = crud('lancamento', {
  rotulo: 'lançamento',
  campos: CAMPOS,
  busca: ['descricao', 'categoria'],
  orderBy: { vencimento: 'asc' },
  filtros: {
    tipo: (v) => ({ tipo: v }),
    pago: (v) => ({ pago: v === 'true' }),
    mes: (v) => ({ vencimento: mesRange(v) }),
  },
});

const validar = (d) => {
  if (d.tipo && !['RECEITA', 'DESPESA'].includes(d.tipo)) throw new HttpError(400, 'Tipo inválido');
  if (d.pago && !d.dataPagamento) d.dataPagamento = new Date();
  if (d.pago === false) d.dataPagamento = null;
  return d;
};

lancamentos.criar = async (req, res) => {
  const d = validar(limpar(req.body, CAMPOS));
  if (!d.vencimento || isNaN(d.vencimento)) throw new HttpError(400, 'Informe o vencimento');
  const l = await prisma.lancamento.create({ data: d });
  registrar(req, 'Criou lançamento', `${l.tipo} ${l.descricao}`);
  res.status(201).json(l);
};

lancamentos.atualizar = async (req, res) => {
  const l = await prisma.lancamento.update({ where: { id: Number(req.params.id) }, data: validar(limpar(req.body, CAMPOS, true)) });
  registrar(req, 'Editou lançamento', `#${l.id}`);
  res.json(l);
};

const pagar = async (req, res) => {
  const atual = await prisma.lancamento.findUnique({ where: { id: Number(req.params.id) } });
  if (!atual) throw new HttpError(404, 'Lançamento não encontrado');
  const l = await prisma.lancamento.update({ where: { id: atual.id }, data: { pago: !atual.pago, dataPagamento: atual.pago ? null : new Date() } });
  registrar(req, l.pago ? 'Baixou lançamento' : 'Reabriu lançamento', `#${l.id}`);
  res.json(l);
};

// Resumo do mês: fluxo de caixa, contas, lucro bruto e líquido
const resumo = async (req, res) => {
  const periodo = mesRange(req.query.mes);
  const [pagos, pendentes, vendas, ordens, vencidas] = await Promise.all([
    prisma.lancamento.findMany({ where: { pago: true, dataPagamento: periodo } }),
    prisma.lancamento.findMany({ where: { pago: false, vencimento: periodo } }),
    prisma.venda.findMany({ where: { criadoEm: periodo } }),
    prisma.ordemServico.findMany({ where: { status: 'ENTREGUE', dataSaida: periodo }, include: { itens: true } }),
    prisma.lancamento.count({ where: { pago: false, vencimento: { lt: new Date() } } }),
  ]);
  const soma = (arr, f = () => true) => arr.filter(f).reduce((s, l) => s + Number(l.valor), 0);
  const entradas = soma(pagos, (l) => l.tipo === 'RECEITA');
  const saidas = soma(pagos, (l) => l.tipo === 'DESPESA');
  const receitaVendas = vendas.reduce((s, v) => s + Number(v.total), 0);
  const custoVendas = vendas.reduce((s, v) => s + Number(v.custoTotal), 0);
  const receitaOS = ordens.reduce((s, o) => s + Number(o.valor), 0);
  const custoOS = ordens.reduce((s, o) => s + o.itens.reduce((a, i) => a + Number(i.custoUnit) * i.quantidade, 0), 0);
  const lucroBruto = receitaVendas - custoVendas + receitaOS - custoOS;

  const dias = {};
  for (const l of pagos) {
    const d = l.dataPagamento.toISOString().slice(0, 10);
    dias[d] = dias[d] || { entradas: 0, saidas: 0 };
    dias[d][l.tipo === 'RECEITA' ? 'entradas' : 'saidas'] += Number(l.valor);
  }
  res.json({
    entradas, saidas, saldo: entradas - saidas,
    aReceber: soma(pendentes, (l) => l.tipo === 'RECEITA'),
    aPagar: soma(pendentes, (l) => l.tipo === 'DESPESA'),
    vencidas,
    lucroBruto,
    lucroLiquido: lucroBruto - saidas,
    despesasFixas: soma(pagos, (l) => l.tipo === 'DESPESA' && l.fixa),
    despesasVariaveis: soma(pagos, (l) => l.tipo === 'DESPESA' && !l.fixa),
    fluxo: Object.entries(dias).sort().map(([data, v]) => ({ data, ...v })),
  });
};

module.exports = { lancamentos, pagar, resumo, mesRange };
