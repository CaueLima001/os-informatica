# Desenvolvimento inicial e versão 2 do TechOS

- **Período:** 12/11/2026 a 02/12/2026
- **Quem fez as demandas:** Cauê Souza de Lima
- **Ferramenta:** Claude (Anthropic), com acesso ao computador para criar arquivos, rodar scripts e testar no navegador

Cada item abaixo traz a **demanda** (texto enviado), a **resposta da IA** e a **decisão da dupla**.

---

## 1. Criação do projeto
**Demanda:** "Quero que você faça um site como está escrito [PDF das diretrizes], economize nos tokens e não precisa ser muito bonito, que seja funcional. Eu trabalho com informática na minha loja, queria algo que fosse de registrar serviço."

**Resposta:** A IA leu o PDF e propôs um sistema de ordens de serviço com Node.js + Express, PostgreSQL 16 no Docker, Prisma e frontend em HTML/JS. Criou as pastas `routes`/`controllers`, o `docker-compose.yml`, o `README.md` e o `DOCUMENTACAO_IA.md`.

**Decisão:** Aceito. O domínio (assistência técnica) foi escolhido por ser a realidade da loja do aluno.

## 2. Rodar no computador
**Demanda:** "Pode usar meu PC para fazer isso" / "Consegue fazer tudo isso, eu libero pra você."

**Resposta:** A IA salvou o projeto em Documentos, detectou que o Docker não estava instalado e passou o passo a passo. Na instalação deu erro de "Virtual Machine Platform"; a IA indicou a opção *All-users installation*. Como não consegue digitar no terminal, criou o `rodar.bat`, que grava o `rodar.log`, e acompanhou o andamento por esse log.

**Decisão:** Aceito. O script facilita a apresentação ao vivo.

## 3. Visual profissional
**Demanda:** "Quero que você faça uma melhoria visual completa no meu site [...] layout moderno, cores consistentes, header, botões com hover, cards com sombra, animações suaves, ícones, responsivo [...] sem exagero. Preserve todas as funcionalidades."

**Resposta:** Novo layout com indicadores no topo, status coloridos, busca, avisos (toasts) e tabela que vira cards no celular. Houve problema de cache (o navegador mostrava a versão antiga), resolvido com Ctrl+F5 e depois com `Cache-Control: no-cache` no servidor.

**Decisão:** Aceito após testar no computador e no celular.

## 4. Conformidade com o PDF
**Demanda:** "Mas tá tudo certo como o professor pediu?" / "O que falta consegue fazer, o GitHub eu faço."

**Resposta:** A IA comparou com as diretrizes e apontou: frontend sem framework, falta de requisitos/arquitetura, GitHub e Kanban pendentes. Migrou a tela para React 18 (com `htm`, sem build) e criou `docs/requisitos.md` e `docs/arquitetura.md`.

**Decisão:** Aceito. React atende ao "framework moderno" sem complicar a execução local.

## 5. Sistema completo de gestão (versão 2)
**Demanda:** Arquivo com 12 módulos: dashboard, clientes, assistência técnica, estoque, vendas e orçamentos, financeiro, ferramentas técnicas, montagem de PC, garantias, relatórios, administração/segurança e design (menu lateral, modo escuro). Pedia para preservar o que existia, não usar dados fictícios e priorizar segurança.

**Resposta:** A IA expandiu o banco (migração escrita à mão para não perder dados), criou login com níveis de acesso, CRUD genérico, transações para estoque/financeiro e as telas de todos os módulos. Testou pela API (estoque, desconto, garantias, lucro, permissões) e pela tela (todas as rotas, modo claro e celular), e depois apagou os dados de teste.

**Decisão:** Aceito. A dupla revisou as telas e pediu os ajustes dos itens seguintes.

## 6. Cadastro de usuários
**Demanda:** "Cadê pra registrar" / "Tem como apagar isso pra não aparecer, porque fica confuso pro professor que só quer cadastrar e entrar" / "Mas como faz para deixar padrão."

**Resposta:** 1ª versão: "Criar conta" com aprovação do administrador. A dupla achou confuso e a aprovação foi removida. Depois as contas novas passaram a ser administrador; o agente de segurança da IA bloqueou essa mudança na primeira tentativa e ela só foi aplicada com autorização explícita.

**Decisão:** Mais tarde ("isso todos podem acessar meu negócio?") a dupla decidiu **desligar o "Criar conta"** por padrão (`CADASTRO_ABERTO=nao` no `.env`). Só o administrador cria acessos.

## 7. Quantidade em estoque
**Demanda:** "Cadê tipo quantos de estoque, só está falando mínimo."

**Resposta:** O campo "Quantidade em estoque" passou a aparecer também na edição. Alterar o número gera um "Ajuste manual" no histórico de movimentações.

**Decisão:** Aceito.

## 8. Vendas parceladas
**Demanda:** "Tinha que ter a opção de vezes, porque ele fez [no boleto], daí eu ia colocar como pago cada mês para não me perder."

**Resposta:** Venda com 1 a 12 parcelas, 1º vencimento e opção "1ª parcela já paga". Cada parcela vira uma conta a receber; na venda há o botão "Marcar pago"; a lista mostra "1/3 pagas", "Quitado" ou parcelas atrasadas.

**Decisão:** Aceito.

## 9. Publicação no GitHub
**Demanda:** "Não estou conseguindo postar no GitHub por conta do arquivo muito grande, será que tem como separar?" / "Faça para mim."

**Resposta:** A causa era a pasta `node_modules` (335 MB). A IA gerou uma cópia limpa (400 KB), o script `atualizar-github.bat` (separa só os arquivos alterados) e, após a conexão do GitHub ao Claude, enviou o projeto em commits por etapa.

**Decisão:** Aceito. Daqui em diante, cada funcionalidade ou correção terá o seu próprio commit, feito pelos dois integrantes.
