const prisma = require('../prisma');
const { crud } = require('../lib/crud');
const { HttpError } = require('../lib/http');
const { registrar } = require('../lib/auth');

const base = crud('cliente', {
  rotulo: 'cliente',
  campos: { nome: 'str!', telefone: 'str!', email: 'str', cpfCnpj: 'str', whatsapp: 'str', endereco: 'str', observacoes: 'str' },
  busca: ['nome', 'telefone', 'cpfCnpj', 'email', 'whatsapp'],
  orderBy: { nome: 'asc' },
  include: { _count: { select: { ordens: true, equipamentos: true, vendas: true } } },
});

// Ficha completa: equipamentos, histórico de manutenções, compras, orçamentos e garantias
base.buscar = async (req, res) => {
  const cliente = await prisma.cliente.findUnique({
    where: { id: Number(req.params.id) },
    include: {
      equipamentos: { orderBy: { id: 'desc' } },
      ordens: { orderBy: { dataEntrada: 'desc' } },
      vendas: { orderBy: { criadoEm: 'desc' }, include: { itens: true } },
      orcamentos: { orderBy: { criadoEm: 'desc' } },
      garantias: { orderBy: { fim: 'desc' } },
    },
  });
  if (!cliente) throw new HttpError(404, 'Cliente não encontrado');
  res.json(cliente);
};

base.remover = async (req, res) => {
  const id = Number(req.params.id);
  if (await prisma.ordemServico.count({ where: { clienteId: id } })) throw new HttpError(409, 'Cliente possui ordens de serviço');
  await prisma.cliente.delete({ where: { id } });
  registrar(req, 'Excluiu cliente', `#${id}`);
  res.status(204).end();
};

const equipamentos = crud('equipamento', {
  rotulo: 'equipamento',
  campos: { clienteId: 'id', tipo: 'str!', marca: 'str', modelo: 'str', numeroSerie: 'str', observacoes: 'str' },
  busca: ['tipo', 'marca', 'modelo', 'numeroSerie'],
  include: { cliente: { select: { id: true, nome: true } } },
  filtros: { clienteId: (v) => ({ clienteId: Number(v) }) },
});

module.exports = { ...base, equipamentos };
