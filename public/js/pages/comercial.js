import { html, useState, useEffect, useApi, api, PageHead, Card, Tabela, Tabs, Modal, Campo, useForm, Badge, Icon, Loading, BtnIcon, excluir, toast, brl, data, dataHora, esc, imprimir, whatsapp, sessao, PAGAMENTOS, hojeISO } from '../core.js';
import { ItemEditor, calcTotais, Totais, itensHTML, novoItem } from '../itens.js';

const ST_ORC = { ABERTO: ['Aberto', 'primary'], APROVADO: ['Aprovado', 'ok'], RECUSADO: ['Recusado', 'danger'], CONVERTIDO: ['Convertido em venda', 'violet'] };
const nomeCli = (x) => x.cliente?.nome || x.clienteNome || 'Consumidor';
const prepararItens = (itens) => itens.map((i) => ({ ...i, _k: i.id || Math.random(), produtoId: i.produtoId || '' }));

// Campos comuns de cliente + desconto usados por orçamento e venda
function Cabecalho({ v, set, clientes, extra }) {
  return html`<div className="fgrid mb">
    <${Campo} f=${{ name: 'clienteId', label: 'Cliente cadastrado', type: 'select', vazio: 'Consumidor / não cadastrado', col: 3, options: (clientes || []).map((c) => [c.id, c.nome]) }} valor=${v.clienteId} onChange=${set} />
    ${!v.clienteId && html`<${Campo} f=${{ name: 'clienteNome', label: 'Nome do cliente', col: 3, placeholder: 'Opcional' }} valor=${v.clienteNome} onChange=${set} />`}
    <${Campo} f=${{ name: 'descontoTipo', label: 'Tipo de desconto', type: 'select', semVazio: true, col: v.clienteId ? 1 : 2, options: [['VALOR', 'R$'], ['PERCENT', '%']] }} valor=${v.descontoTipo} onChange=${set} />
    <${Campo} f=${{ name: 'desconto', label: 'Desconto', type: 'number', min: 0, col: v.clienteId ? 2 : 1 }} valor=${v.desconto} onChange=${set} />
    ${extra}
  </div>`;
}

function docOrcamento(o) {
  const t = calcTotais(o.itens, o.desconto, o.descontoTipo);
  imprimir(`Orçamento #${o.id}`, `<div class="grid box"><div><b>Cliente:</b> ${esc(nomeCli(o))}</div><div><b>Data:</b> ${data(o.criadoEm)}</div>
    <div><b>Telefone:</b> ${esc(o.cliente?.telefone || '—')}</div><div><b>Validade:</b> ${o.validadeDias} dias</div></div>
    ${itensHTML(o.itens, esc)}
    <table><tr><td>Subtotal</td><td class="r">${brl(t.subtotal)}</td></tr>${t.descontoValor ? `<tr><td>Desconto</td><td class="r">− ${brl(t.descontoValor)}</td></tr>` : ''}
    <tr><td class="tot">Total</td><td class="r tot">${brl(t.total)}</td></tr></table>
    ${o.observacoes ? `<div class="box"><b>Observações:</b> ${esc(o.observacoes)}</div>` : ''}
    <p><small>Orçamento válido por ${o.validadeDias} dias a partir da data de emissão. Valores sujeitos a alteração após o vencimento.</small></p>`);
}

function textoOrcamento(o) {
  const t = calcTotais(o.itens, o.desconto, o.descontoTipo);
  return `*Orçamento #${o.id}*\nCliente: ${nomeCli(o)}\n\n${o.itens.map((i) => `• ${i.quantidade}x ${i.descricao} — ${brl(Number(i.precoUnit) * i.quantidade)}`).join('\n')}\n\n${t.descontoValor ? `Desconto: ${brl(t.descontoValor)}\n` : ''}*Total: ${brl(t.total)}*\nValidade: ${o.validadeDias} dias`;
}

