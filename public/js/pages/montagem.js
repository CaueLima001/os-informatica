import { html, useState, useEffect, useApi, api, PageHead, Card, Tabela, Modal, Icon, BtnIcon, Badge, excluir, toast, brl, pct, data } from '../core.js';
import { useProdutos } from '../itens.js';

const SOCKETS = ['AM4', 'AM5', 'LGA1200', 'LGA1700', 'LGA1851'];
const FORMATOS = [['ITX', 'Mini-ITX'], ['mATX', 'Micro-ATX'], ['ATX', 'ATX'], ['EATX', 'E-ATX']];
const ORDEM = { ITX: 1, mATX: 2, ATX: 3, EATX: 4 };
// [chave, nome, categoria do estoque, obrigatório, specs]
const PECAS = [
  ['cpu', 'Processador', 'Processadores', true, [['socket', 'Socket', SOCKETS], ['tdp', 'TDP (W)'], ['igpu', 'Vídeo integrado', [['sim', 'Sim'], ['nao', 'Não']]]]],
  ['placa', 'Placa-mãe', 'Placas-mãe', true, [['socket', 'Socket', SOCKETS], ['ram', 'Memória', ['DDR4', 'DDR5']], ['formato', 'Formato', FORMATOS]]],
  ['ram', 'Memória RAM', 'Memória RAM', true, [['ram', 'Tipo', ['DDR4', 'DDR5']], ['gb', 'Total (GB)']]],
  ['gpu', 'Placa de vídeo', 'Placas de vídeo', false, [['tdp', 'Consumo (W)'], ['mm', 'Comprimento (mm)']]],
  ['ssd', 'Armazenamento', 'SSD / HD', true, [['gb', 'Capacidade (GB)']]],
  ['fonte', 'Fonte', 'Fontes', true, [['w', 'Potência (W)']]],
  ['gabinete', 'Gabinete', 'Gabinetes', true, [['formato', 'Placa máxima', FORMATOS], ['mm', 'GPU máx. (mm)']]],
  ['cooler', 'Cooler', 'Coolers', false, [['tdp', 'Suporta até (W)']]],
];

export function verificar(c) {
  const s = (k, campo) => c[k]?.specs?.[campo];
  const n = (k, campo) => Number(s(k, campo)) || 0;
  const r = [];
  if (s('cpu', 'socket') && s('placa', 'socket') && s('cpu', 'socket') !== s('placa', 'socket')) r.push(['danger', `Socket incompatível: processador ${s('cpu', 'socket')} e placa-mãe ${s('placa', 'socket')}.`]);
  if (s('ram', 'ram') && s('placa', 'ram') && s('ram', 'ram') !== s('placa', 'ram')) r.push(['danger', `Memória ${s('ram', 'ram')} não funciona em placa-mãe ${s('placa', 'ram')}.`]);
  if (s('placa', 'formato') && s('gabinete', 'formato') && ORDEM[s('placa', 'formato')] > ORDEM[s('gabinete', 'formato')]) r.push(['danger', `Placa-mãe ${s('placa', 'formato')} não cabe em gabinete para até ${s('gabinete', 'formato')}.`]);
  if (n('gpu', 'mm') && n('gabinete', 'mm') && n('gpu', 'mm') > n('gabinete', 'mm')) r.push(['danger', `Placa de vídeo (${n('gpu', 'mm')} mm) maior que o suportado pelo gabinete (${n('gabinete', 'mm')} mm).`]);
  const consumo = n('cpu', 'tdp') + n('gpu', 'tdp') + 100;
  if (n('fonte', 'w')) {
    if (n('fonte', 'w') < consumo) r.push(['danger', `Fonte de ${n('fonte', 'w')} W insuficiente (consumo estimado ${consumo} W).`]);
    else if (n('fonte', 'w') < consumo * 1.3) r.push(['warn', `Fonte com pouca folga. Recomendado a partir de ${Math.ceil((consumo * 1.3) / 50) * 50} W.`]);
  }
  if (n('cooler', 'tdp') && n('cpu', 'tdp') && n('cooler', 'tdp') < n('cpu', 'tdp')) r.push(['warn', `Cooler suporta ${n('cooler', 'tdp')} W, abaixo do TDP do processador (${n('cpu', 'tdp')} W).`]);
  if (!c.cooler?.nome && n('cpu', 'tdp') > 105) r.push(['warn', 'Processador de alto TDP geralmente não acompanha cooler. Adicione um cooler.']);
  if (s('cpu', 'igpu') === 'nao' && !c.gpu?.nome) r.push(['danger', 'Processador sem vídeo integrado: é obrigatório ter placa de vídeo.']);
  const faltando = PECAS.filter((p) => p[3] && !c[p[0]]?.nome).map((p) => p[1]);
  if (faltando.length) r.push(['primary', `Faltando: ${faltando.join(', ')}.`]);
  if (!r.length) r.push(['ok', 'Nenhuma incompatibilidade encontrada.']);
  return r;
}

