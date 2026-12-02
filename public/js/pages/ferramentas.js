import { html, useState, useEffect, useMemo, PageHead, Card, Icon, Modal, brl, num, pct, prefs, imprimir, esc } from '../core.js';

const N = ({ label, v, set, step = 'any', suf, col = 3 }) => html`
  <div className=${'field c' + col}><label>${label}${suf ? ` (${suf})` : ''}</label><input type="number" step=${step} value=${v} onInput=${(e) => set(e.target.value)} /></div>`;
const S = ({ label, v, set, opcoes, col = 3 }) => html`
  <div className=${'field c' + col}><label>${label}</label><select value=${v} onChange=${(e) => set(e.target.value)}>${opcoes.map((o) => html`<option key=${o[0]} value=${o[0]}>${o[1]}</option>`)}</select></div>`;
const R = ({ itens }) => html`<div className="result"><div className="stats" style=${{ margin: 0 }}>${itens.map(([l, v, big]) => html`<div key=${l}><span className="hint">${l}</span><div className=${big ? 'big' : ''} style=${big ? null : { fontWeight: 600 }}>${v}</div></div>`)}</div></div>`;
const f = (v) => Number(v) || 0;

function Fonte() {
  const [cpu, setCpu] = useState(65), [gpu, setGpu] = useState(170), [ram, setRam] = useState(2), [ssd, setSsd] = useState(1), [hd, setHd] = useState(0), [fans, setFans] = useState(3), [oc, setOc] = useState('0');
  const base = f(cpu) + f(gpu) + f(ram) * 5 + f(ssd) * 6 + f(hd) * 9 + f(fans) * 3 + 55 + 15;
  const total = base * (1 + f(oc) / 100);
  const rec = Math.ceil((total * 1.3) / 50) * 50;
  const pad = [400, 450, 500, 550, 600, 650, 750, 850, 1000, 1200, 1600].find((w) => w >= rec) || rec;
  return html`<div className="fgrid">
    <${N} label="TDP do processador" suf="W" v=${cpu} set=${setCpu} /><${N} label="TDP / TGP da placa de vídeo" suf="W" v=${gpu} set=${setGpu} hint="0 se integrada" />
    <${N} label="Pentes de memória" v=${ram} set=${setRam} col=${2} /><${N} label="SSDs" v=${ssd} set=${setSsd} col=${2} /><${N} label="HDs" v=${hd} set=${setHd} col=${2} />
    <${N} label="Ventoinhas" v=${fans} set=${setFans} /><${S} label="Overclock" v=${oc} set=${setOc} opcoes=${[['0', 'Não'], ['15', 'Leve (+15%)'], ['30', 'Pesado (+30%)']]} />
  </div><${R} itens=${[['Consumo estimado em carga', `${num(total, 0)} W`], ['Fonte recomendada (30% de folga)', `${pad} W`, true], ['Certificação sugerida', total > 450 ? '80 Plus Bronze ou superior' : '80 Plus White ou superior']]} />
  <p className="hint mt">Inclui placa-mãe (~55 W) e USB/periféricos (~15 W). Prefira fontes de marcas reconhecidas com PFC ativo.</p>`;
}

function Energia() {
  const [w, setW] = useState(300), [h, setH] = useState(8), [d, setD] = useState(22), [t, setT] = useState(0.85);
  const kwh = (f(w) * f(h) * f(d)) / 1000;
  return html`<div className="fgrid">
    <${N} label="Potência média" suf="W" v=${w} set=${setW} /><${N} label="Horas de uso por dia" v=${h} set=${setH} />
    <${N} label="Dias de uso por mês" v=${d} set=${setD} /><${N} label="Tarifa" suf="R$/kWh" v=${t} set=${setT} />
  </div><${R} itens=${[['Consumo mensal', `${num(kwh, 1)} kWh`], ['Custo por mês', brl(kwh * f(t)), true], ['Custo por ano', brl(kwh * f(t) * 12)], ['Custo por hora', brl((f(w) / 1000) * f(t))]]} />`;
}

