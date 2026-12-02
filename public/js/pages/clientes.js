import { html, useState, useApi, PageHead, Card, Tabela, Busca, BtnIcon, FormModal, Modal, Avatar, Badge, Icon, Loading, salvar, excluir, toast, data, brl, whatsapp } from '../core.js';
import { STATUS_OS } from './os.js';

export const CAMPOS_CLIENTE = [
  { name: 'nome', label: 'Nome / Razão social', required: true, col: 4 },
  { name: 'cpfCnpj', label: 'CPF / CNPJ', col: 2 },
  { name: 'telefone', label: 'Telefone', required: true, col: 2 },
  { name: 'whatsapp', label: 'WhatsApp', col: 2, placeholder: 'Se diferente do telefone' },
  { name: 'email', label: 'E-mail', type: 'email', col: 2 },
  { name: 'endereco', label: 'Endereço', col: 6 },
  { name: 'observacoes', label: 'Observações', type: 'textarea', col: 6 },
];

const CAMPOS_EQUIP = [
  { name: 'tipo', label: 'Tipo', type: 'select', required: true, options: ['Notebook', 'Desktop', 'All-in-one', 'Monitor', 'Impressora', 'Celular', 'Tablet', 'Console', 'Roteador', 'Outro'], col: 2 },
  { name: 'marca', label: 'Marca', col: 2 }, { name: 'modelo', label: 'Modelo', col: 2 },
  { name: 'numeroSerie', label: 'Nº de série', col: 3 }, { name: 'observacoes', label: 'Observações', col: 3 },
];

export function Ficha({ id, onClose, ir }) {
  const [c, carregando, recarregar] = useApi(`/clientes/${id}`);
  const [equip, setEquip] = useState(null);
  const [editar, setEditar] = useState(false);
  if (!c) return html`<${Modal} titulo="Cliente" onClose=${onClose}>${carregando && html`<${Loading} />`}<//>`;
  const fone = c.whatsapp || c.telefone;
  return html`
    <${Modal} titulo=${c.nome} onClose=${onClose} tamanho="lg" rodape=${html`
      <button className="btn btn-o" onClick=${() => whatsapp(fone, `Olá ${c.nome.split(' ')[0]}, tudo bem?`)}><${Icon} id="whats" />WhatsApp</button>
      <button className="btn btn-o" onClick=${() => setEditar(true)}><${Icon} id="edit" />Editar</button>
      <button className="btn btn-p" onClick=${() => { onClose(); ir('os', { novo: true, clienteId: c.id }); }}><${Icon} id="tool" />Nova OS</button>`}>
      <dl className="kv mb">
        <dt>CPF/CNPJ</dt><dd>${c.cpfCnpj || '—'}</dd><dt>Telefone</dt><dd>${c.telefone}${c.whatsapp ? ` · WhatsApp ${c.whatsapp}` : ''}</dd>
        <dt>E-mail</dt><dd>${c.email || '—'}</dd><dt>Endereço</dt><dd>${c.endereco || '—'}</dd>
        ${c.observacoes && html`<dt>Observações</dt><dd>${c.observacoes}</dd>`}<dt>Cliente desde</dt><dd>${data(c.criadoEm)}</dd>
      </dl>
      <${Card} icon="monitor" titulo=${`Equipamentos (${c.equipamentos.length})`} pad=${false} extra=${html`<button className="btn btn-o btn-sm" onClick=${() => setEquip({})}><${Icon} id="plus" />Adicionar</button>`}>
        <${Tabela} vazio="Nenhum equipamento cadastrado." linhas=${c.equipamentos} colunas=${[
          { label: 'Tipo', key: 'tipo' }, { label: 'Marca / modelo', render: (e) => [e.marca, e.modelo].filter(Boolean).join(' ') || '—' },
          { label: 'Nº série', render: (e) => e.numeroSerie || '—' }, { label: 'Obs.', render: (e) => e.observacoes || '—' }]}
          acoes=${(e) => html`<${BtnIcon} icon="edit" title="Editar" onClick=${() => setEquip(e)} /><${BtnIcon} del icon="trash" title="Excluir" onClick=${async () => (await excluir(`/equipamentos/${e.id}`)) && recarregar()} />`} />
      <//>
      <${Card} icon="tool" titulo=${`Histórico de manutenções (${c.ordens.length})`} pad=${false}>
        <${Tabela} vazio="Nenhuma OS." linhas=${c.ordens} onLinha=${(o) => { onClose(); ir('os', { abrir: o.id }); }} colunas=${[
          { label: 'OS', render: (o) => html`<span className="id">#${o.id}</span>` }, { label: 'Entrada', render: (o) => data(o.dataEntrada) },
          { label: 'Equipamento', render: (o) => html`${o.equipamento}<span className="sub">${o.defeito}</span>` },
          { label: 'Status', render: (o) => html`<${Badge} tone=${STATUS_OS[o.status][1]}>${STATUS_OS[o.status][0]}<//>` },
          { label: 'Valor', className: 'num', render: (o) => brl(o.valor) }]} />
      <//>
      <div className="cols-2">
        <${Card} icon="cart" titulo=${`Compras (${c.vendas.length})`} pad=${false}>
          <${Tabela} vazio="Nenhuma compra." linhas=${c.vendas} colunas=${[
            { label: 'Venda', render: (v) => html`<span className="id">#${v.id}</span>` }, { label: 'Data', render: (v) => data(v.criadoEm) },
            { label: 'Itens', render: (v) => v.itens.map((i) => i.descricao).join(', ') }, { label: 'Total', className: 'num', render: (v) => brl(v.total) }]} />
        <//>
        <${Card} icon="shield" titulo=${`Garantias (${c.garantias.length})`} pad=${false}>
          <${Tabela} vazio="Nenhuma garantia." linhas=${c.garantias} colunas=${[
            { label: 'Descrição', key: 'descricao' },
            { label: 'Vence', render: (g) => html`<${Badge} tone=${new Date(g.fim) < new Date() ? 'gray' : 'ok'}>${data(g.fim)}<//>` }]} />
        <//>
      </div>
      ${equip && html`<${FormModal} titulo=${equip.id ? 'Editar equipamento' : 'Novo equipamento'} campos=${CAMPOS_EQUIP} inicial=${equip}
        onClose=${() => setEquip(null)} onSalvar=${async (v) => { await salvar('/equipamentos', equip.id, { ...v, clienteId: c.id }); toast('Equipamento salvo'); recarregar(); }} />`}
      ${editar && html`<${FormModal} titulo="Editar cliente" campos=${CAMPOS_CLIENTE} inicial=${c} onClose=${() => setEditar(false)}
        onSalvar=${async (v) => { await salvar('/clientes', c.id, v); toast('Cliente atualizado'); recarregar(); }} />`}
    <//>`;
}

