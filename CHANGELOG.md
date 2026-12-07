# Notas de atualização — TechOS

Histórico das versões do sistema: o que foi adicionado, melhorado e corrigido em cada uma.
O detalhe de cada mudança está nos [commits](https://github.com/CaueLima001/os-informatica/commits/main) e no [registro de uso da IA](docs/registro-ia/).

---

## Versão 2.1 — Evolução do projeto (dezembro de 2026)
Nova fase da disciplina: análise do projeto e escolha, pela dupla, de melhorias para a assistência técnica.

### Adicionado
- **Etiqueta da OS:** impressão de etiqueta 10 × 5 cm com número da OS, cliente, telefone, equipamento, nº de série e defeito, para colar no aparelho na bancada.
- **Fotos do equipamento:** até 12 fotos por OS para registrar como o aparelho chegou (riscos, tela, lacres). No celular, abre a câmera. Fotos ampliáveis, com download e exclusão, incluídas no backup.
- **Busca de cliente por CPF na nova OS:** busca por CPF/CNPJ, telefone ou nome (com ou sem pontuação). Com um único resultado, o cliente já fica selecionado. Botão "Novo cliente" cadastra sem sair da OS.
- **Registro de interações com a IA** (`docs/registro-ia/`): cada demanda, resposta e decisão da dupla, com modelo para os próximos registros.

### Melhorado
- `rodar.bat` agora **abre o Docker Desktop sozinho** se estiver fechado e espera ele ficar pronto.
- README com **pré-requisitos**, explicação do Docker (`docker-compose.yml`), passo a passo comentado e problemas comuns.

### Banco de dados
- Nova tabela `FotoOS` (migração `20261202120000_fotos_os`), aplicada automaticamente pelo `rodar.bat` / `npx prisma migrate deploy`.

---

## Versão 2.0 — Sistema completo de gestão (novembro de 2026)
O TechOS deixou de ser só um registro de OS e virou um sistema de gestão da loja.

### Adicionado
- **Login e níveis de acesso:** Administrador e Funcionário. Senhas com `scrypt`, sessão assinada (HMAC-SHA256) e bloqueio após 5 tentativas erradas.
- **Dashboard:** clientes, equipamentos em manutenção, orçamentos pendentes, vendas e faturamento do mês, gráfico de 6 meses e alertas.
- **Clientes completos:** CPF/CNPJ, WhatsApp, endereço, equipamentos do cliente e histórico de OS, compras e garantias.
- **Assistência técnica:** 6 status com histórico, diagnóstico, peças com baixa no estoque, mão de obra, OS e comprovante de retirada em PDF, garantia automática na entrega e aviso por WhatsApp.
- **Estoque:** produtos, categorias, custo, preço, lucro e margem, estoque mínimo com alerta, entradas e saídas com histórico, fornecedores.
- **Orçamentos e vendas:** vários produtos e serviços, desconto em % ou R$, PDF, WhatsApp, conversão de orçamento em venda e recibo.
- **Vendas parceladas:** 1 a 12 parcelas com vencimento mensal. Cada parcela vira conta a receber, com "Marcar pago" e aviso de atraso.
- **Financeiro:** contas a pagar e receber, fluxo de caixa, lucro bruto e líquido, despesas fixas e variáveis.
- **Garantias, relatórios** (vendas, serviços, estoque e financeiro, com exportação para Excel/CSV e PDF), **13 ferramentas técnicas** e **montagem de PC** com verificação de compatibilidade.
- **Administração:** usuários, registro de atividades, backup e restauração.
- Menu lateral, **modo claro e escuro** e layout para celular.

### Melhorado
- Quantidade em estoque editável também na edição do produto (gera ajuste no histórico).
- `rodar.bat` encerra o servidor anterior antes de iniciar e gera `prisma generate` após instalar.

### Corrigido
- Navegador mostrando versão antiga após atualização (`Cache-Control: no-cache`).
- Erro "porta 3000 em uso" quando o servidor antigo continuava aberto.
- OS já entregue permitia alterar peças (agora fica bloqueada).
- Link direto para abrir um orçamento não funcionava.

### Segurança
- "Criar conta" na tela de login **desligado por padrão** (`CADASTRO_ABERTO=nao` no `.env`): só o administrador cria acessos.

---

## Versão 1.0 — Primeira versão (novembro de 2026)
- Cadastro de clientes e ordens de serviço com status (Aberta, Em andamento, Concluída, Entregue).
- API REST com Express + Prisma, PostgreSQL 16 no Docker Compose.
- Visual profissional e responsivo; frontend migrado para React 18.
- Documentação: README, requisitos, arquitetura e uso da IA.