function Armazenamento() {
  const [cap, setCap] = useState(1), [un, setUn] = useState('TB');
  const bytes = f(cap) * (un === 'TB' ? 1e12 : 1e9);
  const gib = bytes / 2 ** 30;
  const real = gib >= 1024 ? `${num(gib / 1024, 2)} TB` : `${num(gib, 1)} GB`;
  const cabe = (mb) => num(Math.floor(bytes / (mb * 1e6)), 0);
  return html`<div className="fgrid"><${N} label="Capacidade anunciada" v=${cap} set=${setCap} /><${S} label="Unidade" v=${un} set=${setUn} opcoes=${[['GB', 'GB'], ['TB', 'TB']]} /></div>
  <${R} itens=${[['Capacidade exibida no Windows', real, true], ['Diferença', `${pct((1 - (gib >= 1024 ? gib / 1024 / (bytes / 1e12) : gib / (bytes / 1e9))) * 100)} menor`], ['Fotos (5 MB)', cabe(5)], ['Músicas MP3 (8 MB)', cabe(8)], ['Vídeo Full HD', `${num(bytes / 4.5e9, 0)} h`], ['Vídeo 4K', `${num(bytes / 20e9, 0)} h`]]} />
  <p className="hint mt">Fabricantes usam base 10 (1 GB = 1.000.000.000 bytes) e o Windows usa base 2 (1 GB = 1.073.741.824 bytes). A formatação ainda reserva alguns GB.</p>`;
}

const UNS = ['bit', 'B', 'KB', 'MB', 'GB', 'TB', 'PB'];
function Conversor() {
  const [v, setV] = useState(1), [de, setDe] = useState('GB'), [base, setBase] = useState('1024');
  const b = Number(base);
  const emBytes = (val, u) => (u === 'bit' ? val / 8 : val * b ** (UNS.indexOf(u) - 1));
  const bytes = emBytes(f(v), de);
  return html`<div className="fgrid"><${N} label="Valor" v=${v} set=${setV} col=${2} /><${S} label="Unidade" v=${de} set=${setDe} opcoes=${UNS.map((u) => [u, u])} col=${2} />
    <${S} label="Padrão" v=${base} set=${setBase} opcoes=${[['1024', 'Binário (1024) — Windows'], ['1000', 'Decimal (1000) — fabricantes']]} col=${2} /></div>
  <${R} itens=${UNS.map((u) => [u, num(u === 'bit' ? bytes * 8 : bytes / b ** (UNS.indexOf(u) - 1), 6)])} />`;
}

function Porcentagem() {
  const [a, setA] = useState(10), [b, setB] = useState(250), [c, setC] = useState(100), [d, setD] = useState(130), [custo, setCusto] = useState(80), [preco, setPreco] = useState(120);
  return html`
    <h3>Porcentagem</h3><div className="fgrid"><${N} label="Percentual" suf="%" v=${a} set=${setA} /><${N} label="de um valor" v=${b} set=${setB} /></div>
    <${R} itens=${[[`${a}% de ${b}`, num((f(a) * f(b)) / 100), true], [`${a} é quanto % de ${b}`, pct(f(b) ? (f(a) / f(b)) * 100 : 0)], [`${b} + ${a}%`, num(f(b) * (1 + f(a) / 100))], [`${b} − ${a}%`, num(f(b) * (1 - f(a) / 100))]]} />
    <h3 className="mt">Variação entre dois valores</h3><div className="fgrid"><${N} label="Valor inicial" v=${c} set=${setC} /><${N} label="Valor final" v=${d} set=${setD} /></div>
    <${R} itens=${[['Variação', pct(f(c) ? ((f(d) - f(c)) / f(c)) * 100 : 0), true], ['Diferença', num(f(d) - f(c))]]} />
    <h3 className="mt">Margem de lucro</h3><div className="fgrid"><${N} label="Custo" suf="R$" v=${custo} set=${setCusto} /><${N} label="Preço de venda" suf="R$" v=${preco} set=${setPreco} /></div>
    <${R} itens=${[['Lucro', brl(f(preco) - f(custo)), true], ['Margem (sobre a venda)', pct(f(preco) ? ((f(preco) - f(custo)) / f(preco)) * 100 : 0)], ['Markup (sobre o custo)', pct(f(custo) ? ((f(preco) - f(custo)) / f(custo)) * 100 : 0)]]} />`;
}

