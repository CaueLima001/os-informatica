// Dashboard, relatórios, garantias e montagens
const prisma = require('../prisma');
const { crud } = require('../lib/crud');
const { HttpError } = require('../lib/http');
const { mesRange } = require('./financeiroController');

const mesAtual = () => mesRange();

const dashboard = async (req, res) => {
  const mes = mesAtual();
  const hoje = new Date();
  const em30 = new Date(Date.now() + 30 * 86400000);
  const seisMeses = new Date(hoje.getFullYear(), hoje.getMonth() - 5, 1);
  const [clientes, emManutencao, porStatus, orcPendentes, vendasMes, receitasMes, concluidasMes, produtos, garantias, vencidas, aguardando, lancs6] = await Promise.all([
    prisma.cliente.count(),
    prisma.ordemServico.count({ where: { status: { notIn: ['CONCLUIDO', 'ENTREGUE'] } } }),
    prisma.ordemServico.groupBy({ by: ['status'], _count: true }),
    prisma.orcamento.count({ where: { status: { in: ['ABERTO', 'APROVADO'] } } }),
    prisma.venda.aggregate({ where: { criadoEm: mes }, _count: true, _sum: { total: true } }),
    prisma.lancamento.aggregate({ where: { tipo: 'RECEITA', pago: true, dataPagamento: mes }, _sum: { valor: true } }),
    prisma.historicoOS.count({ where: { status: 'CONCLUIDO', data: mes } }),
    prisma.produto.findMany({ where: { ativo: true }, select: { id: true, nome: true, quantidade: true, estoqueMinimo: true } }),
    prisma.garantia.findMany({ where: { fim: { gte: hoje, lte: em30 } }, include: { cliente: { select: { nome: true } } }, orderBy: { fim: 'asc' } }),
    prisma.lancamento.findMany({ where: { pago: false, vencimento: { lt: hoje } }, orderBy: { vencimento: 'asc' } }),
    prisma.ordemServico.findMany({ where: { status: 'AGUARDANDO_APROVACAO' }, include: { cliente: { select: { nome: true } } } }),
    prisma.lancamento.findMany({ where: { pago: true, dataPagamento: { gte: seisMeses } }, select: { tipo: true, valor: true, dataPagamento: true, vendaId: true, ordemId: true } }),
  ]);

  const meses = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
    meses.push({ chave: d.toISOString().slice(0, 7), rotulo: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''), vendas: 0, servicos: 0, despesas: 0 });
  }
  for (const l of lancs6) {
    const m = meses.find((x) => x.chave === l.dataPagamento.toISOString().slice(0, 7));
    if (!m) continue;
    if (l.tipo === 'DESPESA') m.despesas += Number(l.valor);
    else if (l.ordemId) m.servicos += Number(l.valor);
    else m.vendas += Number(l.valor);
  }

  const admin = req.usuario.papel === 'ADMIN';
  const alertas = [
    ...produtos.filter((p) => p.quantidade <= p.estoqueMinimo).map((p) => ({ tipo: 'estoque', texto: `Estoque baixo: ${p.nome} (${p.quantidade} un.)`, link: 'estoque' })),
    ...garantias.map((g) => ({ tipo: 'garantia', texto: `Garantia vence em ${g.fim.toLocaleDateString('pt-BR')}: ${g.descricao}${g.cliente ? ` - ${g.cliente.nome}` : ''}`, link: 'garantias' })),
    ...aguardando.map((o) => ({ tipo: 'os', texto: `OS #${o.id} aguardando aprovação de ${o.cliente.nome}`, link: 'os' })),
    ...(admin ? vencidas.map((l) => ({ tipo: 'financeiro', texto: `Conta vencida: ${l.descricao} (R$ ${Number(l.valor).toFixed(2)})`, link: 'financeiro' })) : []),
  ];

  res.json({
    clientes, emManutencao, orcPendentes,
    vendasMes: vendasMes._count, vendasMesTotal: Number(vendasMes._sum.total || 0),
    faturamentoMes: Number(receitasMes._sum.valor || 0),
    concluidasMes,
    porStatus: Object.fromEntries(porStatus.map((s) => [s.status, s._count])),
    meses, alertas,
  });
};