function EditorOrcamento({ id, onClose, onMudou, irVendas }) {
  const [o] = useApi(id ? `/orcamentos/${id}` : null);
  const [clientes] = useApi('/clientes');
  const [v, set, setV] = useForm({ descontoTipo: 'VALOR', desconto: 0, validadeDias: 7, clienteId: '' });
  const [itens, setItens] = useState([novoItem()]);
  const [pagamento, setPagamento] = useState('');
  const [pg, setPg] = useForm({ ...PADRAO_PGTO });
  useEffect(() => { if (o) { setV({ ...o, clienteId: o.clienteId || '', desconto: Number(o.desconto) }); setItens(prepararItens(o.itens)); } }, [o]);
  if (id && !o) return html`<${Modal} titulo="Orçamento" onClose=${onClose}><${Loading} /><//>`;
  const bloqueado = o?.status === 'CONVERTIDO';
  const t = calcTotais(itens, v.desconto, v.descontoTipo);
  const body = () => ({ clienteId: v.clienteId, clienteNome: v.clienteNome, descontoTipo: v.descontoTipo, desconto: v.desconto, validadeDias: v.validadeDias, observacoes: v.observacoes, itens });
  const gravar = async (extra = {}) => {
    const r = await api(id ? `/orcamentos/${id}` : '/orcamentos', { method: id ? 'PUT' : 'POST', body: { ...body(), ...extra } });
    toast('Orçamento salvo'); onMudou(); return r;
  };
  const converter = async () => {
    if (!pagamento) return toast('Escolha a forma de pagamento', 'err');
    await gravar();
    const venda = await api(`/orcamentos/${id}/converter`, { method: 'POST', body: { formaPagamento: pagamento, ...pg } });
    toast(`Venda #${venda.id} registrada`); onMudou(); onClose(); irVendas(venda.id);
  };
  return html`
    <${Modal} titulo=${id ? html`Orçamento #${id} <span style=${{ marginLeft: 8 }}><${Badge} tone=${ST_ORC[o.status][1]}>${ST_ORC[o.status][0]}<//></span>` : 'Novo orçamento'} onClose=${onClose} tamanho="lg" rodape=${html`
      ${id && html`
        <button className="btn btn-o" onClick=${() => docOrcamento(o)}><${Icon} id="print" />PDF</button>
        <button className="btn btn-o" onClick=${() => whatsapp(o.cliente?.whatsapp || o.cliente?.telefone, textoOrcamento(o))}><${Icon} id="whats" />WhatsApp</button>
        ${!bloqueado && html`<button className="btn btn-o" onClick=${() => gravar({ status: 'APROVADO' })}>Aprovar</button>
        <button className="btn btn-o" onClick=${() => gravar({ status: 'RECUSADO' })}>Recusar</button>`}`}
      ${!bloqueado && html`<button className="btn btn-p" onClick=${async () => { try { await gravar(); onClose(); } catch {} }}><${Icon} id="ok" />Salvar</button>`}`}>
      <${Cabecalho} v=${v} set=${set} clientes=${clientes} extra=${html`
        <${Campo} f=${{ name: 'validadeDias', label: 'Validade (dias)', type: 'number', step: 1, min: 1, col: 2 }} valor=${v.validadeDias} onChange=${set} />
        <${Campo} f=${{ name: 'observacoes', label: 'Observações', col: 4 }} valor=${v.observacoes} onChange=${set} />`} />
      <${ItemEditor} itens=${itens} setItens=${setItens} bloqueado=${bloqueado} />
      <${Totais} t=${t} />
      ${id && !bloqueado && html`<div className="result"><b>Converter em venda</b><div className="tools mt">
        <select value=${pagamento} onChange=${(e) => setPagamento(e.target.value)} style=${{ maxWidth: 260 }}><option value="">Forma de pagamento</option>${PAGAMENTOS.map((p) => html`<option key=${p}>${p}</option>`)}</select>
        <button className="btn btn-ok" onClick=${() => converter().catch(() => {})}><${Icon} id="cart" />Gerar venda</button>
        <span className="hint">Os produtos serão baixados do estoque e a receita lançada no financeiro.</span></div>
        <div className="mt"><${Pagamento} v=${pg} set=${setPg} total=${t.total} /></div></div>`}
    <//>`;
}

