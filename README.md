# TechOS — Sistema de Gestão para Informática

**Autores:** Cauê Souza de Lima e _[nome da dupla]_  
**Disciplina:** Laboratório de Programação — Ciência da Computação, UNIFACVEST  
**Turma:** 0104MA  
**Professor:** Willen Leolatto Carneiro

Sistema web para lojas de informática e assistência técnica: ordens de serviço, clientes, estoque, vendas, orçamentos, financeiro, garantias, relatórios, ferramentas técnicas e montagem de PCs.

## Novidades da versão 2.1
- **Etiqueta da OS** para colar no equipamento.
- **Fotos do equipamento** dentro da OS (abre a câmera no celular).
- **Busca de cliente por CPF** e cadastro rápido na nova OS.
- `rodar.bat` abre o Docker sozinho.

Veja todas as mudanças em **[CHANGELOG.md](CHANGELOG.md)** (notas de atualização) e o uso da IA em **[docs/registro-ia](docs/registro-ia/)**.

## Módulos
| Módulo | O que faz |
|---|---|
| Dashboard | Clientes, equipamentos em manutenção, orçamentos pendentes, vendas e faturamento do mês, serviços concluídos, gráfico de 6 meses e alertas |
| Clientes | Cadastro completo (CPF/CNPJ, WhatsApp, endereço), equipamentos do cliente, histórico de OS, compras e garantias |
| Assistência técnica | OS com marca/modelo/série, defeito, diagnóstico, peças (baixa no estoque), mão de obra, 6 status com histórico, OS e comprovante de retirada em PDF, garantia automática, aviso por WhatsApp, **etiqueta para o equipamento, fotos do aparelho e busca do cliente por CPF** |
| Estoque | Produtos por categoria, custo, preço, lucro e margem, estoque mínimo com alerta, entradas/saídas, histórico e fornecedores |
| Orçamentos e vendas | Vários produtos e serviços, desconto em % ou R$, margem, PDF, WhatsApp, conversão em venda, recibo |
| Financeiro (admin) | Contas a pagar e receber, baixa, fluxo de caixa, lucro bruto e líquido, despesas fixas e variáveis |
| Garantias | Geradas na entrega da OS e na venda; alerta de vencimento em 30 dias |
| Relatórios | Vendas, serviços, estoque e financeiro, exportação para Excel (CSV) e PDF (impressão) |
| Ferramentas técnicas | Fonte, consumo de energia, armazenamento, conversor de unidades, porcentagem/margem, preço de venda, hardware, IP/subnet, binário/hexa e 4 checklists |
| Montagem de PC | Configurações com verificação de compatibilidade, preço, margem, comparação e geração de orçamento |
| Administração | Login, níveis Administrador/Funcionário, registro de atividades, backup e restauração |

Visual com menu lateral, modo claro/escuro e layout responsivo.

## Stack
- Node.js 22–24 + Express + nodemon
- PostgreSQL 16 via Docker Compose
- Prisma ORM (migrações versionadas em `prisma/migrations`)
- Frontend React 18 + htm (sem build), servido pelo Express
- Autenticação própria: senha com `scrypt` e token assinado com HMAC-SHA256 (sem dependências extras)

## Pré-requisitos
| Programa | Versão | Para quê |
|---|---|---|
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | atual | Roda o banco PostgreSQL 16 (obrigatório) |
| [Node.js](https://nodejs.org) | 22 a 24 (LTS) | Roda o servidor e instala as dependências |
| Git | qualquer | Baixar o repositório (opcional: também dá para baixar o ZIP) |

> **Não é preciso instalar o PostgreSQL nem criar arquivo do Docker.** O banco já está configurado no arquivo [`docker-compose.yml`](docker-compose.yml), na raiz do projeto. O comando `docker compose up -d` baixa a imagem `postgres:16` e cria o banco sozinho, com os dados guardados no volume `pgdata`.

## Como rodar
1. Baixe o projeto e entre na pasta:
   ```bash
   git clone https://github.com/CaueLima001/os-informatica.git
   cd os-informatica
   ```
2. **Abra o Docker Desktop** e espere aparecer "Engine running".
3. Rode, nesta ordem:
   ```bash
   cp .env.example .env          # no Windows (cmd): copy .env.example .env
   docker compose up -d          # sobe o banco PostgreSQL no Docker
   npm install                   # instala as dependências
   npx prisma migrate deploy     # cria as tabelas no banco
   npm run dev                   # inicia o servidor
   ```
4. Abra **http://localhost:3000**.

**Atalho no Windows:** com o Docker Desktop aberto, dê dois cliques em `rodar.bat`. Ele faz os passos 3 e 4 sozinho.

### Problemas comuns
- **`docker: command not found` ou erro ao conectar:** o Docker Desktop não está instalado ou não está aberto.
- **Porta 5432 em uso:** já existe outro PostgreSQL rodando no computador. Pare o outro serviço ou mude a porta no `docker-compose.yml` e no `.env`.
- **Porta 3000 em uso:** feche outro servidor que esteja rodando ou mude `PORT` no `.env`.

## Acesso (professor / avaliador)
1. Abra **http://localhost:3000**.
2. Entre com o usuário fornecido pela dupla, ou crie o seu em **Criar conta** (disponível quando `CADASTRO_ABERTO=sim` no `.env`).
3. Contas criadas pela tela já são **Administrador** e veem todos os módulos.

Por segurança, o **Criar conta** vem desligado: só o administrador cria acessos em *Usuários*.

Com o banco vazio (primeira execução), a tela inicial pede para criar o administrador.
Para que novas contas entrem como Funcionário (uso real na loja), coloque `CADASTRO_PAPEL=FUNCIONARIO` no `.env`.

## Roteiro sugerido para testar
1. **Estoque → Produtos:** cadastre um produto com estoque inicial.
2. **Clientes:** cadastre um cliente.
3. **Ordens de serviço → Nova OS:** abra a OS, adicione a peça, mude o status até *Entregue* e imprima o comprovante.
4. **Orçamentos:** crie com produto + serviço e desconto, depois **Gerar venda**.
5. Veja o resultado no **Dashboard**, **Financeiro**, **Garantias** e **Relatórios**.
6. **Ferramentas técnicas** e **Montagem de PC** funcionam sem cadastro prévio.

## Dependências externas
- **PDF:** gerado pela impressão do navegador (“Salvar como PDF”), sem biblioteca.
- **Excel:** exportação em CSV (abre direto no Excel).
- **WhatsApp:** abre o WhatsApp Web/app com a mensagem pronta (link `wa.me`), sem API paga.
- **Dados da empresa nos documentos:** configurados em *Backup e ajustes* (salvos no navegador).

## Estrutura
```
prisma/                 schema e migrações
src/server.js           app Express
src/lib/                autenticação, CRUD genérico, estoque e tratamento de erros
src/routes/             rotas por módulo
src/controllers/        regras de negócio
public/app.js           layout, login e navegação
public/js/core.js       componentes e utilitários reaproveitados
public/js/pages/        telas por módulo
docs/                   requisitos, arquitetura e prints do Kanban
```
