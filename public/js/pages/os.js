import { html, useState, useEffect, useApi, api, PageHead, Card, Tabela, Busca, Tabs, Modal, FormModal, Campo, useForm, Badge, Icon, Loading, Avatar, BtnIcon, salvar, excluir, toast, brl, data, dataHora, esc, imprimir, whatsapp, EMPRESA } from '../core.js';
import { ItemEditor, calcTotais, Totais, itensHTML } from '../itens.js';
import { CAMPOS_CLIENTE } from './clientes.js';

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

const soDigitos = (t) => String(t || '').replace(/\D/g, '');

function NovaOS({ onClose, onCriada, clienteInicial }) {
  const [clientes, , recClientes] = useApi('/clientes');
  const [v, set, setV] = useForm({ clienteId: clienteInicial || '', garantiaDias: 90, maoDeObra: '' });
  const [busca, setBusca] = useState('');
  const [novoCli, setNovoCli] = useState(null);
  // Busca por CPF/CNPJ, telefone/WhatsApp (só números) ou nome
  const q = busca.trim().toLowerCase();
  const qd = soDigitos(busca);
  const achados = !q ? clientes || [] : (clientes || []).filter((c) =>
    (qd.length >= 3 && [c.cpfCnpj, c.telefone, c.whatsapp].some((x) => soDigitos(x).includes(qd))) || c.nome.toLowerCase().includes(q));
  useEffect(() => { if (q && achados.length === 1 && String(v.clienteId) !== String(achados[0].id)) set('clienteId', String(achados[0].id)); }, [busca, clientes]);
  const ehDoc = qd.length === 11 || qd.length === 14;
  const selecionado = (clientes || []).find((c) => String(c.id) === String(v.clienteId));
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
          <div className="field c3"><label>Buscar cliente</label>
            <div className="search"><${Icon} id="search" /><input value=${busca} onInput=${(e) => setBusca(e.target.value)} placeholder="CPF/CNPJ, telefone ou nome" autoFocus /></div>
            ${q && html`<span className=${'hint' + (achados.length ? '' : ' neg')}>${achados.length ? `${achados.length} encontrado(s)` : 'Nenhum cliente encontrado'}</span>`}
          </div>
          <div className="field c3" style=${{ alignSelf: 'end' }}>
            <button type="button" className="btn btn-o" style=${{ width: '100%' }} onClick=${() => setNovoCli(ehDoc ? { cpfCnpj: busca.trim() } : /^\D+$/.test(busca.trim()) && q ? { nome: busca.trim() } : {})}><${Icon} id="plus" />Novo cliente</button>
          </div>
          <${Campo} f=${{ name: 'clienteId', label: 'Cliente', type: 'select', required: true, col: 3, options: achados.map((c) => [c.id, `${c.nome} · ${c.cpfCnpj || c.telefone}`]) }} valor=${v.clienteId} onChange=${set} />
          <${Campo} f=${{ name: 'equipamentoId', label: 'Equipamento cadastrado', type: 'select', col: 3, vazio: equips?.length ? 'Selecionar (opcional)' : 'Nenhum cadastrado', options: (equips || []).map((e) => [e.id, [e.tipo, e.marca, e.modelo].filter(Boolean).join(' ')]) }} valor=${v.equipamentoId} onChange=${(k, val) => usarEquip(val)} />
          ${CAMPOS_EQ.map((f) => html`<${Campo} key=${f.name} f=${f} valor=${v[f.name]} onChange=${set} />`)}
          <${Campo} f=${{ name: 'maoDeObra', label: 'Mão de obra prevista (R$)', type: 'number', min: 0, col: 3 }} valor=${v.maoDeObra} onChange=${set} />
          <${Campo} f=${{ name: 'garantiaDias', label: 'Garantia do serviço (dias)', type: 'number', step: 1, min: 0, col: 3 }} valor=${v.garantiaDias} onChange=${set} />
        </div>
        ${selecionado && html`<div className="result" style=${{ marginTop: 14 }}><b>${selecionado.nome}</b> · ${selecionado.telefone}${selecionado.cpfCnpj ? ` · ${selecionado.cpfCnpj}` : ''}${selecionado._count ? ` · ${selecionado._count.ordens} OS anterior(es)` : ''}</div>`}
        <div className="modal-f" style=${{ margin: '20px -20px -20px' }}>
          <button type="button" className="btn btn-o" onClick=${onClose}>Cancelar</button>
          <button className="btn btn-p" disabled=${enviando}><${Icon} id="ok" />Abrir OS</button>
        </div>
      </form>
      ${novoCli && html`<${FormModal} titulo="Novo cliente" campos=${CAMPOS_CLIENTE} inicial=${novoCli} onClose=${() => setNovoCli(null)}
        onSalvar=${async (dados) => { const c = await api('/clientes', { method: 'POST', body: dados }); toast('Cliente cadastrado'); await recClientes(); setBusca(''); set('clienteId', String(c.id)); }} />`}
    <//>`;
}