export function Orcamentos({ ir, params }) {
  const [filtro, setFiltro] = useState('');
  const [lista, carregando, recarregar] = useApi(`/orcamentos${filtro ? `?status=${filtro}` : ''}`);
  const [aberto, setAberto] = useState(params.novo ? 'novo' : params.abrir || null);
  return html`
    <${PageHead} titulo="Orçamentos" texto="Monte orçamentos com produtos e serviços, envie ao cliente e converta em venda.">
      <button className="btn btn-p" onClick=${() => setAberto('novo')}><${Icon} id="plus" />Novo orçamento</button>
    <//>
    <div className="mb"><${Tabs} valor=${filtro} onChange=${setFiltro} opcoes=${[['', 'Todos'], ...Object.entries(ST_ORC).map(([k, [l]]) => [k, l])]} /></div>
    <${Card} icon="file" titulo="Orçamentos" pad=${false}>
      <${Tabela} carregando=${carregando} linhas=${lista} onLinha=${(o) => setAberto(o.id)} vazio="Nenhum orçamento." colunas=${[
        { label: 'Nº', render: (o) => html`<span className="id">#${o.id}</span>` }, { label: 'Data', render: (o) => data(o.criadoEm) },
        { label: 'Cliente', render: nomeCli }, { label: 'Itens', render: (o) => o.itens.length },
        { label: 'Status', render: (o) => html`<${Badge} tone=${ST_ORC[o.status][1]}>${ST_ORC[o.status][0]}<//>` },
        { label: 'Total', className: 'num money', render: (o) => brl(calcTotais(o.itens, o.desconto, o.descontoTipo).total) }]}
        acoes=${(o) => html`<${BtnIcon} icon="print" title="PDF" onClick=${() => docOrcamento(o)} />
          <${BtnIcon} del icon="trash" title="Excluir" onClick=${async () => (await excluir(`/orcamentos/${o.id}`)) && recarregar()} />`} />
    <//>
    ${aberto && html`<${EditorOrcamento} id=${aberto === 'novo' ? null : aberto} onClose=${() => setAberto(null)} onMudou=${recarregar} irVendas=${(id) => ir('vendas', { abrir: id })} />`}`;
}

// ---------- Vendas ----------
const PADRAO_PGTO = { parcelas: '1', primeiroVencimento: hojeISO(), primeiraPaga: true };

// Parcelas, 1º vencimento e se a 1ª parcela já foi paga
function Pagamento({ v, set, total }) {
  const n = parseInt(v.parcelas, 10) || 1;
  return html`<div className="fgrid mb">
    <${Campo} f=${{ name: 'parcelas', label: 'Parcelas', type: 'select', semVazio: true, col: 2, options: Array.from({ length: 12 }, (_, i) => [String(i + 1), i ? `${i + 1}x de ${brl(total / (i + 1))}` : `À vista · ${brl(total)}`]) }} valor=${v.parcelas} onChange=${set} />
    <${Campo} f=${{ name: 'primeiroVencimento', label: n > 1 ? '1º vencimento' : 'Vencimento', type: 'date', col: 2 }} valor=${v.primeiroVencimento} onChange=${set} />
    <div className="field c2" style=${{ alignSelf: 'end', paddingBottom: 8 }}>
      <label className="check"><input type="checkbox" checked=${!!v.primeiraPaga} onChange=${(e) => set('primeiraPaga', e.target.checked)} />${n > 1 ? '1ª parcela já paga' : 'Já foi pago'}</label>
    </div>
    ${n > 1 && html`<p className="hint c6">Serão criadas ${n} contas a receber, uma por mês, que você marca como pagas na venda ou no Financeiro.</p>`}
  </div>`;
}

const resumoParcelas = (ps = []) => {
  const pagas = ps.filter((p) => p.pago).length;
  const atrasadas = ps.filter((p) => !p.pago && new Date(p.vencimento) < new Date(hojeISO())).length;
  return { pagas, total: ps.length, atrasadas };
};

function recibo(v) {
  imprimir(`Recibo de venda #${v.id}`, `<div class="grid box"><div><b>Cliente:</b> ${esc(nomeCli(v))}</div><div><b>Data:</b> ${dataHora(v.criadoEm)}</div>
    <div><b>Pagamento:</b> ${esc(v.formaPagamento)}</div><div><b>Atendente:</b> ${esc(v.usuario || '—')}</div></div>
    ${itensHTML(v.itens, esc)}
    <table><tr><td>Subtotal</td><td class="r">${brl(v.subtotal)}</td></tr>${Number(v.desconto) ? `<tr><td>Desconto</td><td class="r">− ${brl(v.desconto)}</td></tr>` : ''}
    <tr><td class="tot">Total</td><td class="r tot">${brl(v.total)}</td></tr></table>
    ${v.parcelas?.length > 1 ? `<h2>Parcelas</h2><table><tr><th>Parcela</th><th>Vencimento</th><th class="r">Valor</th><th>Situação</th></tr>${v.parcelas.map((l, i) => `<tr><td>${i + 1}/${v.parcelas.length}</td><td>${data(l.vencimento)}</td><td class="r">${brl(l.valor)}</td><td>${l.pago ? 'Pago' : 'A receber'}</td></tr>`).join('')}</table>` : ''}
    <p><small>Produtos com garantia conforme o fabricante/loja. Guarde este comprovante.</small></p>`);
}

function NovaVenda({ onClose, onCriada }) {
  const [clientes] = useApi('/clientes');
  const [v, set] = useForm({ descontoTipo: 'VALOR', desconto: 0, clienteId: '', formaPagamento: '', ...PADRAO_PGTO });
  const [itens, setItens] = useState([novoItem()]);
  const [enviando, setEnviando] = useState(false);
  const t = calcTotais(itens, v.desconto, v.descontoTipo);
  const finalizar = async () => {
    setEnviando(true);
    try { const venda = await api('/vendas', { method: 'POST', body: { ...v, itens } }); toast(`Venda #${venda.id} registrada`); onCriada(venda); } catch {} finally { setEnviando(false); }
  };
  return html`
    <${Modal} titulo="Nova venda" onClose=${onClose} tamanho="lg" rodape=${html`
      <button className="btn btn-o" onClick=${onClose}>Cancelar</button>
      <button className="btn btn-ok" disabled=${enviando || !itens.length} onClick=${finalizar}><${Icon} id="ok" />Finalizar venda · ${brl(t.total)}</button>`}>
      <${Cabecalho} v=${v} set=${set} clientes=${clientes} extra=${html`
        <${Campo} f=${{ name: 'formaPagamento', label: 'Forma de pagamento', type: 'select', required: true, col: 3, options: PAGAMENTOS }} valor=${v.formaPagamento} onChange=${set} />`} />
      <${Pagamento} v=${v} set=${set} total=${t.total} />
      <${ItemEditor} itens=${itens} setItens=${setItens} />
      <${Totais} t=${t} />
    <//>`;
}