function PrecoVenda() {
  const [custo, setCusto] = useState(100), [frete, setFrete] = useState(0), [imp, setImp] = useState(6), [taxa, setTaxa] = useState(3.5), [margem, setMargem] = useState(25), [fixo, setFixo] = useState(5);
  const div = 1 - (f(imp) + f(taxa) + f(margem) + f(fixo)) / 100;
  const preco = div > 0 ? (f(custo) + f(frete)) / div : 0;
  return html`<div className="fgrid">
    <${N} label="Custo do produto" suf="R$" v=${custo} set=${setCusto} col=${2} /><${N} label="Frete / outros custos" suf="R$" v=${frete} set=${setFrete} col=${2} />
    <${N} label="Impostos" suf="%" v=${imp} set=${setImp} col=${2} /><${N} label="Taxa do cartão" suf="%" v=${taxa} set=${setTaxa} col=${2} />
    <${N} label="Despesas fixas (rateio)" suf="%" v=${fixo} set=${setFixo} col=${2} /><${N} label="Margem de lucro desejada" suf="%" v=${margem} set=${setMargem} col=${2} />
  </div>${div <= 0 ? html`<div className="result neg">A soma dos percentuais precisa ser menor que 100%.</div>` : html`<${R} itens=${[['Preço de venda sugerido', brl(preco), true], ['Lucro líquido por unidade', brl((preco * f(margem)) / 100)], ['Markup aplicado', `${num(preco / (f(custo) + f(frete) || 1), 2)}x`], ['Impostos + taxas', brl((preco * (f(imp) + f(taxa))) / 100)]]} />`}`;
}

function Hardware() {
  const info = useMemo(() => {
    let gpu = 'Indisponível';
    try { const gl = document.createElement('canvas').getContext('webgl'); const ext = gl.getExtension('WEBGL_debug_renderer_info'); gpu = gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER); } catch {}
    return [['Núcleos lógicos (threads)', navigator.hardwareConcurrency || '—'], ['Memória (aprox.)', navigator.deviceMemory ? `${navigator.deviceMemory} GB ou mais` : '—'], ['Sistema / plataforma', navigator.userAgentData?.platform || navigator.platform], ['Placa de vídeo (WebGL)', gpu], ['Resolução da tela', `${screen.width} × ${screen.height} (${devicePixelRatio}x)`], ['Idioma', navigator.language], ['Conexão', navigator.connection?.effectiveType?.toUpperCase() || '—']];
  }, []);
  const T = ({ t, cab, linhas }) => html`<h3 className="mt">${t}</h3><div className="tbl-wrap"><table><thead><tr>${cab.map((c) => html`<th key=${c}>${c}</th>`)}</tr></thead><tbody>${linhas.map((l, i) => html`<tr key=${i}>${l.map((c, j) => html`<td key=${j}>${c}</td>`)}</tr>`)}</tbody></table></div>`;
  return html`
    <h3>Este computador</h3><div className="kv mb">${info.map(([k, v]) => html`<dt key=${k + 'k'}>${k}</dt><dd key=${k}>${v}</dd>`)}</div>
    <p className="hint">O navegador só expõe parte das informações. Para detalhes completos use CPU-Z, HWiNFO ou o comando <code>msinfo32</code>.</p>
    <${T} t="Sockets e memória" cab=${['Socket', 'Processadores', 'Memória']} linhas=${[['AM4', 'Ryzen 1000 a 5000', 'DDR4'], ['AM5', 'Ryzen 7000 / 8000 / 9000', 'DDR5'], ['LGA1200', 'Intel 10ª e 11ª geração', 'DDR4'], ['LGA1700', 'Intel 12ª, 13ª e 14ª geração', 'DDR4 ou DDR5 (depende da placa)'], ['LGA1851', 'Intel Core Ultra 200S', 'DDR5']]} />
    <${T} t="Velocidade de interfaces" cab=${['Interface', 'Velocidade máxima']} linhas=${[['SATA III', '~550 MB/s'], ['NVMe PCIe 3.0 x4', '~3.500 MB/s'], ['NVMe PCIe 4.0 x4', '~7.000 MB/s'], ['NVMe PCIe 5.0 x4', '~14.000 MB/s'], ['USB 2.0', '480 Mb/s'], ['USB 3.2 Gen 1 (5 Gb)', '5 Gb/s'], ['USB 3.2 Gen 2 (10 Gb)', '10 Gb/s'], ['USB4 / Thunderbolt 4', '40 Gb/s'], ['Wi-Fi 5 / 6 / 7', 'até 3,5 / 9,6 / 46 Gb/s']]} />`;
}

