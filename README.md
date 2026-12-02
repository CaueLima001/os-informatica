# TechOS — Sistema de Gestão para Informática

**Autores:** Cauê Souza de Lima e _[nome da dupla]_  
**Disciplina:** Laboratório de Programação — Ciência da Computação, UNIFACVEST  
**Professor:** Willen Leolatto Carneiro

Sistema web para lojas de informática e assistência técnica: ordens de serviço, clientes, estoque, vendas, orçamentos, financeiro, garantias, relatórios, ferramentas técnicas e montagem de PCs.

## Módulos
| Módulo | O que faz |
|---|---|
| Dashboard | Clientes, equipamentos em manutenção, orçamentos pendentes, vendas e faturamento do mês, serviços concluídos, gráfico de 6 meses e alertas |
| Clientes | Cadastro completo (CPF/CNPJ, WhatsApp, endereço), equipamentos do cliente, histórico de OS, compras e garantias |
| Assistência técnica | OS com marca/modelo/série, defeito, diagnóstico, peças (baixa no estoque), mão de obra, 6 status com histórico, OS e comprovante de retirada em PDF, garantia automática, aviso por WhatsApp |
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

## Como rodar
```bash
cp .env.example .env
docker compose up -d
npm install
npx prisma migrate deploy
npm run dev
```
No Windows, basta abrir o Docker Desktop e dar dois cliques em `rodar.bat`: ele sobe o banco, instala as dependências, aplica as migrações e abre o navegador.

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
