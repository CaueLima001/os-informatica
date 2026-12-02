# Arquitetura — TechOS

```
Navegador (React)  ──fetch/JSON──▶  Express (Node 22–24)  ──Prisma──▶  PostgreSQL 16 (Docker)
   public/                              src/                               volume pgdata
```

## Camadas
| Camada | Pasta | Responsabilidade |
|---|---|---|
| Frontend | `public/` | Interface em React 18 (`app.js`) e estilos (`styles.css`) |
| Rotas | `src/routes/` | Mapeiam URL + método HTTP para o controller |
| Controllers | `src/controllers/` | Validam a entrada, aplicam as regras e chamam o Prisma |
| Acesso a dados | `src/prisma.js` + `prisma/schema.prisma` | Cliente Prisma único e modelos do banco |
| Infraestrutura | `docker-compose.yml` | PostgreSQL 16 com volume persistente |

## Modelo de dados
- **Cliente** (1) ──< (N) **OrdemServico**
- `OrdemServico.status`: enum `ABERTA | EM_ANDAMENTO | CONCLUIDA | ENTREGUE`
- `valor`: `Decimal(10,2)`, sem erro de arredondamento com dinheiro
- `onDelete: Restrict`: não deixa OS órfãs

## Endpoints
| Método | Rota | Retorno |
|---|---|---|
| GET | `/api/clientes` | 200 lista |
| POST | `/api/clientes` | 201 / 400 |
| GET/PUT/DELETE | `/api/clientes/:id` | 200 / 204 / 404 / 409 |
| GET | `/api/ordens?status=` | 200 lista com cliente |
| POST | `/api/ordens` | 201 / 400 |
| GET/PUT/DELETE | `/api/ordens/:id` | 200 / 204 / 400 / 404 |

## Decisões
- **React sem etapa de build:** React 18 (UMD) + `htm` no lugar de JSX, servidos do `node_modules` pelo próprio Express. É um framework moderno, mas sem Vite/Webpack, o que deixa a apresentação mais simples (um só servidor, uma porta).
- **Componentes:** `Header`, `Stats`, `Ordens`, `Clientes`, `Card`, `Field`, `Toasts`, reaproveitados nas duas telas.
- **Filtro por status no backend** (`?status=`) e busca por texto no frontend, que é instantânea.
- **Erros previsíveis:** os códigos do Prisma `P2025` e `P2003` viram 404, 409 e 400 com mensagem em português.
- **`rodar.bat`:** sobe o Docker, instala as dependências, migra o banco e inicia o servidor, gravando tudo em `rodar.log`.

## Versão 2 — sistema completo
- **Novos modelos:** Usuario, Equipamento, ItemOS, HistoricoOS, Fornecedor, Produto, MovimentacaoEstoque, Orcamento(+Item), Venda(+Item), Lancamento, Garantia, Montagem, Log.
- **Segurança:** todas as rotas `/api` exigem token, exceto login e primeiro acesso. As rotas de financeiro, usuários, logs e backup exigem ADMIN.
- **Integridade:** OS, vendas e conversão de orçamento rodam em transação. Estoque, receitas e garantias são gerados juntos ou nada é gravado.
- **Reaproveitamento:** `crud()` gera os controllers simples e `ItemEditor` é usado em OS, orçamentos e vendas.