function IP() {
  const [ip, setIp] = useState('192.168.1.10'), [cidr, setCidr] = useState(24);
  const r = useMemo(() => {
    const p = ip.trim().split('.').map(Number);
    const c = parseInt(cidr, 10);
    if (p.length !== 4 || p.some((x) => !(x >= 0 && x <= 255) || !Number.isInteger(x)) || !(c >= 0 && c <= 32)) return null;
    const n = ((p[0] << 24) >>> 0) + (p[1] << 16) + (p[2] << 8) + p[3];
    const mask = c === 0 ? 0 : (0xffffffff << (32 - c)) >>> 0;
    const rede = (n & mask) >>> 0, bc = (rede | (~mask >>> 0)) >>> 0;
    const s = (x) => [24, 16, 8, 0].map((k) => (x >>> k) & 255).join('.');
    const hosts = c >= 31 ? (c === 31 ? 2 : 1) : 2 ** (32 - c) - 2;
    const cls = p[0] < 128 ? 'A' : p[0] < 192 ? 'B' : p[0] < 224 ? 'C' : p[0] < 240 ? 'D (multicast)' : 'E';
    const priv = p[0] === 10 || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) || (p[0] === 192 && p[1] === 168);
    return [['Endereço de rede', `${s(rede)}/${c}`, true], ['Máscara', s(mask)], ['Wildcard', s(~mask >>> 0)], ['Broadcast', s(bc)], ['Primeiro host', c >= 31 ? s(rede) : s(rede + 1)], ['Último host', c >= 31 ? s(bc) : s(bc - 1)], ['Hosts utilizáveis', num(hosts, 0)], ['Classe / tipo', `${cls} · ${priv ? 'privado' : 'público'}`]];
  }, [ip, cidr]);
  return html`<div className="fgrid"><div className="field c3"><label>Endereço IP</label><input value=${ip} onInput=${(e) => setIp(e.target.value)} /></div>
    <${S} label="Prefixo / máscara" v=${cidr} set=${setCidr} opcoes=${Array.from({ length: 33 }, (_, i) => [32 - i, `/${32 - i}`])} /></div>
    ${r ? html`<${R} itens=${r} />` : html`<div className="result neg">IP ou prefixo inválido.</div>`}`;
}

function Binario() {
  const [v, setV] = useState('255'), [base, setBase] = useState('10');
  const n = parseInt(v.trim(), Number(base));
  const ok = v.trim() !== '' && !isNaN(n) && n.toString(Number(base)) === v.trim().toLowerCase().replace(/^0+(?=.)/, '');
  return html`<div className="fgrid"><div className="field c3"><label>Número</label><input value=${v} onInput=${(e) => setV(e.target.value)} /></div>
    <${S} label="Base de entrada" v=${base} set=${setBase} opcoes=${[['2', 'Binário (2)'], ['8', 'Octal (8)'], ['10', 'Decimal (10)'], ['16', 'Hexadecimal (16)']]} /></div>
    ${ok ? html`<${R} itens=${[['Decimal', n.toString(10), true], ['Binário', n.toString(2).replace(/\B(?=(\d{4})+(?!\d))/g, ' ')], ['Octal', n.toString(8)], ['Hexadecimal', n.toString(16).toUpperCase()], ['Bits necessários', n.toString(2).length]]} />` : html`<div className="result neg">Número inválido para a base escolhida.</div>`}`;
}

export const CHECKLISTS = {
  diagnostico: ['Ouvir o relato do cliente e anotar o defeito', 'Inspeção visual (danos, oxidação, capacitores estufados)', 'Verificar fonte / carregador e tensões', 'Testar com o mínimo de componentes (POST)', 'Testar memória RAM (MemTest86)', 'Verificar saúde do disco (SMART / CrystalDiskInfo)', 'Verificar temperaturas de CPU e GPU sob carga', 'Testar vídeo, áudio, rede, USB e teclado', 'Verificar drivers e logs de erro do sistema', 'Procurar malware', 'Registrar diagnóstico e orçamento na OS'],
  preventiva: ['Backup dos dados do cliente', 'Limpeza interna com ar comprimido / pincel antiestático', 'Limpeza de ventoinhas e dissipadores', 'Troca da pasta térmica da CPU (e GPU se necessário)', 'Verificar e organizar cabos', 'Atualizar BIOS (se recomendado)', 'Atualizar sistema operacional e drivers', 'Limpeza de arquivos temporários e inicialização', 'Verificar antivírus', 'Teste de estresse e temperaturas finais', 'Limpeza externa (gabinete, tela, teclado)'],
  formatacao: ['Confirmar backup completo com o cliente', 'Anotar licenças e programas necessários', 'Baixar drivers da placa-mãe / notebook', 'Criar pendrive de instalação (Media Creation Tool)', 'Configurar BIOS (UEFI, Secure Boot, ordem de boot)', 'Excluir partições e instalar o Windows', 'Ativar o Windows', 'Instalar drivers (chipset, vídeo, rede, áudio)', 'Rodar Windows Update completo', 'Instalar programas (navegador, Office, PDF, antivírus)', 'Restaurar os dados do cliente', 'Criar ponto de restauração e testar tudo'],
  montagem: ['Conferir compatibilidade das peças', 'Instalar processador na placa-mãe', 'Instalar cooler com pasta térmica', 'Instalar memórias nos slots corretos (dual channel)', 'Instalar SSD M.2', 'Instalar espaçadores e placa-mãe no gabinete', 'Instalar fonte e passar os cabos', 'Conectar 24 pinos, EPS da CPU e painel frontal', 'Instalar placa de vídeo e cabos PCIe', 'Organizar cabos e ventoinhas (fluxo de ar)', 'Primeiro boot, entrar na BIOS e ativar XMP/EXPO', 'Instalar sistema e fazer teste de estresse'],
};
const NOMES_CHECK = { diagnostico: 'Diagnóstico de computadores', preventiva: 'Manutenção preventiva', formatacao: 'Formatação e instalação do Windows', montagem: 'Montagem de PC' };

