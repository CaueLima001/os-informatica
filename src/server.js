require('dotenv').config();
const express = require('express');
const path = require('path');
const { errorHandler } = require('./lib/http');
const { autenticar } = require('./lib/auth');

const app = express();
app.disable('x-powered-by');
// Atrás de proxy na nuvem (Render etc.), usa o IP real do cliente no limite de tentativas de login
if (process.env.RENDER || process.env.TRUST_PROXY) app.set('trust proxy', 1);
app.use(express.json({ limit: '25mb' }));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
});
// no-cache: o navegador sempre confere se há versão nova dos arquivos do frontend
app.use(express.static(path.join(__dirname, '..', 'public'), { setHeaders: (res) => res.setHeader('Cache-Control', 'no-cache') }));

// Bibliotecas do frontend (React + htm) servidas direto do node_modules, sem build
const nm = path.join(__dirname, '..', 'node_modules');
['react/umd', 'react-dom/umd', 'htm/dist'].forEach((d) => app.use('/vendor', express.static(path.join(nm, d))));

// Autenticação e administração (contém as rotas públicas de login)
app.use('/api', require('./routes/adminRoutes'));

// Todas as demais rotas da API exigem login
app.use('/api', autenticar);
['clienteRoutes', 'ordemRoutes', 'estoqueRoutes', 'vendaRoutes', 'financeiroRoutes', 'painelRoutes']
  .forEach((r) => app.use('/api', require(`./routes/${r}`)));

app.use('/api', (req, res) => res.status(404).json({ erro: 'Rota não encontrada' }));
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`TechOS rodando em http://localhost:${PORT}`));
