// Autenticação, usuários, registro de atividades e backup/restauração
const prisma = require('../prisma');
const { HttpError } = require('../lib/http');
const { hashSenha, conferirSenha, gerarToken, registrar } = require('../lib/auth');

const publico = ({ senhaHash, ...u }) => u;
const validarSenha = (s) => { if (!s || String(s).length < 6) throw new HttpError(400, 'A senha deve ter pelo menos 6 caracteres'); };
const validarEmail = (e) => { if (!/^\S+@\S+\.\S+$/.test(e || '')) throw new HttpError(400, 'E-mail inválido'); return e.toLowerCase().trim(); };

// Limite simples de tentativas de login por IP (5 erros em 5 minutos)
const tentativas = new Map();
function checarLimite(ip) {
  const t = tentativas.get(ip);
  if (t && t.n >= 5 && Date.now() - t.desde < 5 * 60000) throw new HttpError(429, 'Muitas tentativas. Aguarde 5 minutos.');
}
function contarErro(ip) {
  const t = tentativas.get(ip);
  if (!t || Date.now() - t.desde > 5 * 60000) tentativas.set(ip, { n: 1, desde: Date.now() });
  else t.n++;
}

// Nível das contas criadas pela tela "Criar conta" (autorizado pelo dono do sistema).
// Padrão: ADMIN. Para que novas contas sejam funcionários, coloque CADASTRO_PAPEL=FUNCIONARIO no .env
// "Criar conta" na tela de login: desligado por padrão. Para ligar (ex.: apresentação), coloque CADASTRO_ABERTO=sim no .env
const CADASTRO_ABERTO = ['sim', 'true', '1'].includes(String(process.env.CADASTRO_ABERTO || '').toLowerCase());
const PAPEL_CADASTRO = process.env.CADASTRO_PAPEL === 'FUNCIONARIO' ? 'FUNCIONARIO' : 'ADMIN';

const auth = {
  status: async (req, res) => res.json({ configurado: (await prisma.usuario.count()) > 0, cadastroAberto: CADASTRO_ABERTO }),

  // Primeiro acesso: cria o administrador (só funciona com o banco sem usuários)
  setup: async (req, res) => {
    if (await prisma.usuario.count()) throw new HttpError(400, 'Sistema já configurado');
    const { nome, email, senha } = req.body;
    if (!nome) throw new HttpError(400, 'Informe o nome');
    validarSenha(senha);
    const u = await prisma.usuario.create({ data: { nome, email: validarEmail(email), senhaHash: hashSenha(senha), papel: 'ADMIN' } });
    req.usuario = u;
    registrar(req, 'Configurou o sistema', 'Administrador criado');
    res.status(201).json({ token: gerarToken(u), usuario: publico(u) });
  },

  login: async (req, res) => {
    checarLimite(req.ip);
    const u = await prisma.usuario.findUnique({ where: { email: String(req.body.email || '').toLowerCase().trim() } });
    if (!u || !conferirSenha(String(req.body.senha || ''), u.senhaHash)) {
      contarErro(req.ip);
      throw new HttpError(401, 'E-mail ou senha incorretos');
    }
    if (!u.ativo) throw new HttpError(403, 'Usuário desativado. Fale com o administrador.');
    tentativas.delete(req.ip);
    req.usuario = u;
    registrar(req, 'Entrou no sistema');
    res.json({ token: gerarToken(u), usuario: publico(u) });
  },

  // Cadastro público: cria a conta já ativa e entra no sistema.
  // Cadastro público: cria um FUNCIONÁRIO ativo e já entra no sistema (financeiro, usuários e backup continuam só para ADMIN)
  registrar: async (req, res) => {
    if (!CADASTRO_ABERTO) throw new HttpError(403, 'Cadastro desativado. Peça ao administrador para criar seu acesso.');
    checarLimite(req.ip);
    if (!(await prisma.usuario.count())) throw new HttpError(400, 'Use a tela de primeiro acesso');
    const { nome, email, senha } = req.body;
    if (!nome || String(nome).trim().length < 2) throw new HttpError(400, 'Informe o nome');
    validarSenha(senha);
    const mail = validarEmail(email);
    contarErro(req.ip); // conta como tentativa para evitar cadastros em massa
    if (await prisma.usuario.findUnique({ where: { email: mail } })) throw new HttpError(409, 'Já existe um cadastro com esse e-mail');
    const u = await prisma.usuario.create({ data: { nome: String(nome).trim(), email: mail, senhaHash: hashSenha(senha), papel: PAPEL_CADASTRO } });
    req.usuario = u;
    registrar(req, 'Criou conta', u.email);
    res.status(201).json({ token: gerarToken(u), usuario: publico(u) });
  },

  me: (req, res) => res.json(req.usuario),

  trocarSenha: async (req, res) => {
    const u = await prisma.usuario.findUnique({ where: { id: req.usuario.id } });
    if (!conferirSenha(String(req.body.atual || ''), u.senhaHash)) throw new HttpError(400, 'Senha atual incorreta');
    validarSenha(req.body.nova);
    await prisma.usuario.update({ where: { id: u.id }, data: { senhaHash: hashSenha(req.body.nova) } });
    registrar(req, 'Trocou a própria senha');
    res.json({ ok: true });
  },
};

