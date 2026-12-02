import { html, useApi, Loading, PageHead, Stat, Card, Barras, HBar, Icon, brl, sessao } from '../core.js';
import { STATUS_OS } from './os.js';

const TONS = { estoque: ['box', 'warn'], garantia: ['shield', 'violet'], os: ['tool', 'primary'], financeiro: ['wallet', 'danger'], usuario: ['user', 'primary'] };

export default function Dashboard({ ir }) {
  const [d, carregando] = useApi('/dashboard');
  if (!d) return carregando ? html`<${Loading} />` : null;
  const maxStatus = Math.max(1, ...Object.values(d.porStatus));
  return html`
    <${PageHead} titulo=${`Olá, ${sessao.usuario.nome.split(' ')[0]}`} texto="Visão geral da loja hoje.">
      <button className="btn btn-o" onClick=${() => ir('os', { novo: true })}><${Icon} id="tool" />Nova OS</button>
      <button className="btn btn-p" onClick=${() => ir('vendas', { novo: true })}><${Icon} id="cart" />Nova venda</button>
    <//>
    <div className="stats">
      <${Stat} icon="users" valor=${d.clientes} label="Clientes cadastrados" onClick=${() => ir('clientes')} />
      <${Stat} icon="tool" tone="warn" valor=${d.emManutencao} label="Equipamentos em manutenção" onClick=${() => ir('os')} />
      <${Stat} icon="file" tone="violet" valor=${d.orcPendentes} label="Orçamentos pendentes" onClick=${() => ir('orcamentos')} />
      <${Stat} icon="cart" tone="primary" valor=${d.vendasMes} label=${`Vendas no mês · ${brl(d.vendasMesTotal)}`} onClick=${() => ir('vendas')} />
      <${Stat} icon="cash" tone="ok" valor=${brl(d.faturamentoMes)} label="Faturamento do mês" />
      <${Stat} icon="check" tone="ok" valor=${d.concluidasMes} label="Serviços concluídos no mês" />
    </div>
    <div className="cols">
      <${Card} icon="chart" titulo="Movimentação dos últimos 6 meses">
        <${Barras} rotulos=${d.meses.map((m) => m.rotulo)} series=${[
          { nome: 'Vendas', cor: '#4c7dff', valores: d.meses.map((m) => m.vendas) },
          { nome: 'Serviços', cor: '#10b981', valores: d.meses.map((m) => m.servicos) },
          { nome: 'Despesas', cor: '#f87171', valores: d.meses.map((m) => m.despesas) },
        ]} />
      <//>
      <${Card} icon="tool" titulo="Ordens por status">
        ${Object.entries(STATUS_OS).map(([k, [l, , cor]]) => html`<${HBar} key=${k} label=${l} valor=${d.porStatus[k] || 0} max=${maxStatus} cor=${cor} />`)}
      <//>
    </div>
    <${Card} icon="bell" titulo=${`Alertas e notificações (${d.alertas.length})`} pad=${false}>
      <div className="alerts">
        ${d.alertas.length ? d.alertas.map((a, i) => html`
          <div key=${i} className="alert" onClick=${() => ir(a.link)}>
            <div className=${'ic tone-' + TONS[a.tipo][1]}><${Icon} id=${TONS[a.tipo][0]} /></div><div>${a.texto}</div>
          </div>`) : html`<div className="empty"><${Icon} id="check" /><div>Tudo em dia. Nenhum alerta no momento.</div></div>`}
      </div>
    <//>`;
}
