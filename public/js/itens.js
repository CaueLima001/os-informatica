// Editor de itens (peças, produtos e serviços) usado em OS, orçamentos e vendas
import { html, Icon, brl, pct, useApi } from './core.js';

export function calcTotais(itens, desconto = 0, tipo = 'VALOR') {
  const subtotal = itens.reduce((s, i) => s + (Number(i.precoUnit) || 0) * (parseInt(i.quantidade, 10) || 0), 0);
  const custo = itens.reduce((s, i) => s + (Number(i.custoUnit) || 0) * (parseInt(i.quantidade, 10) || 0), 0);
  const d = Number(desconto) || 0;
  const descontoValor = tipo === 'PERCENT' ? subtotal * Math.min(d, 100) / 100 : Math.min(d, subtotal);
  const total = subtotal - descontoValor;
  const lucro = total - custo;
  return { subtotal, custo, descontoValor, total, lucro, margem: total ? (lucro / total) * 100 : 0 };
}

export const novoItem = (tipo = 'PRODUTO') => ({ _k: Math.random(), tipo, produtoId: '', descricao: '', quantidade: 1, precoUnit: '', custoUnit: 0 });

export function useProdutos() {
  const [produtos] = useApi('/produtos?ativos=1');
  return produtos || [];
}

export function ItemEditor({ itens, setItens, servicos = true, rotulo = 'Itens', bloqueado }) {
  const produtos = useProdutos();
  const upd = (k, campo, valor) => setItens(itens.map((i) => {
    if (i._k !== k) return i;
    const n = { ...i, [campo]: valor };
    if (campo === 'produtoId') {
      const p = produtos.find((x) => String(x.id) === String(valor));
      if (p) Object.assign(n, { descricao: p.nome, precoUnit: Number(p.preco), custoUnit: Number(p.custo) });
    }
    return n;
  }));
  const add = (tipo) => setItens([...itens, novoItem(tipo)]);
  const rem = (k) => setItens(itens.filter((i) => i._k !== k));

  return html`
    <div>
      <div className="card-h" style=${{ padding: '0 0 10px', border: 0 }}>
        <h3 style=${{ margin: 0 }}>${rotulo}</h3>
        ${!bloqueado && html`<div className="tools">
          <button type="button" className="btn btn-o btn-sm" onClick=${() => add('PRODUTO')}><${Icon} id="box" />Produto / peça</button>
          ${servicos && html`<button type="button" className="btn btn-o btn-sm" onClick=${() => add('SERVICO')}><${Icon} id="tool" />Serviço</button>`}
        </div>`}
      </div>
      <div className="tbl-wrap" style=${{ border: '1px solid var(--line)', borderRadius: 12 }}>
        <table className="rtable">
          <thead><tr><th>Item</th><th style=${{ width: 90 }}>Qtd</th><th style=${{ width: 130 }}>Valor unit.</th><th className="num">Subtotal</th><th></th></tr></thead>
          <tbody>
            ${itens.length ? itens.map((i) => {
              const p = produtos.find((x) => String(x.id) === String(i.produtoId));
              return html`<tr key=${i._k || i.id}>
                <td data-label="Item">
                  ${i.tipo === 'PRODUTO' && html`<select disabled=${bloqueado} value=${i.produtoId || ''} onChange=${(e) => upd(i._k, 'produtoId', e.target.value)} style=${{ marginBottom: 6 }}>
                    <option value="">Item avulso (sem estoque)</option>
                    ${produtos.map((x) => html`<option key=${x.id} value=${x.id}>${x.nome} — ${brl(x.preco)} (${x.quantidade} em estoque)</option>`)}
                  </select>`}
                  <input disabled=${bloqueado} value=${i.descricao} placeholder=${i.tipo === 'SERVICO' ? 'Descrição do serviço' : 'Descrição'} onInput=${(e) => upd(i._k, 'descricao', e.target.value)} required />
                  ${p && Number(i.quantidade) > p.quantidade && html`<span className="hint neg">Estoque insuficiente (${p.quantidade})</span>`}
                </td>
                <td data-label="Qtd"><input disabled=${bloqueado} type="number" min="1" step="1" value=${i.quantidade} onInput=${(e) => upd(i._k, 'quantidade', e.target.value)} /></td>
                <td data-label="Valor unit."><input disabled=${bloqueado} type="number" min="0" step="0.01" value=${i.precoUnit} onInput=${(e) => upd(i._k, 'precoUnit', e.target.value)} required /></td>
                <td data-label="Subtotal" className="num money">${brl((Number(i.precoUnit) || 0) * (parseInt(i.quantidade, 10) || 0))}</td>
                <td data-label="">${!bloqueado && html`<button type="button" className="btn-icon del" onClick=${() => rem(i._k)}><${Icon} id="trash" /></button>`}</td>
              </tr>`;
            }) : html`<tr><td colSpan="5" className="empty">Nenhum item adicionado.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>`;
}

export const Totais = ({ t, mostrarLucro = true }) => html`
  <div className="totais mt">
    <div><span className="muted">Subtotal</span><b>${brl(t.subtotal)}</b></div>
    ${t.descontoValor > 0 && html`<div><span className="muted">Desconto</span><b className="neg">− ${brl(t.descontoValor)}</b></div>`}
    <div className="big"><span>Total</span><span>${brl(t.total)}</span></div>
    ${mostrarLucro && html`<div><span className="muted">Custo</span><span>${brl(t.custo)}</span></div>
    <div><span className="muted">Lucro / margem</span><span className=${t.lucro >= 0 ? 'pos' : 'neg'}>${brl(t.lucro)} · ${pct(t.margem)}</span></div>`}
  </div>`;

// Tabela HTML de itens para documentos impressos
export const itensHTML = (itens, esc) => `<table><tr><th>Descrição</th><th class="r">Qtd</th><th class="r">Unitário</th><th class="r">Subtotal</th></tr>${
  itens.map((i) => `<tr><td>${esc(i.descricao)}</td><td class="r">${i.quantidade}</td><td class="r">${brl(i.precoUnit)}</td><td class="r">${brl(Number(i.precoUnit) * i.quantidade)}</td></tr>`).join('')}</table>`;
