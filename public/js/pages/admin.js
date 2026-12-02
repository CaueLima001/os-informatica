import { html, useState, useRef, useApi, api, PageHead, Card, Tabela, FormModal, Badge, Icon, BtnIcon, Avatar, salvar, excluir, toast, dataHora, sessao, prefs, EMPRESA, Campo, useForm } from '../core.js';

export function Usuarios() {
  const [lista, carregando, recarregar] = useApi('/usuarios');
  const [form, setForm] = useState(null);
  const campos = (novo) => [
    { name: 'nome', label: 'Nome', required: true, col: 3 }, { name: 'email', label: 'E-mail (login)', type: 'email', required: true, col: 3 },
    { name: 'senha', label: novo ? 'Senha' : 'Nova senha', type: 'password', required: novo, col: 3, hint: novo ? 'Mínimo 6 caracteres' : 'Deixe em branco para manter' },
    { name: 'papel', label: 'Nível de acesso', type: 'select', semVazio: true, options: [['FUNCIONARIO', 'Funcionário'], ['ADMIN', 'Administrador']], col: 3 },
    ...(novo ? [] : [{ name: 'ativo', label: 'Usuário ativo', type: 'checkbox', col: 6 }]),
  ];
  return html`
    <${PageHead} titulo="Usuários e acesso" texto="Administradores acessam tudo. Funcionários não veem financeiro, usuários, atividades e backup.">
      <button className="btn btn-p" onClick=${() => setForm({ papel: 'FUNCIONARIO' })}><${Icon} id="plus" />Novo usuário</button>
    <//>
    <${Card} icon="lock" titulo="Usuários" pad=${false}>
      <${Tabela} carregando=${carregando} linhas=${lista} onLinha=${(u) => setForm(u)} colunas=${[
        { label: 'Usuário', render: (u) => html`<div className="who"><${Avatar} nome=${u.nome} /><div><b>${u.nome}${u.id === sessao.usuario.id ? ' (você)' : ''}</b><span className="sub">${u.email}</span></div></div>` },
        { label: 'Acesso', render: (u) => html`<${Badge} tone=${u.papel === 'ADMIN' ? 'violet' : 'primary'}>${u.papel === 'ADMIN' ? 'Administrador' : 'Funcionário'}<//>` },
        { label: 'Situação', render: (u) => html`<${Badge} tone=${u.ativo ? 'ok' : 'gray'}>${u.ativo ? 'Ativo' : 'Inativo'}<//>` },
        { label: 'Desde', render: (u) => dataHora(u.criadoEm) }]}
        acoes=${(u) => html`${!u.ativo && html`<button className="btn btn-ok btn-sm" onClick=${async () => { await salvar('/usuarios', u.id, { ativo: true }); toast(`${u.nome} ativado`); recarregar(); }}>Ativar</button>`}
          <${BtnIcon} icon="edit" title="Editar" onClick=${() => setForm(u)} />
          ${u.id !== sessao.usuario.id && html`<${BtnIcon} del icon="trash" title="Excluir" onClick=${async () => (await excluir(`/usuarios/${u.id}`, `Excluir ${u.nome}?`)) && recarregar()} />`}`} />
    <//>
    ${form && html`<${FormModal} titulo=${form.id ? 'Editar usuário' : 'Novo usuário'} campos=${campos(!form.id)} inicial=${{ ...form, senha: '' }} onClose=${() => setForm(null)}
      onSalvar=${async (v) => { await salvar('/usuarios', form.id, v); toast('Usuário salvo'); recarregar(); }} />`}`;
}

export function Atividades() {
  const [lista, carregando] = useApi('/admin/logs?limite=500');
  return html`
    <${PageHead} titulo="Registro de atividades" texto="Quem fez o quê no sistema (últimos 500 registros)." />
    <${Card} icon="activity" titulo="Atividades" pad=${false}>
      <${Tabela} carregando=${carregando} linhas=${lista} colunas=${[
        { label: 'Data', render: (l) => dataHora(l.data) }, { label: 'Usuário', render: (l) => l.usuario || '—' },
        { label: 'Ação', render: (l) => html`<b>${l.acao}</b>` }, { label: 'Detalhe', render: (l) => l.detalhe || '—' }]} />
    <//>`;
}

export function Backup() {
  const arq = useRef();
  const [v, set] = useForm(EMPRESA());
  const baixar = async () => {
    const dados = await api('/admin/backup');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(dados)], { type: 'application/json' }));
    a.download = `techos-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    toast('Backup gerado');
  };
  const restaurar = async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (!confirm(`Restaurar o backup "${f.name}"? TODOS os dados atuais serão substituídos pelos do arquivo.`)) return;
    try {
      await api('/admin/restaurar', { method: 'POST', body: JSON.parse(await f.text()) });
      alert('Backup restaurado. Entre novamente.');
      sessao.sair();
    } catch (err) { if (err instanceof SyntaxError) toast('Arquivo inválido', 'err'); }
  };
  return html`
    <${PageHead} titulo="Backup e configurações" texto="Proteja os dados da loja e personalize os documentos impressos." />
    <div className="cols-2">
      <${Card} icon="down" titulo="Fazer backup">
        <p className="muted mb">Baixa um arquivo com todos os dados do sistema (clientes, OS, estoque, vendas, financeiro, usuários). Guarde em um pendrive ou na nuvem.</p>
        <button className="btn btn-p" onClick=${baixar}><${Icon} id="down" />Baixar backup agora</button>
      <//>
      <${Card} icon="up" titulo="Restaurar backup">
        <p className="muted mb">Substitui todos os dados atuais pelos do arquivo escolhido. Use com cuidado.</p>
        <input ref=${arq} type="file" accept=".json,application/json" style=${{ display: 'none' }} onChange=${restaurar} />
        <button className="btn btn-d" onClick=${() => arq.current.click()}><${Icon} id="up" />Escolher arquivo de backup</button>
      <//>
    </div>
    <${Card} icon="file" titulo="Dados da empresa nos documentos (OS, orçamento, recibo)">
      <div className="fgrid">
        <${Campo} f=${{ name: 'nome', label: 'Nome da empresa', col: 3 }} valor=${v.nome} onChange=${set} />
        <${Campo} f=${{ name: 'doc', label: 'CNPJ', col: 3 }} valor=${v.doc} onChange=${set} />
        <${Campo} f=${{ name: 'tel', label: 'Telefone / WhatsApp', col: 2 }} valor=${v.tel} onChange=${set} />
        <${Campo} f=${{ name: 'end', label: 'Endereço', col: 4 }} valor=${v.end} onChange=${set} />
      </div>
      <button className="btn btn-p mt" onClick=${() => { prefs.set('techos_empresa', JSON.stringify(v)); toast('Dados salvos neste computador'); }}><${Icon} id="ok" />Salvar</button>
    <//>`;
}