function Checklist({ id }) {
  const chave = 'techos_check_' + id;
  const [feito, setFeito] = useState(() => JSON.parse(prefs.get(chave) || '[]'));
  useEffect(() => prefs.set(chave, JSON.stringify(feito)), [feito]);
  const itens = CHECKLISTS[id];
  const tog = (i) => setFeito(feito.includes(i) ? feito.filter((x) => x !== i) : [...feito, i]);
  return html`
    <div className="tools"><b>${feito.length} de ${itens.length} concluídos</b><span className="right"></span>
      <button className="btn btn-o btn-sm" onClick=${() => setFeito([])}>Limpar</button>
      <button className="btn btn-o btn-sm" onClick=${() => imprimir(NOMES_CHECK[id], `<p>Técnico: ____________________  Cliente / OS: ____________________</p><table>${itens.map((t) => `<tr><td style="width:30px">☐</td><td>${esc(t)}</td></tr>`).join('')}</table>`)}><${Icon} id="print" />Imprimir</button></div>
    <div className="progress"><div style=${{ width: `${(feito.length / itens.length) * 100}%` }}></div></div>
    <div className="checklist">${itens.map((t, i) => html`<label key=${i} className=${feito.includes(i) ? 'done' : ''}><input type="checkbox" checked=${feito.includes(i)} onChange=${() => tog(i)} /><span>${t}</span></label>`)}</div>`;
}

const FERRAMENTAS = [
  ['fonte', 'Calculadora de fonte', 'Potência ideal da fonte do PC', 'zap', 'warn', Fonte],
  ['energia', 'Consumo de energia', 'Custo mensal de um equipamento', 'zap', 'ok', Energia],
  ['armazenamento', 'Calculadora de armazenamento', 'Capacidade real e o que cabe', 'hdd', 'primary', Armazenamento],
  ['conversor', 'Conversor de unidades', 'bit, B, KB, MB, GB, TB, PB', 'swap', 'violet', Conversor],
  ['porcentagem', 'Porcentagem e margem', 'Percentuais, variação e margem', 'percent', 'ok', Porcentagem],
  ['preco', 'Preço de venda', 'Preço com impostos, taxas e margem', 'tag', 'primary', PrecoVenda],
  ['hardware', 'Informações de hardware', 'Dados deste PC e tabelas de referência', 'cpu', 'gray', Hardware],
  ['ip', 'Calculadora IP / subnet', 'Rede, broadcast, hosts e máscara', 'net', 'violet', IP],
  ['binario', 'Binário, decimal e hexa', 'Conversão entre bases numéricas', 'bin', 'warn', Binario],
  ...Object.entries(NOMES_CHECK).map(([k, l]) => [k, `Checklist: ${l}`, 'Passo a passo com progresso salvo', 'list', 'ok', () => html`<${Checklist} id=${k} />`]),
];

export default function Ferramentas() {
  const [aberta, setAberta] = useState(null);
  const t = FERRAMENTAS.find((x) => x[0] === aberta);
  return html`
    <${PageHead} titulo="Ferramentas técnicas" texto="Calculadoras, conversores e checklists para o dia a dia da bancada." />
    <div className="tool-grid">${FERRAMENTAS.map(([k, l, d, ic, tone]) => html`<button key=${k} className="tool" onClick=${() => setAberta(k)}>
      <div className=${'ic tone-' + tone}><${Icon} id=${ic} /></div><b>${l}</b><span>${d}</span></button>`)}</div>
    ${t && html`<${Modal} titulo=${t[1]} tamanho="md" onClose=${() => setAberta(null)}><${t[5]} /><//>`}`;
}
