import { html, useState, useApi, api, PageHead, Card, Tabela, Busca, Tabs, FormModal, Modal, Campo, useForm, Badge, Icon, BtnIcon, Stat, salvar, excluir, toast, brl, pct, dataHora, CATEGORIAS } from '../core.js';

const margem = (p) => (Number(p.preco) ? ((Number(p.preco) - Number(p.custo)) / Number(p.preco)) * 100 : 0);

function FormProduto({ produto, onClose, onSalvo }) {
  const [fornecedores] = useApi('/fornecedores');
  const campos = [
    { name: 'nome', label: 'Nome do produto', required: true, col: 4 },
    { name: 'sku', label: 'Código / SKU', col: 2 },
    { name: 'categoria', label: 'Categoria', type: 'select', required: true, options: CATEGORIAS, col: 2 },
    { name: 'marca', label: 'Marca', col: 2 },
    { name: 'fornecedorId', label: 'Fornecedor', type: 'select', options: (fornecedores || []).map((f) => [f.id, f.nome]), col: 2 },
    { name: 'custo', label: 'Custo (R$)', type: 'number', min: 0, col: 2 },
    { name: 'preco', label: 'Preço de venda (R$)', type: 'number', min: 0, col: 2 },
    { name: 'quantidade', label: 'Quantidade em estoque', type: 'number', step: 1, min: 0, col: 2, hint: produto.id ? 'Alterar gera um ajuste no histórico' : '' },
    { name: 'estoqueMinimo', label: 'Estoque mínimo', type: 'number', step: 1, min: 0, col: 2 },
    { name: 'garantiaMeses', label: 'Garantia (meses)', type: 'number', step: 1, min: 0, col: 2 },
    ...(produto.id ? [{ name: 'ativo', label: 'Produto ativo', type: 'checkbox', col: 2 }] : []),
  ];
  return html`<${FormModal} titulo=${produto.id ? 'Editar produto' : 'Novo produto'} campos=${campos} inicial=${{ ativo: true, ...produto }} onClose=${onClose}
    extra=${(v) => { const l = (Number(v.preco) || 0) - (Number(v.custo) || 0); return html`<div className="result"><b>Lucro por unidade:</b> <span className=${l >= 0 ? 'pos' : 'neg'}>${brl(l)}</span> · margem ${pct(margem(v))} · markup ${pct(Number(v.custo) ? (l / Number(v.custo)) * 100 : 0)}</div>`; }}
    onSalvar=${async (v) => { await salvar('/produtos', produto.id, v); toast('Produto salvo'); onSalvo(); }} />`;
}

function Movimentar({ produto, onClose, onSalvo }) {
  const [v, set] = useForm({ tipo: 'ENTRADA', quantidade: 1, motivo: '' });
  const enviar = async (e) => {
    e.preventDefault();
    try { await api(`/produtos/${produto.id}/movimentar`, { method: 'POST', body: v }); toast('Estoque atualizado'); onSalvo(); onClose(); } catch {}
  };
  return html`<${Modal} titulo=${`Movimentar estoque — ${produto.nome}`} onClose=${onClose}>
    <form onSubmit=${enviar}>
      <p className="muted mb">Estoque atual: <b>${produto.quantidade}</b> unidade(s)</p>
      <div className="fgrid">
        <${Campo} f=${{ name: 'tipo', label: 'Tipo', type: 'select', semVazio: true, options: [['ENTRADA', 'Entrada (compra / devolução)'], ['SAIDA', 'Saída (perda / uso interno)']], col: 3 }} valor=${v.tipo} onChange=${set} />
        <${Campo} f=${{ name: 'quantidade', label: 'Quantidade', type: 'number', step: 1, min: 1, required: true, col: 3 }} valor=${v.quantidade} onChange=${set} />
        <${Campo} f=${{ name: 'motivo', label: 'Motivo', col: 6, placeholder: 'Ex: Compra NF 1234' }} valor=${v.motivo} onChange=${set} />
      </div>
      <div className="modal-f" style=${{ margin: '20px -20px -20px' }}><button type="button" className="btn btn-o" onClick=${onClose}>Cancelar</button><button className="btn btn-p">Confirmar</button></div>
    </form><//>`;
}

