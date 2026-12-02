import { html, useState, useEffect, useApi, api, PageHead, Card, Tabela, Busca, Tabs, Modal, Campo, useForm, Badge, Icon, Loading, Avatar, BtnIcon, salvar, excluir, toast, brl, data, dataHora, esc, imprimir, whatsapp } from '../core.js';
import { ItemEditor, calcTotais, Totais, itensHTML } from '../itens.js';

// status: [rótulo, tom do badge, cor do gráfico]
export const STATUS_OS = {
  RECEBIDO: ['Recebido', 'primary', '#4c7dff'],
  EM_DIAGNOSTICO: ['Em diagnóstico', 'violet', '#8b5cf6'],
  AGUARDANDO_APROVACAO: ['Aguardando aprovação', 'warn', '#f59e0b'],
  EM_MANUTENCAO: ['Em manutenção', 'warn', '#f97316'],
  CONCLUIDO: ['Concluído', 'ok', '#10b981'],
  ENTREGUE: ['Entregue', 'gray', '#94a3b8'],
};
export const StatusOS = ({ s }) => html`<${Badge} tone=${STATUS_OS[s][1]}>${STATUS_OS[s][0]}<//>`;

const CAMPOS_EQ = [
  { name: 'equipamento', label: 'Equipamento', required: true, col: 2, placeholder: 'Ex: Notebook' },
  { name: 'marca', label: 'Marca', col: 2 }, { name: 'modelo', label: 'Modelo', col: 2 },
  { name: 'numeroSerie', label: 'Nº de série', col: 2 }, { name: 'acessorios', label: 'Acessórios entregues', col: 4, placeholder: 'Ex: carregador, mochila' },
  { name: 'defeito', label: 'Defeito relatado', type: 'textarea', required: true, col: 6 },
];
const CAMPOS_TEC = [
  { name: 'diagnostico', label: 'Diagnóstico técnico', type: 'textarea', col: 3 },
  { name: 'servico', label: 'Serviço executado', type: 'textarea', col: 3 },
  { name: 'maoDeObra', label: 'Mão de obra (R$)', type: 'number', min: 0, col: 2 },
  { name: 'garantiaDias', label: 'Garantia (dias)', type: 'number', step: 1, min: 0, col: 2 },
];

function NovaOS({ onClose, onCriada, clienteInicial }) {
  const [clientes] = useApi('/clientes');
  const [v, set, setV] = useForm({ clienteId: clienteInicial || '', garantiaDias: 90, maoDeObra: '' });
  const [equips] = useApi(v.clienteId ? `/equipamentos?clienteId=${v.clienteId}` : null);
  const [enviando, setEnviando] = useState(false);
  const usarEquip = (id) => {
    const e = equips?.find((x) => String(x.id) === id);
    setV((s) => ({ ...s, equipamentoId: id, ...(e ? { equipamento: e.tipo, marca: e.marca || '', modelo: e.modelo || '', numeroSerie: e.numeroSerie || '' } : {}) }));
  };
  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    try { const os = await api('/ordens', { method: 'POST', body: v }); toast(`OS #${os.id} aberta`); onCriada(os); } catch {} finally { setEnviando(false); }
  };
  return html`
    <${Modal} titulo="Abrir ordem de serviço" onClose=${onClose} tamanho="md">
      <form onSubmit=${enviar}>
        <div className="fgrid">
          <${Campo} f=${{ name: 'clienteId', label: 'Cliente', type: 'select', required: true, col: 3, options: (clientes || []).map((c) => [c.id, `${c.nome} · ${c.telefone}`]) }} valor=${v.clienteId} onChange=${set} />
          <${Campo} f=${{ name: 'equipamentoId', label: 'Equipamento cadastrado', type: 'select', col: 3, vazio: equips?.length ? 'Selecionar (opcional)' : 'Nenhum cadastrado', options: (equips || []).map((e) => [e.id, [e.tipo, e.marca, e.modelo].filter(Boolean).join(' ')]) }} valor=${v.equipamentoId} onChange=${(k, val) => usarEquip(val)} />
          ${CAMPOS_EQ.map((f) => html`<${Campo} key=${f.name} f=${f} valor=${v[f.name]} onChange=${set} />`)}
          <${Campo} f=${{ name: 'maoDeObra', label: 'Mão de obra prevista (R$)', type: 'number', min: 0, col: 3 }} valor=${v.maoDeObra} onChange=${set} />
          <${Campo} f=${{ name: 'garantiaDias', label: 'Garantia do serviço (dias)', type: 'number', step: 1, min: 0, col: 3 }} valor=${v.garantiaDias} onChange=${set} />
        </div>
        <div className="modal-f" style=${{ margin: '20px -20px -20px' }}>
          <button type="button" className="btn btn-o" onClick=${onClose}>Cancelar</button>
          <button className="btn btn-p" disabled=${enviando}><${Icon} id="ok" />Abrir OS</button>
        </div>
      </form>
    <//>`;
}