export function totais(c, margem) {
  const lista = Object.values(c).filter((p) => p?.nome);
  const pecas = lista.reduce((s, p) => s + (Number(p.preco) || 0), 0);
  const custo = lista.reduce((s, p) => s + (Number(p.custo ?? p.preco) || 0), 0);
  const final = pecas * (1 + (Number(margem) || 0) / 100);
  return { pecas, custo, final, lucro: final - custo, montagem: final - pecas };
}

function Editor({ inicial, onClose, onSalvo, ir }) {
  const produtos = useProdutos();
  const [clientes] = useApi('/clientes');
  const [nome, setNome] = useState(inicial.nome || '');
  const [clienteId, setClienteId] = useState(inicial.clienteId || '');
  const [margem, setMargem] = useState(inicial.margem ?? 10);
  const [c, setC] = useState(inicial.componentes || {});
  const upd = (k, campo, v) => setC({ ...c, [k]: { ...(c[k] || { specs: {} }), [campo]: v } });
  const spec = (k, campo, v) => setC({ ...c, [k]: { ...(c[k] || {}), specs: { ...(c[k]?.specs || {}), [campo]: v } } });
  const usarProduto = (k, id) => {
    const p = produtos.find((x) => String(x.id) === id);
    setC({ ...c, [k]: { ...(c[k] || { specs: {} }), produtoId: p?.id || null, nome: p?.nome || '', preco: p ? Number(p.preco) : '', custo: p ? Number(p.custo) : undefined } });
  };
  const t = totais(c, margem);
  const checks = verificar(c);
  const body = { nome, clienteId, margem, componentes: c };
  const gravar = async () => {
    if (!nome) { toast('Dê um nome à configuração', 'err'); throw new Error(); }
    const r = await api(inicial.id ? `/montagens/${inicial.id}` : '/montagens', { method: inicial.id ? 'PUT' : 'POST', body });
    toast('Configuração salva'); onSalvo(); return r;
  };
  const orcamento = async () => {
    const itens = PECAS.filter((p) => c[p[0]]?.nome).map((p) => ({ tipo: 'PRODUTO', produtoId: c[p[0]].produtoId || null, descricao: c[p[0]].nome, quantidade: 1, precoUnit: Number(c[p[0]].preco) || 0 }));
    if (t.montagem > 0) itens.push({ tipo: 'SERVICO', descricao: 'Montagem, configuração e testes', quantidade: 1, precoUnit: Math.round(t.montagem * 100) / 100 });
    const o = await api('/orcamentos', { method: 'POST', body: { clienteId, clienteNome: clienteId ? null : nome, observacoes: `Configuração: ${nome}`, itens } });
    toast(`Orçamento #${o.id} criado`); onClose(); ir('orcamentos');
  };
  return html`
    <${Modal} titulo=${inicial.id ? 'Editar configuração' : 'Nova configuração de PC'} tamanho="lg" onClose=${onClose} rodape=${html`
      <button className="btn btn-o" disabled=${!t.pecas} onClick=${() => orcamento().catch(() => {})}><${Icon} id="file" />Gerar orçamento</button>
      <button className="btn btn-p" onClick=${() => gravar().then(onClose).catch(() => {})}><${Icon} id="ok" />Salvar</button>`}>
      <div className="fgrid mb">
        <div className="field c3"><label>Nome da configuração *</label><input value=${nome} onInput=${(e) => setNome(e.target.value)} placeholder="Ex: PC Gamer intermediário" /></div>
        <div className="field c2"><label>Cliente</label><select value=${clienteId} onChange=${(e) => setClienteId(e.target.value)}><option value="">Nenhum</option>${(clientes || []).map((x) => html`<option key=${x.id} value=${x.id}>${x.nome}</option>`)}</select></div>
        <div className="field c1"><label>Margem (%)</label><input type="number" value=${margem} onInput=${(e) => setMargem(e.target.value)} /></div>
      </div>
      <div className="cols">
        <div>${PECAS.map(([k, rot, cat, obrig, specs]) => html`
          <div key=${k} className="card" style=${{ padding: 14, marginBottom: 10 }}>
            <div className="tools mb"><b>${rot}${obrig ? '' : ' (opcional)'}</b>
              <select className="right" style=${{ maxWidth: 260 }} value=${c[k]?.produtoId || ''} onChange=${(e) => usarProduto(k, e.target.value)}>
                <option value="">Escolher do estoque...</option>${produtos.filter((p) => p.categoria === cat).map((p) => html`<option key=${p.id} value=${p.id}>${p.nome} — ${brl(p.preco)}</option>`)}</select></div>
            <div className="fgrid">
              <div className="field c4"><input placeholder="Modelo" value=${c[k]?.nome || ''} onInput=${(e) => upd(k, 'nome', e.target.value)} /></div>
              <div className="field c2"><input type="number" placeholder="Preço R$" value=${c[k]?.preco ?? ''} onInput=${(e) => upd(k, 'preco', e.target.value)} /></div>
              ${specs.map(([sk, sl, opts]) => html`<div key=${sk} className="field c2"><label>${sl}</label>${opts
                ? html`<select value=${c[k]?.specs?.[sk] || ''} onChange=${(e) => spec(k, sk, e.target.value)}><option value="">—</option>${opts.map((o) => (Array.isArray(o) ? html`<option key=${o[0]} value=${o[0]}>${o[1]}</option>` : html`<option key=${o}>${o}</option>`))}</select>`
                : html`<input type="number" value=${c[k]?.specs?.[sk] || ''} onInput=${(e) => spec(k, sk, e.target.value)} />`}</div>`)}
            </div>
          </div>`)}
        </div>
        <div>
          <${Card} icon="shield" titulo="Compatibilidade">${checks.map(([tone, txt], i) => html`<div key=${i} className=${'issue tone-' + tone}><${Icon} id=${tone === 'ok' ? 'check' : tone === 'primary' ? 'info' : 'alert'} />${txt}</div>`)}<//>
          <${Card} icon="cash" titulo="Valores">
            <div className="totais" style=${{ marginLeft: 0 }}>
              <div><span className="muted">Peças</span><b>${brl(t.pecas)}</b></div>
              <div><span className="muted">Montagem / margem (${margem || 0}%)</span><b>${brl(t.montagem)}</b></div>
              <div className="big"><span>Preço final</span><span>${brl(t.final)}</span></div>
              <div><span className="muted">Custo</span><span>${brl(t.custo)}</span></div>
              <div><span className="muted">Lucro</span><span className="pos">${brl(t.lucro)} · ${pct(t.final ? (t.lucro / t.final) * 100 : 0)}</span></div>
            </div>
          <//>
        </div>
      </div>
    <//>`;
}

