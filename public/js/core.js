// Núcleo do frontend: API, sessão, formatação e componentes reaproveitados por todas as telas
export const { useState, useEffect, useCallback, useMemo, useRef } = React;
export const html = htm.bind(React.createElement);

// ---------- Formatação ----------
export const brl = (v) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const num = (v, d = 2) => Number(v || 0).toLocaleString('pt-BR', { maximumFractionDigits: d });
export const data = (d) => (d ? new Date(d).toLocaleDateString('pt-BR') : '—');
export const dataHora = (d) => (d ? new Date(d).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '—');
export const hojeISO = () => new Date().toISOString().slice(0, 10);
export const iniciais = (n) => String(n || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
export const pct = (v) => `${num(v, 1)}%`;
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Sessão ----------
const LS = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} } };
export const sessao = {
  token: LS.get('techos_token'),
  usuario: JSON.parse(LS.get('techos_usuario') || 'null'),
  salvar(token, usuario) { this.token = token; this.usuario = usuario; LS.set('techos_token', token); LS.set('techos_usuario', JSON.stringify(usuario)); },
  sair() { this.token = null; this.usuario = null; LS.set('techos_token', null); LS.set('techos_usuario', null); location.hash = ''; location.reload(); },
  admin() { return this.usuario?.papel === 'ADMIN'; },
};
export const prefs = { get: LS.get, set: LS.set };

// ---------- Toasts ----------
let pushToast = () => {};
export const toast = (txt, tipo = 'ok') => pushToast(txt, tipo);
export function Toasts() {
  const [lista, setLista] = useState([]);
  pushToast = (txt, tipo) => {
    const id = Math.random();
    setLista((l) => [...l, { id, txt, tipo }]);
    setTimeout(() => setLista((l) => l.filter((t) => t.id !== id)), 3500);
  };
  return html`<div id="toasts">${lista.map((t) => html`<div key=${t.id} className=${'toast ' + t.tipo}><${Icon} id=${t.tipo === 'ok' ? 'check' : 'alert'} />${t.txt}</div>`)}</div>`;
}