export function Produtos() {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [sit, setSit] = useState('');
  const [lista, carregando, recarregar] = useApi(`/produtos?q=${encodeURIComponent(q)}${cat ? `&categoria=${encodeURIComponent(cat)}` : ''}`);
  const [form, setForm] = useState(null);
  const [mov, setMov] = useState(null);
  const todos = lista || [];
  const baixo = todos.filter((p) => p.ativo && p.quantidade <= p.estoqueMinimo);
  const filtrados = sit === 'baixo' ? baixo : sit === 'inativos' ? todos.filter((p) => !p.ativo) : todos.filter((p) => sit || p.ativo);
  return html`
    <${PageHead} titulo="Produtos e estoque" texto="Cadastro, preços, lucro e controle de quantidade.">
      <button className="btn btn-p" onClick=${() => setForm({})}><${Icon} id="plus" />Novo produto</button>
    <//>
    <div className="stats">
      <${Stat} icon="box" valor=${todos.filter((p) => p.ativo).length} label="Produtos ativos" />
      <${Stat} icon="cash" tone="ok" valor=${brl(todos.reduce((s, p) => s + Number(p.custo) * p.quantidade, 0))} label="Valor em estoque (custo)" />
      <${Stat} icon="tag" tone="violet" valor=${brl(todos.reduce((s, p) => s + Number(p.preco) * p.quantidade, 0))} label="Valor em estoque (venda)" />
      <${Stat} icon="alert" tone=${baixo.length ? 'danger' : 'gray'} valor=${baixo.length} label="Abaixo do mínimo" onClick=${() => setSit('baixo')} />
    </div>
    <${Card} icon="box" titulo="Produtos" pad=${false} extra=${html`<div className="tools">
      <${Busca} valor=${q} onChange=${setQ} placeholder="Nome, SKU, marca" />
      <select value=${cat} onChange=${(e) => setCat(e.target.value)}><option value="">Todas as categorias</option>${CATEGORIAS.map((c) => html`<option key=${c}>${c}</option>`)}</select>
      <${Tabs} valor=${sit} onChange=${setSit} opcoes=${[['', 'Ativos'], ['baixo', 'Repor', baixo.length], ['inativos', 'Inativos'], ['todos', 'Todos']]} /></div>`}>
      <${Tabela} carregando=${carregando} linhas=${filtrados} vazio="Nenhum produto." onLinha=${(p) => setForm(p)} colunas=${[
        { label: 'Produto', render: (p) => html`<b>${p.nome}</b><span className="sub">${[p.sku, p.marca, p.fornecedor?.nome].filter(Boolean).join(' · ')}</span>` },
        { label: 'Categoria', key: 'categoria' },
        { label: 'Quantidade', render: (p) => html`<${Badge} tone=${!p.ativo ? 'gray' : p.quantidade <= p.estoqueMinimo ? 'danger' : 'ok'}>${p.quantidade} un.<//><span className="sub">mín. ${p.estoqueMinimo}</span>` },
        { label: 'Custo', className: 'num', render: (p) => brl(p.custo) }, { label: 'Preço', className: 'num money', render: (p) => brl(p.preco) },
        { label: 'Lucro', className: 'num', render: (p) => html`<span className=${margem(p) >= 0 ? 'pos' : 'neg'}>${brl(Number(p.preco) - Number(p.custo))}</span><span className="sub">${pct(margem(p))}</span>` }]}
        acoes=${(p) => html`<${BtnIcon} icon="swap" title="Entrada / saída" onClick=${() => setMov(p)} />
          <${BtnIcon} icon="edit" title="Editar" onClick=${() => setForm(p)} />
          <${BtnIcon} del icon="trash" title="Excluir" onClick=${async () => (await excluir(`/produtos/${p.id}`, `Excluir ${p.nome}?`)) && recarregar()} />`} />
    <//>
    ${form && html`<${FormProduto} produto=${form} onClose=${() => setForm(null)} onSalvo=${recarregar} />`}
    ${mov && html`<${Movimentar} produto=${mov} onClose=${() => setMov(null)} onSalvo=${recarregar} />`}`;
}

export function Movimentacoes() {
  const [lista, carregando] = useApi('/estoque/movimentos');
  return html`
    <${PageHead} titulo="Movimentações de estoque" texto="Histórico de entradas e saídas (últimas 300)." />
    <${Card} icon="swap" titulo="Histórico" pad=${false}>
      <${Tabela} carregando=${carregando} linhas=${lista} vazio="Nenhuma movimentação." colunas=${[
        { label: 'Data', render: (m) => dataHora(m.data) }, { label: 'Produto', render: (m) => m.produto.nome },
        { label: 'Tipo', render: (m) => html`<${Badge} tone=${m.tipo === 'ENTRADA' ? 'ok' : 'danger'}>${m.tipo === 'ENTRADA' ? 'Entrada' : 'Saída'}<//>` },
        { label: 'Qtd', className: 'num', render: (m) => (m.tipo === 'ENTRADA' ? '+' : '−') + m.quantidade },
        { label: 'Motivo', render: (m) => m.motivo || '—' }, { label: 'Usuário', render: (m) => m.usuario || '—' }]} />
    <//>`;
}

