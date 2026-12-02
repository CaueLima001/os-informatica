# Requisitos — TechOS

## Problema
Uma loja de informática recebe equipamentos para conserto e controla tudo em papel. Isso dificulta saber o que está pendente, o que está pronto e quanto foi faturado.

## Escopo
Sistema web local para registrar clientes e ordens de serviço (OS) e acompanhar o andamento de cada conserto.

**Fora do escopo:** login de usuários, emissão de nota fiscal, controle de estoque de peças e acesso pela internet.

## Atores
- **Atendente/técnico da loja:** cadastra clientes, abre as OS e atualiza o status.

## Requisitos funcionais
| ID | Requisito |
|---|---|
| RF01 | Cadastrar cliente com nome e telefone (obrigatórios) e e-mail (opcional) |
| RF02 | Listar e excluir clientes |
| RF03 | Impedir a exclusão de cliente que possui OS |
| RF04 | Abrir OS vinculada a um cliente, com equipamento, defeito, serviço e valor |
| RF05 | Listar OS com cliente, valor, data de entrada e status |
| RF06 | Alterar o status da OS: Aberta → Em andamento → Concluída → Entregue |
| RF07 | Registrar a data de saída automaticamente quando a OS for entregue |
| RF08 | Filtrar OS por status e buscar por cliente ou equipamento |
| RF09 | Exibir indicadores: total, abertas, em andamento, prontas e valor faturado |
| RF10 | Excluir OS |

## Requisitos não funcionais
| ID | Requisito |
|---|---|
| RNF01 | Node.js 22–24 com Express; PostgreSQL 15–16 via Docker Compose |
| RNF02 | Persistência dos dados em volume Docker |
| RNF03 | API REST com códigos HTTP corretos (200, 201, 204, 400, 404, 409, 500) |
| RNF04 | Interface responsiva (computador e celular) |
| RNF05 | Dados exibidos com escape, sem risco de XSS |
| RNF06 | Rodar localmente com um único script (`rodar.bat`) |

## Critérios de aceitação
- Uma OS só é criada com cliente, equipamento e defeito preenchidos.
- Um status inválido é recusado pela API (400).
- Excluir um cliente com OS retorna 409 e a interface mostra o aviso.
- Ao marcar "Entregue", `dataSaida` é preenchida e o valor entra no faturado.