// ---------- API ----------
export async function api(url, { method = 'GET', body, silencioso } = {}) {
  try {
    const r = await fetch('/api' + url, {
      method,
      headers: { 'Content-Type': 'application/json', ...(sessao.token ? { Authorization: 'Bearer ' + sessao.token } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (r.status === 204) return null;
    const d = await r.json().catch(() => ({}));
    if (r.status === 401 && sessao.token && !url.startsWith('/auth/login')) { sessao.sair(); throw new Error(d.erro); }
    if (!r.ok) throw new Error(d.erro || 'Erro na requisição');
    return d;
  } catch (e) {
    if (!silencioso) toast(e.message === 'Failed to fetch' ? 'Sem conexão com o servidor' : e.message, 'err');
    throw e;
  }
}
export const salvar = (base, id, body) => api(id ? `${base}/${id}` : base, { method: id ? 'PUT' : 'POST', body });
export async function excluir(url, msg = 'Excluir este registro?') {
  if (!confirm(msg)) return false;
  await api(url, { method: 'DELETE' });
  toast('Excluído com sucesso');
  return true;
}

// Hook de carregamento com recarga manual
export function useApi(url, deps = []) {
  const [state, setState] = useState({ dados: null, carregando: true });
  const carregar = useCallback(async () => {
    if (!url) return setState({ dados: null, carregando: false });
    setState((s) => ({ ...s, carregando: true }));
    try { setState({ dados: await api(url), carregando: false }); } catch { setState((s) => ({ ...s, carregando: false })); }
  }, [url, ...deps]);
  useEffect(() => { carregar(); }, [carregar]);
  return [state.dados, state.carregando, carregar];
}

// ---------- Ícones (traços estilo Lucide) ----------
const P = {
  grid: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  tool: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L21 8H6"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  swap: '<path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
  truck: '<path d="M1 4h13v12H1zM14 9h4l4 4v3h-8z"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  wallet: '<path d="M20 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h15v13H5a2 2 0 0 1-2-2V5"/><circle cx="16" cy="13.5" r="1.3"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  chart: '<path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="6"/><rect x="12" y="8" width="3" height="10"/><rect x="17" y="5" width="3" height="13"/>',
  cpu: '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v4M15 1v4M9 19v4M15 19v4M1 9h4M1 15h4M19 9h4M19 15h4"/>',
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  db: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  ok: '<path d="M20 6 9 17l-5-5"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/>',
  print: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  whats: '<path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.4A8.4 8.4 0 1 1 21 11.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.8-9.8M17 6l3 3M14 9l2 2"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
  down: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  up: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 10v4M18 10v4"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z"/>',
  in: '<path d="M12 5v14M5 12l7 7 7-7"/>',
  out: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
  bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>',
  calc: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h.01M12 19h4"/>',
  zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
  hdd: '<rect x="2" y="13" width="20" height="8" rx="2"/><path d="M5.5 5.5 2 13h20l-3.5-7.5A2 2 0 0 0 16.7 4H7.3a2 2 0 0 0-1.8 1.5zM6 17h.01M10 17h.01"/>',
  net: '<rect x="9" y="2" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="16" y="16" width="6" height="6" rx="1"/><path d="M5 16v-4h14v4M12 8v4"/>',
  bin: '<rect x="3" y="3" width="7" height="7" rx="1"/><path d="M17 3v7M14 14h6v7h-6zM6 14v7"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
  percent: '<path d="M19 5 5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
  tag: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L2 12V2h10l8.6 8.6a2 2 0 0 1 0 2.8z"/><circle cx="7" cy="7" r="1.5"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8M21 3v5h-5"/>',
  ruler: '<path d="M21.3 8.7 8.7 21.3a1 1 0 0 1-1.4 0l-4.6-4.6a1 1 0 0 1 0-1.4L15.3 2.7a1 1 0 0 1 1.4 0l4.6 4.6a1 1 0 0 1 0 1.4zM7.5 10.5l2 2M10.5 7.5l2 2M13.5 4.5l2 2M4.5 13.5l2 2"/>',
};
export const Icon = ({ id, size }) => html`<svg className="i" viewBox="0 0 24 24" style=${size ? { width: size, height: size } : null} dangerouslySetInnerHTML=${{ __html: P[id] || P.info }} />`;

// ---------- Componentes ----------
export const Loading = () => html`<div className="loading"><div className="spin"></div>Carregando...</div>`;
export const Avatar = ({ nome }) => html`<div className="av">${iniciais(nome)}</div>`;
export const Badge = ({ tone = 'gray', children }) => html`<span className=${'badge tone-' + tone}>${children}</span>`;

export const PageHead = ({ titulo, texto, children }) => html`
  <div className="page-head"><div><h1>${titulo}</h1>${texto && html`<p>${texto}</p>`}</div><div className="tools">${children}</div></div>`;

export const Card = ({ icon, titulo, extra, children, pad = true, className = '' }) => html`
  <div className=${'card ' + className}>
    ${titulo && html`<div className="card-h"><h2>${icon && html`<${Icon} id=${icon} />`}${titulo}</h2>${extra}</div>`}
    ${pad ? html`<div className="card-b">${children}</div>` : children}
  </div>`;

export const Stat = ({ icon, tone = 'primary', valor, label, onClick }) => html`
  <div className="stat" onClick=${onClick} style=${onClick ? { cursor: 'pointer' } : null}>
    <div className=${'ic tone-' + tone}><${Icon} id=${icon} /></div>
    <div><b>${valor}</b><span>${label}</span></div>
  </div>`;

export const Busca = ({ valor, onChange, placeholder = 'Buscar...' }) => html`
  <div className="search"><${Icon} id="search" /><input value=${valor} onInput=${(e) => onChange(e.target.value)} placeholder=${placeholder} /></div>`;

export const Tabs = ({ opcoes, valor, onChange }) => html`
  <div className="tabs">${opcoes.map(([v, l, n]) => html`<button key=${v} className=${valor === v ? 'on' : ''} onClick=${() => onChange(v)}>${l}${n !== undefined && html`<span className="n">${n}</span>`}</button>`)}</div>`;

export function Modal({ titulo, onClose, children, rodape, tamanho = '' }) {
  useEffect(() => {
    const f = (e) => e.key === 'Escape' && onClose();
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, []);
  return html`
    <div className="modal-bg" onMouseDown=${(e) => e.target === e.currentTarget && onClose()}>
      <div className=${'modal ' + tamanho}>
        <div className="modal-h"><h2>${titulo}</h2><button className="btn-icon" onClick=${onClose} title="Fechar"><${Icon} id="x" /></button></div>
        <div className="modal-b">${children}</div>
        ${rodape && html`<div className="modal-f">${rodape}</div>`}
      </div>
    </div>`;
}

// Campo de formulário a partir de uma definição { name, label, type, options, required, col, step, placeholder }
export function Campo({ f, valor, onChange }) {
  const comum = { name: f.name, required: f.required, placeholder: f.placeholder || '', disabled: f.disabled };
  const set = (e) => onChange(f.name, f.type === 'checkbox' ? e.target.checked : e.target.value);
  let input;
  if (f.type === 'select') {
    input = html`<select ...${comum} value=${valor ?? ''} onChange=${set}>
      ${!f.semVazio && html`<option value="">${f.vazio || 'Selecione'}</option>`}
      ${(f.options || []).map((o) => (Array.isArray(o) ? html`<option key=${o[0]} value=${o[0]}>${o[1]}</option>` : html`<option key=${o} value=${o}>${o}</option>`))}
    </select>`;
  } else if (f.type === 'textarea') input = html`<textarea ...${comum} value=${valor ?? ''} onInput=${set} />`;
  else if (f.type === 'checkbox') return html`<label className=${'check c' + (f.col || 6)}><input type="checkbox" checked=${!!valor} onChange=${set} />${f.label}</label>`;
  else input = html`<input ...${comum} type=${f.type || 'text'} step=${f.step || (f.type === 'number' ? '0.01' : undefined)} min=${f.min} value=${valor ?? ''} onInput=${set} />`;
  return html`<div className=${'field c' + (f.col || 3)}><label>${f.label}${f.required ? ' *' : ''}</label>${input}${f.hint && html`<span className="hint">${f.hint}</span>`}</div>`;
}

export function useForm(inicial) {
  const [v, setV] = useState(inicial);
  const set = (k, val) => setV((s) => ({ ...s, [k]: val }));
  return [v, set, setV];
}

// Modal de formulário genérico (cadastros simples)
export function FormModal({ titulo, campos, inicial = {}, onSalvar, onClose, tamanho = 'md', extra }) {
  const [v, set] = useForm(inicial);
  const [enviando, setEnviando] = useState(false);
  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    try { await onSalvar(v); onClose(); } catch {} finally { setEnviando(false); }
  };
  return html`
    <${Modal} titulo=${titulo} onClose=${onClose} tamanho=${tamanho}>
      <form onSubmit=${enviar}>
        <div className="fgrid">${campos.map((f) => html`<${Campo} key=${f.name} f=${f} valor=${v[f.name]} onChange=${set} />`)}</div>
        ${extra && extra(v)}
        <div className="modal-f" style=${{ margin: '20px -20px -20px' }}>
          <button type="button" className="btn btn-o" onClick=${onClose}>Cancelar</button>
          <button className="btn btn-p" disabled=${enviando}><${Icon} id="ok" />${enviando ? 'Salvando...' : 'Salvar'}</button>
        </div>
      </form>
    <//>`;
}

// Tabela responsiva: colunas { key, label, render, className }
export function Tabela({ colunas, linhas, vazio = 'Nenhum registro encontrado.', onLinha, acoes, rodape, carregando }) {
  if (carregando && !linhas) return html`<${Loading} />`;
  const rows = linhas || [];
  return html`
    <div className="tbl-wrap"><table className="rtable">
      <thead><tr>${colunas.map((c) => html`<th key=${c.label} className=${c.className || ''}>${c.label}</th>`)}${acoes && html`<th></th>`}</tr></thead>
      <tbody>
        ${rows.length ? rows.map((l, i) => html`
          <tr key=${l.id ?? i} className=${onLinha ? 'click' : ''} onClick=${onLinha ? () => onLinha(l) : null}>
            ${colunas.map((c) => html`<td key=${c.label} data-label=${c.label} className=${c.className || ''}>${c.render ? c.render(l) : l[c.key] ?? '—'}</td>`)}
            ${acoes && html`<td data-label="" onClick=${(e) => e.stopPropagation()}><div className="acts">${acoes(l)}</div></td>`}
          </tr>`)
        : html`<tr><td colSpan=${colunas.length + (acoes ? 1 : 0)} className="empty"><${Icon} id="inbox" /><div>${vazio}</div></td></tr>`}
      </tbody>
      ${rodape}
    </table></div>`;
}

export const BtnIcon = ({ icon, title, onClick, del }) => html`<button className=${'btn-icon' + (del ? ' del' : '')} title=${title} onClick=${onClick}><${Icon} id=${icon} /></button>`;

// Gráfico de barras agrupadas em SVG (sem biblioteca externa)
export function Barras({ rotulos, series, altura = 220 }) {
  const W = 640, H = altura, pl = 56, pb = 26, pt = 10;
  const max = Math.max(1, ...series.flatMap((s) => s.valores));
  const passo = (W - pl) / rotulos.length;
  const bw = Math.min(26, (passo - 14) / series.length);
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const fmt = (v) => (v >= 1000 ? `${num(v / 1000, 1)}k` : num(v, 0));
  return html`
    <div>
      <svg className="chart" viewBox=${`0 0 ${W} ${H}`} role="img">
        ${ticks.map((t) => { const y = pt + (H - pb - pt) * (1 - t); return html`<g key=${t}><line className="gl" x1=${pl} x2=${W} y1=${y} y2=${y} /><text x=${pl - 8} y=${y + 4} textAnchor="end">${fmt(max * t)}</text></g>`; })}
        ${rotulos.map((r, i) => html`<g key=${r + i}>
          ${series.map((s, j) => { const h = (H - pb - pt) * (s.valores[i] / max); const x = pl + i * passo + (passo - bw * series.length) / 2 + j * bw; return html`<rect key=${j} x=${x} y=${H - pb - h} width=${bw - 3} height=${Math.max(h, 0)} rx="4" fill=${s.cor}><title>${s.nome}: ${brl(s.valores[i])}</title></rect>`; })}
          <text x=${pl + i * passo + passo / 2} y=${H - 8} textAnchor="middle">${r}</text>
        </g>`)}
      </svg>
      <div className="legend">${series.map((s) => html`<span key=${s.nome}><i style=${{ background: s.cor }}></i>${s.nome}</span>`)}</div>
    </div>`;
}

export const HBar = ({ label, valor, max, cor }) => html`
  <div className="hbar"><span className="lbl">${label}</span><div className="track"><div className="fill" style=${{ width: `${max ? (valor / max) * 100 : 0}%`, background: cor }}></div></div><b>${valor}</b></div>`;

// ---------- Exportação / impressão / WhatsApp ----------
export function baixarCSV(nome, colunas, linhas) {
  const cel = (v) => { const s = typeof v === 'number' ? String(v).replace('.', ',') : String(v ?? ''); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = '﻿' + [colunas, ...linhas].map((l) => l.map(cel).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `${nome}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export const EMPRESA = () => JSON.parse(prefs.get('techos_empresa') || '{"nome":"TechOS Assistência em Informática","doc":"","tel":"","end":""}');

// Abre um documento formatado em nova janela e chama a impressão (o usuário pode "Salvar como PDF")
export function imprimir(titulo, corpo) {
  const e = EMPRESA();
  const w = open('', '_blank');
  if (!w) return toast('Permita pop-ups para imprimir', 'err');
  w.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(titulo)}</title><style>
    body{font-family:Segoe UI,Arial,sans-serif;color:#0f172a;margin:32px;font-size:13px}
    header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #2554e8;padding-bottom:14px;margin-bottom:18px}
    header h1{font-size:20px;margin:0;color:#2554e8}header p{margin:2px 0;color:#475569}
    h2{font-size:15px;margin:18px 0 8px}table{width:100%;border-collapse:collapse;margin:8px 0}
    th,td{border:1px solid #cbd5e1;padding:7px 9px;text-align:left}th{background:#f1f5f9;font-size:12px}
    .r{text-align:right}.tot{font-size:16px;font-weight:700}.box{border:1px solid #cbd5e1;border-radius:6px;padding:10px 12px;margin:8px 0}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 24px}.ass{margin-top:60px;display:flex;gap:40px}.ass div{flex:1;border-top:1px solid #0f172a;text-align:center;padding-top:6px}
    small{color:#64748b}@media print{body{margin:12mm}}
  </style></head><body><header><div><h1>${esc(e.nome)}</h1><p>${esc([e.doc, e.tel].filter(Boolean).join(' · '))}</p><p>${esc(e.end)}</p></div>
  <div style="text-align:right"><b>${esc(titulo)}</b><p>Emitido em ${new Date().toLocaleString('pt-BR')}</p></div></header>${corpo}
  <script>onload=()=>{print()}<\/script></body></html>`);
  w.document.close();
}

export function whatsapp(telefone, texto) {
  let d = String(telefone || '').replace(/\D/g, '');
  if (d && d.length <= 11) d = '55' + d;
  open(`https://wa.me/${d}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
}

export const CATEGORIAS = ['Processadores', 'Placas-mãe', 'Memória RAM', 'Placas de vídeo', 'SSD / HD', 'Fontes', 'Gabinetes', 'Coolers', 'Monitores', 'Periféricos', 'Notebooks', 'Redes', 'Cabos e adaptadores', 'Impressoras', 'Software', 'Acessórios', 'Outros'];
export const PAGAMENTOS = ['Dinheiro', 'PIX', 'Cartão de débito', 'Cartão de crédito', 'Boleto', 'Transferência'];