function DetalheVenda({ id, onClose, onMudou }) {
  const [v, , recarregar] = useApi(`/vendas/${id}`);
  const pagar = async (l) => { await api(`/vendas/${id}/parcelas/${l.id}/pagar`, { method: 'POST' }); toast(l.pago ? 'Parcela reaberta' : 'Parcela marcada como paga'); recarregar(); onMudou(); };
  if (!v) return html`<${Modal} titulo="Venda" onClose=${onClose}><${Loading} /><//>`;
  const t = { subtotal: Number(v.subtotal), descontoValor: Number(v.desconto), total: Number(v.total), custo: Number(v.custoTotal), lucro: Number(v.total) - Number(v.custoTotal) };
  t.margem = t.total ? (t.lucro / t.total) * 100 : 0;
  return html`
    <${Modal} titulo=${`Venda #${v.id}`} onClose=${onClose} tamanho="md" rodape=${html`
      ${sessao.admin() && html`<button className="btn btn-d" style=${{ marginRight: 'auto' }} onClick=${async () => { if (await excluir(`/vendas/${id}`, 'Cancelar esta venda? Os produtos voltam ao estoque e a receita é removida.')) { onMudou(); onClose(); } }}><${Icon} id="trash" />Cancelar venda</button>`}
      <button className="btn btn-o" onClick=${() => whatsapp(v.cliente?.whatsapp || v.cliente?.telefone, `Obrigado pela compra! Venda #${v.id} — total ${brl(v.total)}.`)}><${Icon} id="whats" />WhatsApp</button>
      <button className="btn btn-p" onClick=${() => recibo(v)}><${Icon} id="print" />Recibo / PDF</button>`}>
      <dl className="kv mb"><dt>Cliente</dt><dd>${nomeCli(v)}</dd><dt>Data</dt><dd>${dataHora(v.criadoEm)}</dd><dt>Pagamento</dt><dd>${v.formaPagamento}</dd><dt>Atendente</dt><dd>${v.usuario || '—'}</dd></dl>
      <${Tabela} linhas=${v.itens} colunas=${[{ label: 'Item', key: 'descricao' }, { label: 'Qtd', key: 'quantidade' }, { label: 'Unitário', className: 'num', render: (i) => brl(i.precoUnit) }, { label: 'Subtotal', className: 'num', render: (i) => brl(Number(i.precoUnit) * i.quantidade) }]} />
      <${Totais} t=${t} />
      ${v.parcelas?.length > 0 && html`<h3 className="mt">Pagamento${v.parcelas.length > 1 ? ` em ${v.parcelas.length}x` : ''}</h3>
        <${Tabela} linhas=${v.parcelas} colunas=${[
          { label: 'Parcela', render: (l, i) => (v.parcelas.length > 1 ? `${v.parcelas.indexOf(l) + 1}/${v.parcelas.length}` : 'Única') },
          { label: 'Vencimento', render: (l) => data(l.vencimento) },
          { label: 'Valor', className: 'num money', render: (l) => brl(l.valor) },
          { label: 'Situação', render: (l) => (l.pago ? html`<${Badge} tone="ok">Pago ${data(l.dataPagamento)}<//>` : new Date(l.vencimento) < new Date(hojeISO()) ? html`<${Badge} tone="danger">Atrasada<//>` : html`<${Badge} tone="warn">A receber<//>`) }]}
          acoes=${(l) => html`<button className=${'btn btn-sm ' + (l.pago ? 'btn-o' : 'btn-ok')} onClick=${() => pagar(l)}>${l.pago ? 'Desfazer' : 'Marcar pago'}</button>`} />`}
    <//>`;
}

