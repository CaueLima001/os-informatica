const prisma = require('../prisma');
const { HttpError } = require('../lib/http');
const { registrar } = require('../lib/auth');
const { limpar } = require('../lib/crud');
const { prepararItens, estornar, somaItens, addDias } = require('../lib/estoque');

const STATUS = ['RECEBIDO', 'EM_DIAGNOSTICO', 'AGUARDANDO_APROVACAO', 'EM_MANUTENCAO', 'CONCLUIDO', 'ENTREGUE'];
const CAMPOS = {
  clienteId: 'id', equipamentoId: 'id', equipamento: 'str', marca: 'str', modelo: 'str', numeroSerie: 'str',
  acessorios: 'str', defeito: 'str', diagnostico: 'str', servico: 'str', maoDeObra: 'num', garantiaDias: 'int',
};
const INCLUDE = { cliente: true, itens: true, historico: { orderBy: { data: 'asc' } } };

const listar = async (req, res) => {
  const { status, q, clienteId } = req.query;
  const where = {};
  if (STATUS.includes(status)) where.status = status;
  if (status === 'ABERTAS') where.status = { notIn: ['CONCLUIDO', 'ENTREGUE'] };
  if (clienteId) where.clienteId = Number(clienteId);
  if (q) {
    const c = { contains: q, mode: 'insensitive' };
    where.OR = [{ equipamento: c }, { marca: c }, { modelo: c }, { defeito: c }, { cliente: { nome: c } }];
    if (/^\d+$/.test(q)) where.OR.push({ id: Number(q) });
  }
  res.json(await prisma.ordemServico.findMany({ where, include: { cliente: true, itens: true }, orderBy: { dataEntrada: 'desc' } }));
};

const buscar = async (req, res) => {
  const ordem = await prisma.ordemServico.findUnique({ where: { id: Number(req.params.id) }, include: INCLUDE });
  if (!ordem) throw new HttpError(404, 'Ordem não encontrada');
  res.json(ordem);
};

const criar = async (req, res) => {
  const b = req.body;
  if (!b.clienteId || !b.equipamento || !b.defeito) throw new HttpError(400, 'Cliente, equipamento e defeito são obrigatórios');
  if (b.maoDeObra === undefined && b.valor !== undefined) b.maoDeObra = b.valor; // compatibilidade com a versão anterior
  const data = limpar(b, CAMPOS);
  const ordem = await prisma.$transaction(async (tx) => {
    const os = await tx.ordemServico.create({ data: { ...data, historico: { create: { status: 'RECEBIDO', usuario: req.usuario.nome, observacao: 'Equipamento recebido' } } } });
    const itens = await prepararItens(tx, b.itens, { baixar: true, motivo: `OS #${os.id}`, usuario: req.usuario.nome });
    if (itens.length) await tx.itemOS.createMany({ data: itens.map(({ tipo, ...i }) => ({ ...i, ordemId: os.id })) });
    return tx.ordemServico.update({ where: { id: os.id }, data: { valor: Number(data.maoDeObra || 0) + somaItens(itens) }, include: INCLUDE });
  });
  registrar(req, 'Abriu OS', `#${ordem.id} - ${ordem.equipamento}`);
  res.status(201).json(ordem);
};