function docOS(o, tipo) {
  const c = o.cliente;
  const pecas = o.itens.reduce((s, i) => s + Number(i.precoUnit) * i.quantidade, 0);
  const cab = `<div class="grid box"><div><b>Cliente:</b> ${esc(c.nome)}</div><div><b>CPF/CNPJ:</b> ${esc(c.cpfCnpj || '—')}</div>
    <div><b>Telefone:</b> ${esc(c.telefone)}</div><div><b>Entrada:</b> ${dataHora(o.dataEntrada)}</div>
    <div><b>Equipamento:</b> ${esc([o.equipamento, o.marca, o.modelo].filter(Boolean).join(' '))}</div><div><b>Nº série:</b> ${esc(o.numeroSerie || '—')}</div>
    <div><b>Acessórios:</b> ${esc(o.acessorios || '—')}</div><div><b>Status:</b> ${STATUS_OS[o.status][0]}</div></div>`;
  if (tipo === 'retirada') {
    const fim = o.dataSaida ? new Date(new Date(o.dataSaida).getTime() + o.garantiaDias * 86400000) : null;
    imprimir(`Comprovante de retirada — OS #${o.id}`, `${cab}
      <h2>Serviço executado</h2><div class="box">${esc(o.servico || o.diagnostico || '—')}</div>
      <p class="tot">Valor total: ${brl(o.valor)}</p>
      <div class="box"><b>Garantia:</b> ${o.garantiaDias} dias${fim ? ` — válida até ${data(fim)}` : ''}. A garantia cobre exclusivamente o serviço executado e as peças substituídas, não cobrindo mau uso, quedas, líquidos ou violação do lacre.</div>
      <p>Declaro que retirei o equipamento acima descrito em perfeitas condições de funcionamento.</p>
      <div class="ass"><div>Assinatura do cliente</div><div>Responsável técnico</div></div>`);
  } else {
    imprimir(`Ordem de serviço #${o.id}`, `${cab}
      <h2>Defeito relatado</h2><div class="box">${esc(o.defeito)}</div>
      <h2>Diagnóstico técnico</h2><div class="box">${esc(o.diagnostico || 'A definir')}</div>
      ${o.servico ? `<h2>Serviço</h2><div class="box">${esc(o.servico)}</div>` : ''}
      ${o.itens.length ? `<h2>Peças utilizadas</h2>${itensHTML(o.itens, esc)}` : ''}
      <table><tr><td>Mão de obra</td><td class="r">${brl(o.maoDeObra)}</td></tr><tr><td>Peças</td><td class="r">${brl(pecas)}</td></tr>
      <tr><td class="tot">Total</td><td class="r tot">${brl(o.valor)}</td></tr></table>
      <p><small>Garantia do serviço: ${o.garantiaDias} dias a partir da entrega. Equipamentos não retirados em até 90 dias após a conclusão poderão ser descartados conforme a legislação.</small></p>
      <div class="ass"><div>Assinatura do cliente</div><div>Responsável técnico</div></div>`);
  }
}

