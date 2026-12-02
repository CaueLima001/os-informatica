// Erros HTTP e wrapper para handlers async com tratamento central de erros do Prisma
class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const PRISMA = {
  P2025: [404, 'Registro não encontrado'],
  P2003: [409, 'Registro vinculado a outros dados'],
  P2002: [409, 'Já existe um registro com esse valor'],
};

function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) return res.status(err.status).json({ erro: err.message });
  if (PRISMA[err.code]) return res.status(PRISMA[err.code][0]).json({ erro: PRISMA[err.code][1] });
  if (err.type === 'entity.too.large') return res.status(413).json({ erro: 'Arquivo muito grande' });
  console.error(err);
  res.status(500).json({ erro: 'Erro interno do servidor' });
}

module.exports = { HttpError, h, errorHandler };