// Etiqueta 100 x 50 mm para colar no equipamento (impressora térmica ou papel comum)
export function etiqueta(o) {
  const w = open('', '_blank');
  if (!w) return toast('Permita pop-ups para imprimir', 'err');
  const equip = [o.equipamento, o.marca, o.modelo].filter(Boolean).join(' ');
  w.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Etiqueta OS #${o.id}</title><style>
    @page{size:100mm 50mm;margin:0}*{box-sizing:border-box}
    body{margin:0;font-family:Arial,Helvetica,sans-serif;color:#000}
    .et{width:100mm;height:50mm;padding:3mm 4mm;display:flex;flex-direction:column;gap:1mm;overflow:hidden;border:1px dashed #999}
    .top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1.5px solid #000;padding-bottom:1mm}
    .os{font-size:22pt;font-weight:800;line-height:1}.loja{font-size:7pt;text-align:right;max-width:45mm}
    .l{font-size:9pt;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.l b{font-size:7pt;text-transform:uppercase;color:#333;margin-right:1mm}
    .def{font-size:8pt;line-height:1.2;max-height:10mm;overflow:hidden}
    @media print{.et{border:0}.dica{display:none}}
    .dica{font:12px Arial;color:#555;margin:6px}
  </style></head><body>
  <div class="et">
    <div class="top"><div class="os">OS #${o.id}</div><div class="loja">${esc(EMPRESA().nome)}<br>${data(o.dataEntrada)}</div></div>
    <div class="l"><b>Cliente</b>${esc(o.cliente.nome)}</div>
    <div class="l"><b>Tel.</b>${esc(o.cliente.whatsapp || o.cliente.telefone)}</div>
    <div class="l"><b>Equip.</b>${esc(equip)}${o.numeroSerie ? ` · S/N ${esc(o.numeroSerie)}` : ''}</div>
    <div class="def"><b style="font-size:7pt">DEFEITO:</b> ${esc(o.defeito)}</div>
  </div>
  <p class="dica">Tamanho 100 x 50 mm. Em impressora comum, recorte na linha tracejada.</p>
  <script>onload=()=>print()<\/script></body></html>`);
  w.document.close();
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

// Reduz a foto no navegador (lado maior 1280 px, JPEG) antes de enviar
function reduzirFoto(arquivo, max = 1280) {
  return new Promise((ok, erro) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      ok(c.toDataURL('image/jpeg', 0.78));
    };
    img.onerror = () => erro(new Error('Arquivo não é uma imagem válida'));
    img.src = URL.createObjectURL(arquivo);
  });
}

function FotosOS({ id }) {
  const [fotos, carregando, recarregar] = useApi(`/ordens/${id}/fotos`);
  const [enviando, setEnviando] = useState(false);
  const [ampliada, setAmpliada] = useState(null);
  const enviar = async (e) => {
    const arquivos = [...e.target.files];
    e.target.value = '';
    if (!arquivos.length) return;
    setEnviando(true);
    try {
      for (const a of arquivos) await api(`/ordens/${id}/fotos`, { method: 'POST', body: { dados: await reduzirFoto(a), legenda: a.name } });
      toast(arquivos.length > 1 ? `${arquivos.length} fotos adicionadas` : 'Foto adicionada');
    } catch (err) { if (err.message === 'Arquivo não é uma imagem válida') toast(err.message, 'err'); } finally { setEnviando(false); recarregar(); }
  };
  const remover = async (f) => { if (await excluir(`/ordens/${id}/fotos/${f.id}`, 'Excluir esta foto?')) { setAmpliada(null); recarregar(); } };
  return html`
    <${Card} icon="eye" titulo=${`Fotos do equipamento${fotos?.length ? ` (${fotos.length})` : ''}`} extra=${html`
      <label className="btn btn-o btn-sm" style=${{ cursor: 'pointer' }}><${Icon} id="plus" />${enviando ? 'Enviando...' : 'Adicionar'}
        <input type="file" accept="image/*" capture="environment" multiple style=${{ display: 'none' }} disabled=${enviando} onChange=${enviar} /></label>`}>
      ${carregando && !fotos ? html`<${Loading} />` : !fotos?.length ? html`<p className="muted">Registre como o aparelho chegou (riscos, tela, lacres). No celular, abre a câmera.</p>` : html`
        <div style=${{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(84px,1fr))', gap: 8 }}>
          ${fotos.map((f) => html`<img key=${f.id} src=${f.dados} alt=${f.legenda || 'Foto'} title=${dataHora(f.criadoEm)} onClick=${() => setAmpliada(f)}
            style=${{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 10, cursor: 'zoom-in', border: '1px solid var(--line)' }} />`)}
        </div>`}
      ${ampliada && html`<${Modal} titulo=${`Foto · ${dataHora(ampliada.criadoEm)}`} tamanho="lg" onClose=${() => setAmpliada(null)} rodape=${html`
        <button className="btn btn-d" onClick=${() => remover(ampliada)}><${Icon} id="trash" />Excluir foto</button>
        <a className="btn btn-o" href=${ampliada.dados} download=${`OS-${id}-foto-${ampliada.id}.jpg`}><${Icon} id="down" />Baixar</a>`}>
        <img src=${ampliada.dados} alt="Foto ampliada" style=${{ width: '100%', borderRadius: 12 }} />
      <//>`}
    <//>`;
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
      <button className="btn btn-o" onClick=${() => etiqueta(o)}><${Icon} id="tag" />Etiqueta</button>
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
          <${FotosOS} id=${id} />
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
        acoes=${(o) => html`<${BtnIcon} icon="tag" title="Imprimir etiqueta" onClick=${() => etiqueta(o)} /><${BtnIcon} icon="eye" title="Abrir" onClick=${() => setAberta(o.id)} />`} />
    <//>
    ${nova && html`<${NovaOS} clienteInicial=${params.clienteId} onClose=${() => setNova(false)} onCriada=${(os) => { setNova(false); atualizar(); setAberta(os.id); }} />`}
    ${aberta && html`<${DetalheOS} id=${aberta} onClose=${() => setAberta(null)} onMudou=${atualizar} />`}`;
}