function DetalheOS({ id, onClose, onMudou }) {
  const [o, carregando, recarregar] = useApi(`/ordens/${id}`);
  const [v, set, setV] = useForm({});
  const [itens, setItens] = useState([]);
  const [novoStatus, setNovoStatus] = useState('');
  const [obs, setObs] = useState('');
  const [enviando, setEnviando] = useState(false);
  useEffect(() => {
    if (!o) return;
    setV({ ...o, maoDeObra: Number(o.maoDeObra) });
    setItens(o.itens.map((i) => ({ ...i, _k: i.id, tipo: i.produtoId ? 'PRODUTO' : 'SERVICO' })));
    setNovoStatus(o.status);
  }, [o]);
  if (!o || !v.id) return html`<${Modal} titulo="Ordem de serviço" onClose=${onClose}>${carregando && html`<${Loading} />`}<//>`;

  const entregue = o.status === 'ENTREGUE';
  const t = calcTotais(itens);
  const total = t.subtotal + (Number(v.maoDeObra) || 0);
  const salvarOS = async () => {
    setEnviando(true);
    try {
      const campos = ['equipamento', 'marca', 'modelo', 'numeroSerie', 'acessorios', 'defeito', 'diagnostico', 'servico', 'maoDeObra', 'garantiaDias'];
      await api(`/ordens/${id}`, { method: 'PUT', body: { ...Object.fromEntries(campos.map((k) => [k, v[k]])), ...(entregue ? {} : { itens }) } });
      toast('OS salva'); recarregar(); onMudou();
    } catch {} finally { setEnviando(false); }
  };
  const mudarStatus = async () => {
    if (novoStatus === o.status) return;
    if (novoStatus === 'ENTREGUE' && !confirm('Confirmar entrega? Será gerada a garantia e lançada a receita no financeiro.')) return;
    await api(`/ordens/${id}`, { method: 'PUT', body: { status: novoStatus, observacao: obs } });
    toast(`Status: ${STATUS_OS[novoStatus][0]}`); setObs(''); recarregar(); onMudou();
  };
  const msg = `Olá ${o.cliente.nome.split(' ')[0]}! Sua OS #${o.id} (${o.equipamento}) está com status: *${STATUS_OS[o.status][0]}*.${o.diagnostico ? `\nDiagnóstico: ${o.diagnostico}` : ''}${Number(o.valor) ? `\nValor: ${brl(o.valor)}` : ''}`;

  return html`
    <${Modal} titulo=${html`OS #${o.id} <span style=${{ marginLeft: 8 }}><${StatusOS} s=${o.status} /></span>`} onClose=${onClose} tamanho="lg" rodape=${html`
      <button className="btn btn-d" style=${{ marginRight: 'auto' }} onClick=${async () => { if (await excluir(`/ordens/${id}`, 'Excluir esta OS? As peças voltam ao estoque.')) { onMudou(); onClose(); } }}><${Icon} id="trash" />Excluir</button>
      <button className="btn btn-o" onClick=${() => whatsapp(o.cliente.whatsapp || o.cliente.telefone, msg)}><${Icon} id="whats" />Avisar cliente</button>
      <button className="btn btn-o" onClick=${() => docOS(o)}><${Icon} id="print" />Imprimir OS / PDF</button>
      ${['CONCLUIDO', 'ENTREGUE'].includes(o.status) && html`<button className="btn btn-o" onClick=${() => docOS(o, 'retirada')}><${Icon} id="file" />Comprovante de retirada</button>`}
      <button className="btn btn-p" disabled=${enviando} onClick=${salvarOS}><${Icon} id="ok" />Salvar alterações</button>`}>
      <div className="cols">
        <div>
          <div className="who mb"><${Avatar} nome=${o.cliente.nome} /><div><b>${o.cliente.nome}</b><span className="sub">${o.cliente.telefone} · entrada ${dataHora(o.dataEntrada)}${o.dataSaida ? ` · saída ${dataHora(o.dataSaida)}` : ''}</span></div></div>
          <div className="fgrid">
            ${CAMPOS_EQ.map((f) => html`<${Campo} key=${f.name} f=${f} valor=${v[f.name]} onChange=${set} />`)}
            ${CAMPOS_TEC.map((f) => html`<${Campo} key=${f.name} f=${f} valor=${v[f.name]} onChange=${set} />`)}
          </div>
          <div className="mt"><${ItemEditor} itens=${itens} setItens=${setItens} servicos=${false} rotulo="Peças utilizadas" bloqueado=${entregue} /></div>
          <div className="totais mt">
            <div><span className="muted">Peças</span><b>${brl(t.subtotal)}</b></div>
            <div><span className="muted">Mão de obra</span><b>${brl(v.maoDeObra)}</b></div>
            <div className="big"><span>Total</span><span>${brl(total)}</span></div>
            <div><span className="muted">Lucro estimado</span><span className="pos">${brl(total - t.custo)}</span></div>
          </div>
        </div>
        <div>
          <${Card} icon="refresh" titulo="Andamento">
            ${entregue ? html`<p className="muted">OS finalizada e entregue.</p>` : html`
              <div className="field mb"><label>Novo status</label>
                <select value=${novoStatus} onChange=${(e) => setNovoStatus(e.target.value)}>${Object.entries(STATUS_OS).map(([k, [l]]) => html`<option key=${k} value=${k}>${l}</option>`)}</select></div>
              <div className="field mb"><label>Observação</label><input value=${obs} onInput=${(e) => setObs(e.target.value)} placeholder="Opcional" /></div>
              <button className="btn btn-p" style=${{ width: '100%' }} disabled=${novoStatus === o.status} onClick=${mudarStatus}>Atualizar status</button>`}
          <//>
          <${Card} icon="clock" titulo="Histórico do reparo">
            <ul className="timeline">${o.historico.map((h) => html`<li key=${h.id}><b>${STATUS_OS[h.status][0]}</b><span className="sub">${dataHora(h.data)}${h.usuario ? ` · ${h.usuario}` : ''}</span>${h.observacao && html`<div>${h.observacao}</div>`}</li>`)}</ul>
          <//>
        </div>
      </div>
    <//>`;
}