// Relatórios tabulares (o frontend exporta para CSV/Excel e imprime em PDF)
const relatorio = async (req, res) => {
  const { tipo } = req.params;
  const ini = req.query.inicio ? new Date(req.query.inicio) : new Date(Date.now() - 30 * 86400000);
  const fim = req.query.fim ? new Date(`${req.query.fim}T23:59:59`) : new Date();
  const periodo = { gte: ini, lte: fim };
  const dt = (d) => (d ? new Date(d).toLocaleDateString('pt-BR') : '');
  const n = (v) => Number(v || 0);
  let colunas, linhas, totais = {};

  if (tipo === 'vendas') {
    const vs = await prisma.venda.findMany({ where: { criadoEm: periodo }, include: { cliente: true, itens: true }, orderBy: { criadoEm: 'asc' } });
    colunas = ['Venda', 'Data', 'Cliente', 'Itens', 'Pagamento', 'Subtotal', 'Desconto', 'Total', 'Custo', 'Lucro'];
    linhas = vs.map((v) => [`#${v.id}`, dt(v.criadoEm), v.cliente?.nome || v.clienteNome || 'Consumidor', v.itens.length, v.formaPagamento, n(v.subtotal), n(v.desconto), n(v.total), n(v.custoTotal), n(v.total) - n(v.custoTotal)]);
  } else if (tipo === 'servicos') {
    const os = await prisma.ordemServico.findMany({ where: { dataEntrada: periodo }, include: { cliente: true, itens: true }, orderBy: { dataEntrada: 'asc' } });
    colunas = ['OS', 'Entrada', 'Saída', 'Cliente', 'Equipamento', 'Status', 'Mão de obra', 'Peças', 'Total'];
    linhas = os.map((o) => [`#${o.id}`, dt(o.dataEntrada), dt(o.dataSaida), o.cliente.nome, [o.equipamento, o.marca, o.modelo].filter(Boolean).join(' '), o.status, n(o.maoDeObra), n(o.valor) - n(o.maoDeObra), n(o.valor)]);
  } else if (tipo === 'financeiro') {
    if (req.usuario.papel !== 'ADMIN') throw new HttpError(403, 'Acesso restrito ao administrador');
    const ls = await prisma.lancamento.findMany({ where: { vencimento: periodo }, orderBy: { vencimento: 'asc' } });
    colunas = ['Vencimento', 'Tipo', 'Categoria', 'Descrição', 'Situação', 'Pago em', 'Valor'];
    linhas = ls.map((l) => [dt(l.vencimento), l.tipo, l.categoria, l.descricao, l.pago ? 'Pago' : 'Pendente', dt(l.dataPagamento), (l.tipo === 'DESPESA' ? -1 : 1) * n(l.valor)]);
  } else if (tipo === 'estoque') {
    const ps = await prisma.produto.findMany({ where: { ativo: true }, orderBy: { nome: 'asc' } });
    colunas = ['Produto', 'SKU', 'Categoria', 'Qtd', 'Mínimo', 'Custo', 'Preço', 'Valor em estoque (custo)', 'Situação'];
    linhas = ps.map((p) => [p.nome, p.sku || '', p.categoria, p.quantidade, p.estoqueMinimo, n(p.custo), n(p.preco), n(p.custo) * p.quantidade, p.quantidade <= p.estoqueMinimo ? 'Repor' : 'OK']);
  } else throw new HttpError(404, 'Relatório inexistente');

  colunas.forEach((c, i) => { if (linhas.length && linhas.every((l) => typeof l[i] === 'number') && !['Itens', 'Qtd', 'Mínimo'].includes(c)) totais[i] = linhas.reduce((s, l) => s + l[i], 0); });
  res.json({ colunas, linhas, totais, inicio: ini, fim });
};

const garantias = crud('garantia', {
  rotulo: 'garantia',
  campos: { clienteId: 'id', tipo: 'str!', descricao: 'str!', inicio: 'date', fim: 'date', observacoes: 'str' },
  busca: ['descricao', 'observacoes'],
  orderBy: { fim: 'asc' },
  include: { cliente: { select: { id: true, nome: true } } },
  filtros: {
    situacao: (v) => (v === 'vencidas' ? { fim: { lt: new Date() } } : v === 'vencendo' ? { fim: { gte: new Date(), lte: new Date(Date.now() + 30 * 86400000) } } : { fim: { gte: new Date() } }),
    clienteId: (v) => ({ clienteId: Number(v) }),
  },
});

const montagens = crud('montagem', {
  rotulo: 'montagem',
  campos: { nome: 'str!', clienteId: 'id', componentes: 'json', margem: 'num', observacoes: 'str' },
  busca: ['nome'],
  include: { cliente: { select: { id: true, nome: true } } },
});

module.exports = { dashboard, relatorio, garantias, montagens };
