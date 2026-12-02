// Movimentação de estoque dentro de uma transação (usada por OS, vendas e ajustes manuais)
const { HttpError } = require('./http');

async function movimentar(tx, produtoId, tipo, quantidade, motivo, usuario) {
  const qtd = parseInt(quantidade, 10);
  if (!qtd || qtd <= 0) throw new HttpError(400, 'Quantidade inválida');
  const p = await tx.produto.findUnique({ where: { id: Number(produtoId) } });
  if (!p) throw new HttpError(400, 'Produto não encontrado');
  if (tipo === 'SAIDA' && p.quantidade < qtd) throw new HttpError(400, `Estoque insuficiente de "${p.nome}" (disponível: ${p.quantidade})`);
  await tx.produto.update({ where: { id: p.id }, data: { quantidade: { [tipo === 'SAIDA' ? 'decrement' : 'increment']: qtd } } });
  await tx.movimentacaoEstoque.create({ data: { produtoId: p.id, tipo, quantidade: qtd, motivo, usuario } });
  return p;
}

// Normaliza itens de OS/orçamento/venda, buscando custo dos produtos. baixar=true dá saída no estoque.
async function prepararItens(tx, itens = [], { baixar, motivo, usuario } = {}) {
  const out = [];
  for (const it of itens) {
    const quantidade = parseInt(it.quantidade, 10) || 1;
    const item = {
      produtoId: it.produtoId ? Number(it.produtoId) : null,
      tipo: it.tipo === 'SERVICO' ? 'SERVICO' : 'PRODUTO',
      descricao: String(it.descricao || '').trim(),
      quantidade,
      precoUnit: Number(it.precoUnit) || 0,
      custoUnit: Number(it.custoUnit) || 0,
    };
    if (item.produtoId) {
      const p = baixar
        ? await movimentar(tx, item.produtoId, 'SAIDA', quantidade, motivo, usuario)
        : await tx.produto.findUnique({ where: { id: item.produtoId } });
      if (!p) throw new HttpError(400, 'Produto não encontrado');
      item.custoUnit = Number(p.custo);
      if (!item.descricao) item.descricao = p.nome;
    }
    if (!item.descricao) throw new HttpError(400, 'Item sem descrição');
    out.push(item);
  }
  return out;
}

// Devolve ao estoque os itens com produto (estorno)
async function estornar(tx, itens, motivo, usuario) {
  for (const it of itens) if (it.produtoId) await movimentar(tx, it.produtoId, 'ENTRADA', it.quantidade, motivo, usuario);
}

const somaItens = (itens) => itens.reduce((s, i) => s + Number(i.precoUnit) * i.quantidade, 0);
const custoItens = (itens) => itens.reduce((s, i) => s + Number(i.custoUnit) * i.quantidade, 0);

function aplicarDesconto(subtotal, desconto, tipo) {
  const d = Number(desconto) || 0;
  const valor = tipo === 'PERCENT' ? subtotal * Math.min(d, 100) / 100 : Math.min(d, subtotal);
  return Math.round(valor * 100) / 100;
}

const addDias = (data, dias) => new Date(new Date(data).getTime() + dias * 86400000);
const addMeses = (data, meses) => { const d = new Date(data); d.setMonth(d.getMonth() + meses); return d; };

module.exports = { movimentar, prepararItens, estornar, somaItens, custoItens, aplicarDesconto, addDias, addMeses };
