// Autenticação sem dependências externas: senha com scrypt e token assinado com HMAC-SHA256
const crypto = require('crypto');
const prisma = require('../prisma');
const { HttpError } = require('./http');

const SECRET = process.env.AUTH_SECRET
  || crypto.createHash('sha256').update('techos:' + (process.env.DATABASE_URL || '')).digest('hex');
const VALIDADE_MS = 12 * 60 * 60 * 1000; // 12 horas

function hashSenha(senha) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(senha, salt, 64).toString('hex')}`;
}

function conferirSenha(senha, hash) {
  const [salt, key] = String(hash).split(':');
  if (!salt || !key) return false;
  const a = crypto.scryptSync(senha, salt, 64);
  const b = Buffer.from(key, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const assinar = (data) => crypto.createHmac('sha256', SECRET).update(data).digest('base64url');

function gerarToken(u) {
  const payload = Buffer.from(JSON.stringify({ id: u.id, exp: Date.now() + VALIDADE_MS })).toString('base64url');
  return `${payload}.${assinar(payload)}`;
}

function lerToken(token) {
  const [payload, sig] = String(token || '').split('.');
  if (!payload || !sig) return null;
  const esperado = assinar(payload);
  if (sig.length !== esperado.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(esperado))) return null;
  const dados = JSON.parse(Buffer.from(payload, 'base64url').toString());
  return dados.exp > Date.now() ? dados : null;
}

async function autenticar(req, res, next) {
  try {
    const dados = lerToken((req.headers.authorization || '').replace(/^Bearer /, ''));
    if (!dados) throw new HttpError(401, 'Sessão expirada. Entre novamente.');
    const u = await prisma.usuario.findUnique({ where: { id: dados.id } });
    if (!u || !u.ativo) throw new HttpError(401, 'Usuário inativo');
    req.usuario = { id: u.id, nome: u.nome, email: u.email, papel: u.papel };
    next();
  } catch (e) { next(e); }
}

const somenteAdmin = (req, res, next) =>
  req.usuario?.papel === 'ADMIN' ? next() : next(new HttpError(403, 'Acesso restrito ao administrador'));

const registrar = (req, acao, detalhe) =>
  prisma.log.create({ data: { usuario: req.usuario?.nome || null, acao, detalhe: detalhe ? String(detalhe).slice(0, 500) : null } })
    .catch(() => {});

module.exports = { hashSenha, conferirSenha, gerarToken, autenticar, somenteAdmin, registrar };