export default function Clientes({ ir, params }) {
  const [q, setQ] = useState('');
  const [lista, carregando, recarregar] = useApi(`/clientes?q=${encodeURIComponent(q)}`);
  const [form, setForm] = useState(params.novo ? {} : null);
  const [ficha, setFicha] = useState(params.abrir || null);
  return html`
    <${PageHead} titulo="Clientes" texto="Cadastro completo, equipamentos e histórico de cada cliente.">
      <button className="btn btn-p" onClick=${() => setForm({})}><${Icon} id="plus" />Novo cliente</button>
    <//>
    <${Card} icon="users" titulo=${`${lista?.length ?? 0} clientes`} pad=${false} extra=${html`<${Busca} valor=${q} onChange=${setQ} placeholder="Nome, telefone, CPF/CNPJ ou e-mail" />`}>
      <${Tabela} carregando=${carregando} linhas=${lista} onLinha=${(c) => setFicha(c.id)} vazio=${q ? 'Nenhum cliente encontrado.' : 'Nenhum cliente cadastrado.'} colunas=${[
        { label: 'Cliente', render: (c) => html`<div className="who"><${Avatar} nome=${c.nome} /><div><b>${c.nome}</b><span className="sub">${c.cpfCnpj || c.email || ''}</span></div></div>` },
        { label: 'Contato', render: (c) => html`${c.telefone}${c.whatsapp && html`<span className="sub">WhatsApp ${c.whatsapp}</span>`}` },
        { label: 'OS', render: (c) => c._count.ordens }, { label: 'Compras', render: (c) => c._count.vendas },
        { label: 'Equip.', render: (c) => c._count.equipamentos }]}
        acoes=${(c) => html`
          <${BtnIcon} icon="whats" title="WhatsApp" onClick=${() => whatsapp(c.whatsapp || c.telefone, `Olá ${c.nome.split(' ')[0]}!`)} />
          <${BtnIcon} icon="edit" title="Editar" onClick=${() => setForm(c)} />
          <${BtnIcon} del icon="trash" title="Excluir" onClick=${async () => (await excluir(`/clientes/${c.id}`, `Excluir o cliente ${c.nome}?`)) && recarregar()} />`} />
    <//>
    ${form && html`<${FormModal} titulo=${form.id ? 'Editar cliente' : 'Novo cliente'} campos=${CAMPOS_CLIENTE} inicial=${form} onClose=${() => setForm(null)}
      onSalvar=${async (v) => { await salvar('/clientes', form.id, v); toast(form.id ? 'Cliente atualizado' : 'Cliente cadastrado'); recarregar(); }} />`}
    ${ficha && html`<${Ficha} id=${ficha} ir=${ir} onClose=${() => { setFicha(null); recarregar(); }} />`}`;
}