const CAMPOS_FORN = [
  { name: 'nome', label: 'Nome / Razão social', required: true, col: 4 }, { name: 'cnpj', label: 'CNPJ', col: 2 },
  { name: 'contato', label: 'Pessoa de contato', col: 2 }, { name: 'telefone', label: 'Telefone', col: 2 }, { name: 'email', label: 'E-mail', type: 'email', col: 2 },
];

export function Fornecedores() {
  const [q, setQ] = useState('');
  const [lista, carregando, recarregar] = useApi(`/fornecedores?q=${encodeURIComponent(q)}`);
  const [form, setForm] = useState(null);
  return html`
    <${PageHead} titulo="Fornecedores" texto="Empresas de onde você compra produtos e peças.">
      <button className="btn btn-p" onClick=${() => setForm({})}><${Icon} id="plus" />Novo fornecedor</button>
    <//>
    <${Card} icon="truck" titulo="Fornecedores" pad=${false} extra=${html`<${Busca} valor=${q} onChange=${setQ} />`}>
      <${Tabela} carregando=${carregando} linhas=${lista} vazio="Nenhum fornecedor." onLinha=${setForm} colunas=${[
        { label: 'Fornecedor', render: (f) => html`<b>${f.nome}</b><span className="sub">${f.cnpj || ''}</span>` },
        { label: 'Contato', render: (f) => f.contato || '—' }, { label: 'Telefone', render: (f) => f.telefone || '—' },
        { label: 'E-mail', render: (f) => f.email || '—' }, { label: 'Produtos', render: (f) => f._count.produtos }]}
        acoes=${(f) => html`<${BtnIcon} icon="edit" title="Editar" onClick=${() => setForm(f)} /><${BtnIcon} del icon="trash" title="Excluir" onClick=${async () => (await excluir(`/fornecedores/${f.id}`)) && recarregar()} />`} />
    <//>
    ${form && html`<${FormModal} titulo=${form.id ? 'Editar fornecedor' : 'Novo fornecedor'} campos=${CAMPOS_FORN} inicial=${form} onClose=${() => setForm(null)}
      onSalvar=${async (v) => { await salvar('/fornecedores', form.id, v); toast('Fornecedor salvo'); recarregar(); }} />`}`;
}