const ultimoAdmin = async (id) => (await prisma.usuario.count({ where: { papel: 'ADMIN', ativo: true, id: { not: id } } })) === 0;

const usuarios = {
  listar: async (req, res) => res.json((await prisma.usuario.findMany({ orderBy: { nome: 'asc' } })).map(publico)),
  criar: async (req, res) => {
    const { nome, email, senha, papel } = req.body;
    if (!nome) throw new HttpError(400, 'Informe o nome');
    validarSenha(senha);
    const u = await prisma.usuario.create({ data: { nome, email: validarEmail(email), senhaHash: hashSenha(senha), papel: papel === 'ADMIN' ? 'ADMIN' : 'FUNCIONARIO' } });
    registrar(req, 'Criou usuário', `${u.nome} (${u.papel})`);
    res.status(201).json(publico(u));
  },
  atualizar: async (req, res) => {
    const id = Number(req.params.id);
    const { nome, email, senha, papel, ativo } = req.body;
    const data = {};
    if (nome) data.nome = nome;
    if (email) data.email = validarEmail(email);
    if (senha) { validarSenha(senha); data.senhaHash = hashSenha(senha); }
    if (papel) data.papel = papel === 'ADMIN' ? 'ADMIN' : 'FUNCIONARIO';
    if (ativo !== undefined) data.ativo = ativo === true || ativo === 'true';
    if ((data.papel === 'FUNCIONARIO' || data.ativo === false) && await ultimoAdmin(id)) throw new HttpError(400, 'É preciso manter pelo menos um administrador ativo');
    const u = await prisma.usuario.update({ where: { id }, data });
    registrar(req, 'Editou usuário', u.nome);
    res.json(publico(u));
  },
  remover: async (req, res) => {
    const id = Number(req.params.id);
    if (id === req.usuario.id) throw new HttpError(400, 'Você não pode excluir o próprio usuário');
    if (await ultimoAdmin(id)) throw new HttpError(400, 'É preciso manter pelo menos um administrador ativo');
    await prisma.usuario.delete({ where: { id } });
    registrar(req, 'Excluiu usuário', `#${id}`);
    res.status(204).end();
  },
};

const logs = async (req, res) =>
  res.json(await prisma.log.findMany({ orderBy: { data: 'desc' }, take: Math.min(Number(req.query.limite) || 200, 1000) }));

// Ordem respeita as chaves estrangeiras (inserção); a exclusão usa a ordem inversa
const TABELAS = ['usuario', 'cliente', 'fornecedor', 'equipamento', 'produto', 'ordemServico', 'itemOS', 'historicoOS', 'fotoOS',
  'movimentacaoEstoque', 'venda', 'vendaItem', 'orcamento', 'orcamentoItem', 'lancamento', 'garantia', 'montagem', 'log'];
const nomeTabela = (m) => m[0].toUpperCase() + m.slice(1);

const backup = async (req, res) => {
  const dados = {};
  for (const t of TABELAS) dados[t] = await prisma[t].findMany({ orderBy: { id: 'asc' } });
  registrar(req, 'Gerou backup');
  res.setHeader('Content-Disposition', `attachment; filename="techos-backup-${new Date().toISOString().slice(0, 10)}.json"`);
  res.json({ sistema: 'TechOS', versao: 1, geradoEm: new Date(), dados });
};

const restaurar = async (req, res) => {
  const dados = req.body?.dados;
  if (req.body?.sistema !== 'TechOS' || !dados || !Array.isArray(dados.usuario) || !dados.usuario.some((u) => u.papel === 'ADMIN'))
    throw new HttpError(400, 'Arquivo de backup inválido');
  await prisma.$transaction(async (tx) => {
    for (const t of [...TABELAS].reverse()) await tx[t].deleteMany();
    for (const t of TABELAS) {
      if (dados[t]?.length) await tx[t].createMany({ data: dados[t] });
      await tx.$executeRawUnsafe(`SELECT setval(pg_get_serial_sequence('"${nomeTabela(t)}"', 'id'), COALESCE((SELECT MAX(id) FROM "${nomeTabela(t)}"), 0) + 1, false)`);
    }
  }, { timeout: 120000 });
  registrar(req, 'Restaurou backup', `Gerado em ${req.body.geradoEm}`);
  res.json({ ok: true });
};

module.exports = { auth, usuarios, logs, backup, restaurar };
