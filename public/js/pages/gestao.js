import { html, useState, useApi, api, PageHead, Card, Tabela, Tabs, FormModal, Badge, Icon, BtnIcon, salvar, excluir, toast, brl, data, hojeISO, baixarCSV, imprimir, esc, sessao } from '../core.js';

// ---------- Garantias ----------
export function Garantias() {
  const [sit, setSit] = useState('vigentes');
  const [lista, carregando, recarregar] = useApi(`/garantias?situacao=${sit}`);
  const [clientes] = useApi('/clientes');
  const [form, setForm] = useState(null);
  const dias = (g) => Math.ceil((new Date(g.fim) - new Date()) / 86400000);
  const campos = [
    { name: 'clienteId', label: 'Cliente', type: 'select', options: (clientes || []).map((c) => [c.id, c.nome]), col: 3 },
    { name: 'tipo', label: 'Tipo', type: 'select', required: true, semVazio: true, options: [['PRODUTO', 'Produto'], ['SERVICO', 'Serviço']], col: 3 },
    { name: 'descricao', label: 'Descrição', required: true, col: 6 },
    { name: 'inicio', label: 'Início', type: 'date', required: true, col: 3 }, { name: 'fim', label: 'Vencimento', type: 'date', required: true, col: 3 },
    { name: 'observacoes', label: 'Problemas / soluções / observações', type: 'textarea', col: 6 },
  ];
  return html`
    <${PageHead} titulo="Garantias" texto="Garantias geradas automaticamente nas entregas de OS e vendas, ou cadastradas manualmente.">
      <button className="btn btn-p" onClick=${() => setForm({ tipo: 'PRODUTO', inicio: hojeISO() })}><${Icon} id="plus" />Nova garantia</button>
    <//>
    <div className="mb"><${Tabs} valor=${sit} onChange=${setSit} opcoes=${[['vigentes', 'Vigentes'], ['vencendo', 'Vencendo em 30 dias'], ['vencidas', 'Vencidas']]} /></div>
    <${Card} icon="shield" titulo="Garantias" pad=${false}>
      <${Tabela} carregando=${carregando} linhas=${lista} vazio="Nenhuma garantia." onLinha=${(g) => setForm({ ...g, inicio: g.inicio.slice(0, 10), fim: g.fim.slice(0, 10) })} colunas=${[
        { label: 'Descrição', render: (g) => html`<b>${g.descricao}</b>${g.observacoes && html`<span className="sub">${g.observacoes}</span>`}` },
        { label: 'Cliente', render: (g) => g.cliente?.nome || '—' }, { label: 'Tipo', render: (g) => (g.tipo === 'SERVICO' ? 'Serviço' : 'Produto') },
        { label: 'Início', render: (g) => data(g.inicio) },
        { label: 'Vencimento', render: (g) => html`<${Badge} tone=${dias(g) < 0 ? 'gray' : dias(g) <= 30 ? 'warn' : 'ok'}>${data(g.fim)}<//><span className="sub">${dias(g) < 0 ? 'vencida' : `${dias(g)} dia(s)`}</span>` }]}
        acoes=${(g) => html`<${BtnIcon} del icon="trash" title="Excluir" onClick=${async () => (await excluir(`/garantias/${g.id}`)) && recarregar()} />`} />
    <//>
    ${form && html`<${FormModal} titulo=${form.id ? 'Editar garantia' : 'Nova garantia'} campos=${campos} inicial=${form} onClose=${() => setForm(null)}
      onSalvar=${async (v) => { await salvar('/garantias', form.id, v); toast('Garantia salva'); recarregar(); }} />`}`;
}

// ---------- Relatórios ----------
const TIPOS = [['vendas', 'Vendas', 'cart'], ['servicos', 'Serviços (OS)', 'tool'], ['estoque', 'Estoque', 'box'], ['financeiro', 'Financeiro', 'wallet']];

export function Relatorios() {
  const ini = new Date(); ini.setDate(1);
  const [tipo, setTipo] = useState('vendas');
  const [p, setP] = useState({ inicio: ini.toISOString().slice(0, 10), fim: hojeISO() });
  const [r, carregando] = useApi(`/relatorios/${tipo}?inicio=${p.inicio}&fim=${p.fim}`);
  const tipos = TIPOS.filter((t) => t[0] !== 'financeiro' || sessao.admin());
  const nome = tipos.find((t) => t[0] === tipo)[1];
  const fmt = (v, c) => (typeof v === 'number' && !['Itens', 'Qtd', 'Mínimo'].includes(c) ? brl(v) : v);
  const pdf = () => imprimir(`Relatório de ${nome}`, `<p>Período: ${data(r.inicio)} a ${data(r.fim)}</p><table><tr>${r.colunas.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>
    ${r.linhas.map((l) => `<tr>${l.map((v, i) => `<td class="${typeof v === 'number' ? 'r' : ''}">${esc(fmt(v, r.colunas[i]))}</td>`).join('')}</tr>`).join('')}
    <tr>${r.colunas.map((c, i) => `<th class="r">${i in r.totais ? brl(r.totais[i]) : i === 0 ? 'Totais' : ''}</th>`).join('')}</tr></table><p>${r.linhas.length} registro(s)</p>`);
  return html`
    <${PageHead} titulo="Relatórios" texto="Gere, exporte para Excel (CSV) e imprima ou salve em PDF." />
    <div className="tool-grid mb">${tipos.map(([k, l, ic]) => html`<button key=${k} className="tool" style=${tipo === k ? { borderColor: 'var(--primary)' } : null} onClick=${() => setTipo(k)}>
      <div className="ic tone-primary"><${Icon} id=${ic} /></div><b>${l}</b><span>Relatório de ${l.toLowerCase()}</span></button>`)}</div>
    <${Card} icon="chart" titulo=${`Relatório de ${nome}`} pad=${false} extra=${html`<div className="tools">
      ${tipo !== 'estoque' && html`<input type="date" value=${p.inicio} onChange=${(e) => setP({ ...p, inicio: e.target.value })} style=${{ width: 'auto' }} />
      <input type="date" value=${p.fim} onChange=${(e) => setP({ ...p, fim: e.target.value })} style=${{ width: 'auto' }} />`}
      <button className="btn btn-o" disabled=${!r?.linhas.length} onClick=${() => baixarCSV(`relatorio-${tipo}-${p.inicio}`, r.colunas, r.linhas)}><${Icon} id="down" />Excel (CSV)</button>
      <button className="btn btn-o" disabled=${!r?.linhas.length} onClick=${pdf}><${Icon} id="print" />Imprimir / PDF</button></div>`}>
      ${r && html`<${Tabela} carregando=${carregando} linhas=${r.linhas.map((l, i) => ({ id: i, l }))} vazio="Nenhum dado no período."
        colunas=${r.colunas.map((c, i) => ({ label: c, className: typeof r.linhas[0]?.[i] === 'number' ? 'num' : '', render: (x) => fmt(x.l[i], c) }))}
        rodape=${r.linhas.length > 0 && Object.keys(r.totais).length > 0 && html`<tfoot><tr>${r.colunas.map((c, i) => html`<td key=${i} className="num">${i in r.totais ? brl(r.totais[i]) : i === 0 ? 'Totais' : ''}</td>`)}</tr></tfoot>`} />`}
    <//>`;
}
