// TechOS — aplicação principal: login, layout com menu lateral, tema e navegação
import { html, useState, useEffect, api, sessao, prefs, Icon, Avatar, Toasts, Modal, Campo, useForm, toast } from './js/core.js';
import Dashboard from './js/pages/dashboard.js';
import Clientes from './js/pages/clientes.js';
import Ordens from './js/pages/os.js';
import { Orcamentos, Vendas } from './js/pages/comercial.js';
import { Produtos, Movimentacoes, Fornecedores } from './js/pages/estoque.js';
import Financeiro from './js/pages/financeiro.js';
import { Garantias, Relatorios } from './js/pages/gestao.js';
import Ferramentas from './js/pages/ferramentas.js';
import Montagem from './js/pages/montagem.js';
import { Usuarios, Atividades, Backup } from './js/pages/admin.js';

// [rota, rótulo, ícone, componente, somente admin]
const MENU = [
  ['Principal', [['dashboard', 'Dashboard', 'grid', Dashboard]]],
  ['Atendimento', [['os', 'Ordens de serviço', 'tool', Ordens], ['clientes', 'Clientes', 'users', Clientes], ['orcamentos', 'Orçamentos', 'file', Orcamentos], ['vendas', 'Vendas', 'cart', Vendas]]],
  ['Estoque', [['estoque', 'Produtos', 'box', Produtos], ['movimentos', 'Movimentações', 'swap', Movimentacoes], ['fornecedores', 'Fornecedores', 'truck', Fornecedores]]],
  ['Gestão', [['financeiro', 'Financeiro', 'wallet', Financeiro, true], ['garantias', 'Garantias', 'shield', Garantias], ['relatorios', 'Relatórios', 'chart', Relatorios]]],
  ['Bancada', [['ferramentas', 'Ferramentas técnicas', 'cpu', Ferramentas], ['montagem', 'Montagem de PC', 'monitor', Montagem]]],
  ['Administração', [['usuarios', 'Usuários', 'lock', Usuarios, true], ['atividades', 'Atividades', 'activity', Atividades, true], ['backup', 'Backup e ajustes', 'db', Backup, true]]],
];
const ROTAS = Object.fromEntries(MENU.flatMap(([, itens]) => itens.map((i) => [i[0], i])));

