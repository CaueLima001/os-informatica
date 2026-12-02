import { html, useState, useApi, api, PageHead, Card, Tabela, Tabs, FormModal, Badge, Icon, BtnIcon, Stat, Barras, salvar, excluir, toast, brl, data, hojeISO } from '../core.js';

const CATS = { RECEITA: ['Vendas', 'Serviços', 'Outras receitas'], DESPESA: ['Aluguel', 'Energia', 'Internet / telefone', 'Salários', 'Fornecedores', 'Impostos', 'Marketing', 'Manutenção', 'Outras despesas'] };

export default function Financeiro() {
  const [mes, setMes] = useState(new Date().toISOString().slice(0, 7));
  const [tipo, setTipo] = useState('');
  const [sit, setSit] = useState('');
  const [r, , recResumo] = useApi(`/financeiro/resumo?mes=${mes}`);
  const [lista, carregando, recLista] = useApi(`/lancamentos?mes=${mes}${tipo ? `&tipo=${tipo}` : ''}${sit ? `&pago=${sit}` : ''}`);
  const [form, setForm] = useState(null);
  const recarregar = () => { recResumo(); recLista(); };
  const hoje = new Date(hojeISO());
  const campos = [
    { name: 'tipo', label: 'Tipo', type: 'select', required: true, semVazio: true, options: [['DESPESA', 'Despesa (conta a pagar)'], ['RECEITA', 'Receita (conta a receber)']], col: 3 },
    { name: 'categoria', label: 'Categoria', type: 'select', required: true, options: [...CATS.DESPESA, ...CATS.RECEITA], col: 3 },
    { name: 'descricao', label: 'Descrição', required: true, col: 6 },
    { name: 'valor', label: 'Valor (R$)', type: 'number', min: 0, required: true, col: 2 },
    { name: 'vencimento', label: 'Vencimento', type: 'date', required: true, col: 2 },
    { name: 'fixa', label: 'Despesa fixa (recorrente)', type: 'checkbox', col: 2 },
    { name: 'pago', label: 'Já foi pago / recebido', type: 'checkbox', col: 6 },
  ];
  return html`
    <${PageHead} titulo="Financeiro" texto="Fluxo de caixa, contas a pagar e receber, lucro bruto e líquido.">
      <input type="month" value=${mes} onChange=${(e) => setMes(e.target.value)} style=${{ width: 'auto' }} />
      <button className="btn btn-p" onClick=${() => setForm({ tipo: 'DESPESA', vencimento: hojeISO() })}><${Icon} id="plus" />Novo lançamento</button>
    <//>
    ${r && html`<div className="stats">
      <${Stat} icon="in" tone="ok" valor=${brl(r.entradas)} label="Entradas (recebido)" />
      <${Stat} icon="out" tone="danger" valor=${brl(r.saidas)} label="Saídas (pago)" />
      <${Stat} icon="wallet" tone=${r.saldo >= 0 ? 'primary' : 'danger'} valor=${brl(r.saldo)} label="Saldo do mês" />
      <${Stat} icon="clock" tone="warn" valor=${brl(r.aReceber)} label="A receber" />
      <${Stat} icon="alert" tone="warn" valor=${brl(r.aPagar)} label=${`A pagar${r.vencidas ? ` · ${r.vencidas} vencida(s)` : ''}`} />
      <${Stat} icon="chart" tone="violet" valor=${brl(r.lucroBruto)} label="Lucro bruto (vendas + OS)" />
      <${Stat} icon="cash" tone=${r.lucroLiquido >= 0 ? 'ok' : 'danger'} valor=${brl(r.lucroLiquido)} label="Lucro líquido" />
      <${Stat} icon="list" tone="gray" valor=${`${brl(r.despesasFixas)} / ${brl(r.despesasVariaveis)}`} label="Despesas fixas / variáveis" />
    </div>
    ${r.fluxo.length > 0 && html`<${Card} icon="chart" titulo="Fluxo de caixa diário"><${Barras} altura=${200} rotulos=${r.fluxo.map((f) => f.data.slice(8))} series=${[
      { nome: 'Entradas', cor: '#10b981', valores: r.fluxo.map((f) => f.entradas) }, { nome: 'Saídas', cor: '#f87171', valores: r.fluxo.map((f) => f.saidas) }]} /><//>`}`}
    <${Card} icon="wallet" titulo="Lançamentos do mês" pad=${false} extra=${html`<div className="tools">
      <${Tabs} valor=${tipo} onChange=${setTipo} opcoes=${[['', 'Todos'], ['RECEITA', 'Receitas'], ['DESPESA', 'Despesas']]} />
      <${Tabs} valor=${sit} onChange=${setSit} opcoes=${[['', 'Qualquer'], ['false', 'Pendentes'], ['true', 'Pagos']]} /></div>`}>
      <${Tabela} carregando=${carregando} linhas=${lista} vazio="Nenhum lançamento neste mês." onLinha=${(l) => setForm({ ...l, vencimento: l.vencimento.slice(0, 10) })} colunas=${[
        { label: 'Vencimento', render: (l) => data(l.vencimento) },
        { label: 'Descrição', render: (l) => html`<b>${l.descricao}</b><span className="sub">${l.categoria}${l.fixa ? ' · fixa' : ''}</span>` },
        { label: 'Tipo', render: (l) => html`<${Badge} tone=${l.tipo === 'RECEITA' ? 'ok' : 'danger'}>${l.tipo === 'RECEITA' ? 'Receita' : 'Despesa'}<//>` },
        { label: 'Situação', render: (l) => l.pago ? html`<${Badge} tone="ok">Pago ${data(l.dataPagamento)}<//>` : new Date(l.vencimento) < hoje ? html`<${Badge} tone="danger">Vencido<//>` : html`<${Badge} tone="warn">Pendente<//>` },
        { label: 'Valor', className: 'num money', render: (l) => html`<span className=${l.tipo === 'RECEITA' ? 'pos' : 'neg'}>${l.tipo === 'RECEITA' ? '' : '− '}${brl(l.valor)}</span>` }]}
        acoes=${(l) => html`<button className=${'btn btn-sm ' + (l.pago ? 'btn-o' : 'btn-ok')} onClick=${async () => { await api(`/lancamentos/${l.id}/pagar`, { method: 'POST' }); recarregar(); }}>${l.pago ? 'Reabrir' : 'Dar baixa'}</button>
          <${BtnIcon} del icon="trash" title="Excluir" onClick=${async () => (await excluir(`/lancamentos/${l.id}`)) && recarregar()} />`} />
    <//>
    ${form && html`<${FormModal} titulo=${form.id ? 'Editar lançamento' : 'Novo lançamento'} campos=${campos} inicial=${form} onClose=${() => setForm(null)}
      onSalvar=${async (v) => { await salvar('/lancamentos', form.id, v); toast('Lançamento salvo'); recarregar(); }} />`}`;
}

