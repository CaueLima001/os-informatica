const prisma = require('../prisma');
const { crud, limpar } = require('../lib/crud');
const { HttpError } = require('../lib/http');
const { registrar } = require('../lib/auth');
const { movimentar } = require('../lib/estoque');

const CAMPOS = {
  nome: 'str!', sku: 'str', categoria: 'str!', marca: 'str', custo: 'num', preco: 'num',
  estoqueMinimo: 'int', garantiaMeses: 'int', ativo: 'bool', fornecedorId: 'id',
};

const produtos = crud('produto', {
  rotulo: 'produto',
  campos: CAMPOS,
  busca: ['nome', 'sku', 'marca', 'categoria'],
  orderBy: { nome: 'asc' },
  include: { fornecedor: { select: { id: true, nome: true } } },
  filtros: {
    categoria: (v) => ({ categoria: v }),
    ativos: () => ({ ativo: true }),
  },
});

// Cria o produto e registra o estoque inicial como movimentação
produtos.criar = async (req, res) => {
  const data = limpar({ ativo: true, ...req.body }, CAMPOS);
  const inicial = parseInt(req.body.quantidade, 10) || 0;
  const p = await prisma.$transaction(async (tx) => {
    const novo = await tx.produto.create({ data });
    if (inicial > 0) await movimentar(tx, novo.id, 'ENTRADA', inicial, 'Estoque inicial', req.usuario.nome);
    return tx.produto.findUnique({ where: { id: novo.id } });
  });
  registrar(req, 'Cadastrou produto', p.nome);
  res.status(201).json(p);
};

// Edição: se a quantidade mudar, registra a diferença como movimentação (ajuste manual)
produtos.atualizar = async (req, res) => {
  const id = Number(req.params.id);
  const data = limpar(req.body, CAMPOS, true);
  const p = await prisma.$transaction(async (tx) => {
    const atual = await tx.produto.findUnique({ where: { id } });
    if (!atual) throw new HttpError(404, 'Produto não encontrado');
    await tx.produto.update({ where: { id }, data });
    if (req.body.quantidade !== undefined && req.body.quantidade !== '') {
      const nova = parseInt(req.body.quantidade, 10);
      if (isNaN(nova) || nova < 0) throw new HttpError(400, 'Quantidade inválida');
      const dif = nova - atual.quantidade;
      if (dif) await movimentar(tx, id, dif > 0 ? 'ENTRADA' : 'SAIDA', Math.abs(dif), 'Ajuste manual na edição', req.usuario.nome);
    }
    return tx.produto.findUnique({ where: { id } });
  });
  registrar(req, 'Editou produto', p.nome);
  res.json(p);
};

produtos.remover = async (req, res) => {
  const id = Number(req.params.id);
  if (await prisma.movimentacaoEstoque.count({ where: { produtoId: id } }))
    throw new HttpError(409, 'Produto possui movimentações. Desative-o em vez de excluir.');
  await prisma.produto.delete({ where: { id } });
  registrar(req, 'Excluiu produto', `#${id}`);
  res.status(204).end();
};

const movimentarProduto = async (req, res) => {
  const { tipo, quantidade, motivo } = req.body;
  if (!['ENTRADA', 'SAIDA'].includes(tipo)) throw new HttpError(400, 'Tipo inválido');
  const p = await prisma.$transaction((tx) => movimentar(tx, req.params.id, tipo, quantidade, motivo || 'Ajuste manual', req.usuario.nome));
  registrar(req, `${tipo === 'ENTRADA' ? 'Entrada' : 'Saída'} de estoque`, `${quantidade}x ${p.nome}`);
  res.json(await prisma.produto.findUnique({ where: { id: p.id } }));
};

const movimentos = async (req, res) => {
  const where = req.query.produtoId ? { produtoId: Number(req.query.produtoId) } : {};
  res.json(await prisma.movimentacaoEstoque.findMany({
    where, include: { produto: { select: { nome: true } } }, orderBy: { data: 'desc' }, take: 300,
  }));
};

const fornecedores = crud('fornecedor', {
  rotulo: 'fornecedor',
  campos: { nome: 'str!', cnpj: 'str', telefone: 'str', email: 'str', contato: 'str' },
  busca: ['nome', 'cnpj', 'contato'],
  orderBy: { nome: 'asc' },
  include: { _count: { select: { produtos: true } } },
});

module.exports = { produtos, fornecedores, movimentarProduto, movimentos };