function useTema() {
  const [tema, setTema] = useState(prefs.get('techos_tema') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  useEffect(() => { document.documentElement.dataset.theme = tema; prefs.set('techos_tema', tema); }, [tema]);
  return [tema, () => setTema(tema === 'dark' ? 'light' : 'dark')];
}

function Login({ onEntrar }) {
  const [configurado, setConfigurado] = useState(null);
  const [cadastroAberto, setCadastroAberto] = useState(false);
  const [modo, setModo] = useState('login'); // login | registro
  const [v, set, setV] = useForm({});
  const [enviando, setEnviando] = useState(false);
  useEffect(() => { api('/auth/status').then((r) => { setConfigurado(r.configurado); setCadastroAberto(!!r.cadastroAberto); }).catch(() => {}); }, []);
  const setup = !configurado;
  const cadastro = setup || modo === 'registro';
  const trocar = (m) => { setModo(m); setV({ email: v.email }); };
  const enviar = async (e) => {
    e.preventDefault();
    if (cadastro && v.senha !== v.confirma) return toast('As senhas não conferem', 'err');
    setEnviando(true);
    try {
      const rota = setup ? '/auth/setup' : modo === 'registro' ? '/auth/registrar' : '/auth/login';
      const r = await api(rota, { method: 'POST', body: v });
      sessao.salvar(r.token, r.usuario);
      onEntrar();
    } catch {} finally { setEnviando(false); }
  };
  if (configurado === null) return html`<div className="login"><div className="spin"></div></div>`;
  const marca = html`<div className="brand"><div className="logo"><${Icon} id="monitor" /></div><div>TechOS<small>Gestão para informática</small></div></div>`;
  const texto = setup ? 'Primeiro acesso: crie a conta do administrador.' : modo === 'registro' ? 'Crie sua conta para acessar o sistema.' : 'Entre com seu usuário para continuar.';
  return html`
    <div className="login"><div className="card">
      ${marca}
      <p className="muted" style=${{ textAlign: 'center' }}>${texto}</p>
      <form onSubmit=${enviar}>
        ${cadastro && html`<${Campo} f=${{ name: 'nome', label: 'Seu nome', required: true }} valor=${v.nome} onChange=${set} />`}
        <${Campo} f=${{ name: 'email', label: 'E-mail', type: 'email', required: true }} valor=${v.email} onChange=${set} />
        <${Campo} f=${{ name: 'senha', label: 'Senha', type: 'password', required: true, hint: cadastro ? 'Mínimo 6 caracteres' : '' }} valor=${v.senha} onChange=${set} />
        ${cadastro && html`<${Campo} f=${{ name: 'confirma', label: 'Confirmar senha', type: 'password', required: true }} valor=${v.confirma} onChange=${set} />`}
        <button className="btn btn-p" disabled=${enviando}>${enviando ? 'Aguarde...' : setup ? 'Criar administrador e entrar' : modo === 'registro' ? 'Criar conta e entrar' : 'Entrar'}</button>
      </form>
      ${!setup && cadastroAberto && html`<p className="muted" style=${{ textAlign: 'center', marginTop: 16, fontSize: 13 }}>
        ${modo === 'login'
          ? html`Não tem conta? <a href="#" onClick=${(e) => { e.preventDefault(); trocar('registro'); }}>Criar conta</a>`
          : html`Já tem conta? <a href="#" onClick=${(e) => { e.preventDefault(); trocar('login'); }}>Entrar</a>`}
      </p>`}
    </div></div>`;
}

function TrocarSenha({ onClose }) {
  const [v, set] = useForm({});
  const enviar = async (e) => {
    e.preventDefault();
    if (v.nova !== v.confirma) return toast('As senhas não conferem', 'err');
    try { await api('/auth/senha', { method: 'POST', body: v }); toast('Senha alterada'); onClose(); } catch {}
  };
  return html`<${Modal} titulo="Trocar senha" onClose=${onClose}><form onSubmit=${enviar}><div className="fgrid">
    <${Campo} f=${{ name: 'atual', label: 'Senha atual', type: 'password', required: true, col: 6 }} valor=${v.atual} onChange=${set} />
    <${Campo} f=${{ name: 'nova', label: 'Nova senha', type: 'password', required: true, col: 3 }} valor=${v.nova} onChange=${set} />
    <${Campo} f=${{ name: 'confirma', label: 'Confirmar', type: 'password', required: true, col: 3 }} valor=${v.confirma} onChange=${set} />
  </div><div className="modal-f" style=${{ margin: '20px -20px -20px' }}><button className="btn btn-p">Salvar</button></div></form><//>`;
}

function lerHash() {
  const [rota, q] = location.hash.slice(2).split('?');
  return { rota: ROTAS[rota] ? rota : 'dashboard', params: Object.fromEntries(new URLSearchParams(q || '')) };
}

function App() {
  const [logado, setLogado] = useState(!!sessao.token);
  const [tema, trocarTema] = useTema();
  const [nav, setNav] = useState(lerHash);
  const [menu, setMenu] = useState(false);
  const [senha, setSenha] = useState(false);
  const [chave, setChave] = useState(0);
  useEffect(() => { const f = () => { setNav(lerHash()); setMenu(false); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { if (logado) api('/auth/me', { silencioso: true }).then((u) => sessao.salvar(sessao.token, u)).catch(() => {}); }, [logado]);

  if (!logado) return html`<${Login} onEntrar=${() => setLogado(true)} /><${Toasts} />`;
  const admin = sessao.admin();
  let [rota, rotulo, , Pagina, soAdmin] = ROTAS[nav.rota];
  if (soAdmin && !admin) [rota, rotulo, , Pagina] = ROTAS.dashboard;
  // Navegação entre telas com parâmetros (ex.: abrir uma OS, nova venda)
  const ir = (r, params = {}) => {
    const q = new URLSearchParams(params).toString();
    const h = `#/${r}${q ? `?${q}` : ''}`;
    if (location.hash === h) setChave((k) => k + 1); else location.hash = h;
  };
  const params = { ...nav.params, novo: nav.params.novo === 'true', abrir: nav.params.abrir ? Number(nav.params.abrir) : null, clienteId: nav.params.clienteId || '' };

  return html`
    <div className=${'app' + (menu ? ' menu' : '')}>
      <aside className="side">
        <div className="brand"><div className="logo"><${Icon} id="monitor" /></div><div>TechOS<small>Gestão para informática</small></div></div>
        ${MENU.map(([grupo, itens]) => {
          const vis = itens.filter((i) => !i[4] || admin);
          return vis.length > 0 && html`<div key=${grupo}><div className="grp">${grupo}</div>
            ${vis.map(([r, l, ic]) => html`<button key=${r} className=${'nav-i' + (r === rota ? ' on' : '')} onClick=${() => ir(r)}><${Icon} id=${ic} />${l}</button>`)}</div>`;
        })}
        <div className="side-foot"><${Avatar} nome=${sessao.usuario.nome} /><div><b>${sessao.usuario.nome}</b><span>${admin ? 'Administrador' : 'Funcionário'}</span></div></div>
      </aside>
      <div className="overlay" onClick=${() => setMenu(false)}></div>
      <div>
        <header className="top">
          <button className="btn-icon burger" onClick=${() => setMenu(true)}><${Icon} id="menu" /></button>
          <span className="ttl">${rotulo}</span><span className="sp"></span>
          <button className="btn-icon" title=${tema === 'dark' ? 'Modo claro' : 'Modo escuro'} onClick=${trocarTema}><${Icon} id=${tema === 'dark' ? 'sun' : 'moon'} /></button>
          <button className="btn-icon" title="Trocar senha" onClick=${() => setSenha(true)}><${Icon} id="key" /></button>
          <button className="btn-icon" title="Sair" onClick=${() => sessao.sair()}><${Icon} id="logout" /></button>
        </header>
        <main key=${rota + location.hash + chave}><${Pagina} ir=${ir} params=${params} /></main>
      </div>
    </div>
    ${senha && html`<${TrocarSenha} onClose=${() => setSenha(false)} />`}
    <${Toasts} />`;
}

ReactDOM.createRoot(document.getElementById('root')).render(html`<${App} />`);