function Comparar({ lista, onClose }) {
  const [a, setA] = useState(lista[0]?.id || ''), [b, setB] = useState(lista[1]?.id || '');
  const A = lista.find((x) => x.id === Number(a)), B = lista.find((x) => x.id === Number(b));
  const sel = (v, set) => html`<select value=${v} onChange=${(e) => set(e.target.value)}>${lista.map((x) => html`<option key=${x.id} value=${x.id}>${x.nome}</option>`)}</select>`;
  const tA = A && totais(A.componentes, A.margem), tB = B && totais(B.componentes, B.margem);
  return html`<${Modal} titulo="Comparar configurações" tamanho="lg" onClose=${onClose}>
    <div className="tbl-wrap"><table>
      <thead><tr><th>Peça</th><th>${sel(a, setA)}</th><th>${sel(b, setB)}</th></tr></thead>
      <tbody>${A && B && PECAS.map(([k, rot]) => html`<tr key=${k}><td><b>${rot}</b></td>
        ${[A, B].map((m, i) => html`<td key=${i}>${m.componentes[k]?.nome || '—'}${m.componentes[k]?.preco && html`<span className="sub">${brl(m.componentes[k].preco)}</span>`}</td>`)}</tr>`)}
      ${A && B && html`<tr><td><b>Preço final</b></td><td className="money">${brl(tA.final)}</td><td className="money">${brl(tB.final)}</td></tr>
        <tr><td><b>Compatibilidade</b></td>${[A, B].map((m, i) => { const e = verificar(m.componentes).filter((x) => x[0] === 'danger').length; return html`<td key=${i}><${Badge} tone=${e ? 'danger' : 'ok'}>${e ? `${e} problema(s)` : 'OK'}<//></td>`; })}</tr>`}
      </tbody></table></div>
    ${A && B && html`<p className="mt"><b>Diferença de preço:</b> ${brl(Math.abs(tA.final - tB.final))}</p>`}
  <//>`;
}