export default function Ordens({ params }) {
  const [filtro, setFiltro] = useState('ABERTAS');
  const [q, setQ] = useState('');
  const [lista, carregando, recarregar] = useApi(`/ordens?status=${filtro}&q=${encodeURIComponent(q)}`);
  const [todas, , recTodas] = useApi('/ordens');
  const [nova, setNova] = useState(!!params.novo);
  const [aberta, setAberta] = useState(params.abrir || null);
  const cont = (s) => (todas || []).filter((o) => o.status === s).length;
  const atualizar = () => { recarregar(); recTodas(); };
  return html`
    <${PageHead} titulo="Assistência técnica" texto="Ordens de serviço, diagnóstico, peças e garantia.">
      <button className="btn btn-p" onClick=${() => setNova(true)}><${Icon} id="plus" />Nova OS</button>
    <//>
    <div className="mb"><${Tabs} valor=${filtro} onChange=${setFiltro} opcoes=${[
      ['ABERTAS', 'Em aberto', (todas || []).filter((o) => !['CONCLUIDO', 'ENTREGUE'].includes(o.status)).length],
      ...Object.entries(STATUS_OS).map(([k, [l]]) => [k, l, cont(k)]), ['', 'Todas', todas?.length]]} /></div>
    <${Card} icon="tool" titulo="Ordens de serviço" pad=${false} extra=${html`<${Busca} valor=${q} onChange=${setQ} placeholder="Nº, cliente, equipamento, defeito" />`}>
      <${Tabela} carregando=${carregando} linhas=${lista} onLinha=${(o) => setAberta(o.id)} vazio="Nenhuma ordem encontrada." colunas=${[
        { label: 'OS', render: (o) => html`<span className="id">#${o.id}</span>` },
        { label: 'Cliente', render: (o) => html`<div className="who"><${Avatar} nome=${o.cliente.nome} /><div><b>${o.cliente.nome}</b><span className="sub">${o.cliente.telefone}</span></div></div>` },
        { label: 'Equipamento', render: (o) => html`${[o.equipamento, o.marca, o.modelo].filter(Boolean).join(' ')}<span className="sub">${o.defeito}</span>` },
        { label: 'Entrada', render: (o) => data(o.dataEntrada) },
        { label: 'Status', render: (o) => html`<${StatusOS} s=${o.status} />` },
        { label: 'Valor', className: 'num money', render: (o) => brl(o.valor) }]}
        acoes=${(o) => html`<${BtnIcon} icon="eye" title="Abrir" onClick=${() => setAberta(o.id)} />`} />
    <//>
    ${nova && html`<${NovaOS} clienteInicial=${params.clienteId} onClose=${() => setNova(false)} onCriada=${(os) => { setNova(false); atualizar(); setAberta(os.id); }} />`}
    ${aberta && html`<${DetalheOS} id=${aberta} onClose=${() => setAberta(null)} onMudou=${atualizar} />`}`;
}