const atualizar = async (req, res) => {
  const id = Number(req.params.id);
  const b = req.body;
  if (b.status && !STATUS.includes(b.status)) throw new HttpError(400, 'Status inválido');
  const ordem = await prisma.$transaction(async (tx) => {
    const atual = await tx.ordemServico.findUnique({ where: { id }, include: { itens: true } });
    if (!atual) throw new HttpError(404, 'Ordem não encontrada');
    const data = limpar(b, CAMPOS, true);
    let itens = atual.itens;

    if (Array.isArray(b.itens)) {
      await estornar(tx, atual.itens, `Estorno OS #${id}`, req.usuario.nome);
      await tx.itemOS.deleteMany({ where: { ordemId: id } });
      itens = await prepararItens(tx, b.itens, { baixar: true, motivo: `OS #${id}`, usuario: req.usuario.nome });
      if (itens.length) await tx.itemOS.createMany({ data: itens.map(({ tipo, ...i }) => ({ ...i, ordemId: id })) });
    }
    const mao = data.maoDeObra !== undefined ? data.maoDeObra : Number(atual.maoDeObra);
    data.valor = mao + somaItens(itens);

    if (b.status && b.status !== atual.status) {
      data.status = b.status;
      await tx.historicoOS.create({ data: { ordemId: id, status: b.status, usuario: req.usuario.nome, observacao: b.observacao || null } });
      if (b.status === 'ENTREGUE') {
        const saida = new Date();
        data.dataSaida = saida;
        const dias = data.garantiaDias ?? atual.garantiaDias;
        if (dias > 0) {
          await tx.garantia.create({ data: { clienteId: atual.clienteId, tipo: 'SERVICO', ordemId: id, descricao: `OS #${id} - ${atual.equipamento}`, inicio: saida, fim: addDias(saida, dias) } });
        }
        if (data.valor > 0) {
          await tx.lancamento.create({ data: { tipo: 'RECEITA', categoria: 'Serviços', descricao: `OS #${id} - ${atual.equipamento}`, valor: data.valor, vencimento: saida, pago: true, dataPagamento: saida, ordemId: id } });
        }
      }
    }
    return tx.ordemServico.update({ where: { id }, data, include: INCLUDE });
  });
  registrar(req, b.status ? `OS #${id}: ${b.status}` : 'Editou OS', `#${id}`);
  res.json(ordem);
};

const remover = async (req, res) => {
  const id = Number(req.params.id);
  await prisma.$transaction(async (tx) => {
    const atual = await tx.ordemServico.findUnique({ where: { id }, include: { itens: true } });
    if (!atual) throw new HttpError(404, 'Ordem não encontrada');
    await estornar(tx, atual.itens, `Exclusão OS #${id}`, req.usuario.nome);
    await tx.garantia.deleteMany({ where: { ordemId: id } });
    await tx.lancamento.deleteMany({ where: { ordemId: id } });
    await tx.ordemServico.delete({ where: { id } });
  });
  registrar(req, 'Excluiu OS', `#${id}`);
  res.status(204).end();
};

// ---------- Fotos do equipamento ----------
const MAX_FOTO = 3 * 1024 * 1024; // ~3 MB por foto (já reduzida no navegador)

const fotos = {
  listar: async (req, res) => {
    res.json(await prisma.fotoOS.findMany({ where: { ordemId: Number(req.params.id) }, orderBy: { criadoEm: 'asc' } }));
  },
  criar: async (req, res) => {
    const ordemId = Number(req.params.id);
    const { dados, legenda } = req.body;
    if (typeof dados !== 'string' || !/^data:image\/(jpeg|png|webp);base64,/.test(dados)) throw new HttpError(400, 'Imagem inválida');
    if (dados.length > MAX_FOTO) throw new HttpError(413, 'Foto muito grande');
    if (!(await prisma.ordemServico.findUnique({ where: { id: ordemId } }))) throw new HttpError(404, 'Ordem não encontrada');
    if ((await prisma.fotoOS.count({ where: { ordemId } })) >= 12) throw new HttpError(400, 'Limite de 12 fotos por OS');
    const f = await prisma.fotoOS.create({ data: { ordemId, dados, legenda: legenda ? String(legenda).slice(0, 120) : null } });
    registrar(req, 'Adicionou foto na OS', `#${ordemId}`);
    res.status(201).json(f);
  },
  remover: async (req, res) => {
    const f = await prisma.fotoOS.findUnique({ where: { id: Number(req.params.fid) } });
    if (!f || f.ordemId !== Number(req.params.id)) throw new HttpError(404, 'Foto não encontrada');
    await prisma.fotoOS.delete({ where: { id: f.id } });
    registrar(req, 'Excluiu foto da OS', `#${f.ordemId}`);
    res.status(204).end();
  },
};

module.exports = { listar, buscar, criar, atualizar, remover, fotos, STATUS };