export default function Montagem({ ir }) {
  const [lista, carregando, recarregar] = useApi('/montagens');
  const [ed, setEd] = useState(null);
  const [cmp, setCmp] = useState(false);
  return html`
    <${PageHead} titulo="Montagem de PCs" texto="Monte configurações, verifique compatibilidade, compare e gere orçamentos.">
      <button className="btn btn-o" disabled=${(lista?.length || 0) < 2} onClick=${() => setCmp(true)}><${Icon} id="swap" />Comparar</button>
      <button className="btn btn-p" onClick=${() => setEd({})}><${Icon} id="plus" />Nova configuração</button>
    <//>
    <${Card} icon="monitor" titulo="Configurações salvas" pad=${false}>
      <${Tabela} carregando=${carregando} linhas=${lista} onLinha=${setEd} vazio="Nenhuma configuração salva." colunas=${[
        { label: 'Configuração', render: (m) => html`<b>${m.nome}</b><span className="sub">${[m.componentes.cpu?.nome, m.componentes.gpu?.nome].filter(Boolean).join(' · ')}</span>` },
        { label: 'Cliente', render: (m) => m.cliente?.nome || '—' }, { label: 'Criada', render: (m) => data(m.criadoEm) },
        { label: 'Compatibilidade', render: (m) => { const e = verificar(m.componentes).filter((x) => x[0] === 'danger').length; return html`<${Badge} tone=${e ? 'danger' : 'ok'}>${e ? `${e} problema(s)` : 'Compatível'}<//>`; } },
        { label: 'Preço final', className: 'num money', render: (m) => brl(totais(m.componentes, m.margem).final) }]}
        acoes=${(m) => html`<${BtnIcon} icon="copy" title="Duplicar" onClick=${() => setEd({ ...m, id: undefined, nome: `${m.nome} (cópia)` })} />
          <${BtnIcon} del icon="trash" title="Excluir" onClick=${async () => (await excluir(`/montagens/${m.id}`)) && recarregar()} />`} />
    <//>
    ${ed && html`<${Editor} inicial=${{ ...ed, margem: ed.margem !== undefined ? Number(ed.margem) : 10 }} ir=${ir} onClose=${() => setEd(null)} onSalvo=${recarregar} />`}
    ${cmp && html`<${Comparar} lista=${lista} onClose=${() => setCmp(false)} />`}`;
}