export function Vendas({ params }) {
  const ini = new Date(); ini.setDate(1);
  const [periodo, setPeriodo] = useState({ inicio: ini.toISOString().slice(0, 10), fim: hojeISO() });
  const [lista, carregando, recarregar] = useApi(`/vendas?inicio=${periodo.inicio}&fim=${periodo.fim}`);
  const [nova, setNova] = useState(!!params.novo);
  const [aberta, setAberta] = useState(params.abrir || null);
  const total = (lista || []).reduce((s, v) => s + Number(v.total), 0);
  const lucro = (lista || []).reduce((s, v) => s + Number(v.total) - Number(v.custoTotal), 0);
  return html`
    <${PageHead} titulo="Vendas" texto="Registro de vendas com baixa automática no estoque.">
      <button className="btn btn-p" onClick=${() => setNova(true)}><${Icon} id="plus" />Nova venda</button>
    <//>
    <div className="stats">
      <div className="stat"><div className="ic tone-primary"><${Icon} id="cart" /></div><div><b>${lista?.length ?? 0}</b><span>Vendas no período</span></div></div>
      <div className="stat"><div className="ic tone-ok"><${Icon} id="cash" /></div><div><b>${brl(total)}</b><span>Total vendido</span></div></div>
      <div className="stat"><div className="ic tone-violet"><${Icon} id="percent" /></div><div><b>${brl(lucro)}</b><span>Lucro bruto</span></div></div>
      <div className="stat"><div className="ic tone-warn"><${Icon} id="tag" /></div><div><b>${brl(lista?.length ? total / lista.length : 0)}</b><span>Ticket médio</span></div></div>
    </div>
    <${Card} icon="cart" titulo="Vendas realizadas" pad=${false} extra=${html`<div className="tools">
      <input type="date" value=${periodo.inicio} onChange=${(e) => setPeriodo({ ...periodo, inicio: e.target.value })} style=${{ width: 'auto' }} />
      <input type="date" value=${periodo.fim} onChange=${(e) => setPeriodo({ ...periodo, fim: e.target.value })} style=${{ width: 'auto' }} /></div>`}>
      <${Tabela} carregando=${carregando} linhas=${lista} onLinha=${(v) => setAberta(v.id)} vazio="Nenhuma venda no período." colunas=${[
        { label: 'Nº', render: (v) => html`<span className="id">#${v.id}</span>` }, { label: 'Data', render: (v) => dataHora(v.criadoEm) },
        { label: 'Cliente', render: nomeCli }, { label: 'Itens', render: (v) => html`${v.itens.length}<span className="sub">${v.itens.slice(0, 2).map((i) => i.descricao).join(', ')}</span>` },
        { label: 'Pagamento', render: (v) => { const r = resumoParcelas(v.parcelas); return html`${v.formaPagamento}${r.total > 1 ? ` · ${r.total}x` : ''}
          <span className="sub">${r.total === 0 ? '' : r.pagas === r.total ? html`<span className="pos">Quitado</span>` : r.atrasadas ? html`<span className="neg">${r.atrasadas} atrasada(s) · ${r.pagas}/${r.total} pagas</span>` : `${r.pagas}/${r.total} pagas`}</span>`; } },
        { label: 'Total', className: 'num money', render: (v) => brl(v.total) }]}
        acoes=${(v) => html`<${BtnIcon} icon="print" title="Recibo" onClick=${() => recibo(v)} />`} />
    <//>
    ${nova && html`<${NovaVenda} onClose=${() => setNova(false)} onCriada=${(v) => { setNova(false); recarregar(); setAberta(v.id); }} />`}
    ${aberta && html`<${DetalheVenda} id=${aberta} onClose=${() => setAberta(null)} onMudou=${recarregar} />`}`;
}
