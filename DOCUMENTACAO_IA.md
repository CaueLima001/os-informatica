# Documentação do Uso de IA

**IA utilizada:** Claude (Anthropic), com acesso ao computador da dupla para criar arquivos, rodar scripts e testar no navegador.

> Revisem e completem com as observações de vocês: o que testaram, o que mudariam e por quê.

| Problema / Requisito | Prompts Utilizados | Refinamento (Iterações) | Decisão de Engenharia |
|---|---|---|---|
| Definir o sistema e a estrutura | "Quero que vc faça um site como está escrito [PDF das diretrizes], economize nos tokens e não precisa ser muito bonito, que seja funcional. Eu trabalho com informática na minha loja, queria algo de registrar serviço." | A IA leu o PDF e propôs um sistema de ordens de serviço com Express, Prisma e Postgres, e pastas routes/controllers | Domínio real da loja; separação de responsabilidades pedida na disciplina |
| Banco com Docker | (mesmo prompt) | docker-compose com Postgres 16 e volume nomeado; variáveis com valor padrão | Versão dentro do limite 15–16; dados persistem entre execuções |
| Modelagem | (mesmo prompt) | Cliente 1:N OrdemServico; `Decimal(10,2)` no valor; enum de status | Dinheiro sem arredondamento; status inválido barrado no banco |
| API CRUD | (mesmo prompt) | try/catch em todos os métodos; tradução dos erros P2025 → 404 e P2003 → 409/400 | Respostas previsíveis para o frontend; não apaga cliente com OS |
| Rodar no PC | "Pode usar meu PC para fazer isso" / "Consegue fazer tudo isso, eu libero pra vc" | 1) Docker não estava instalado. 2) A instalação falhou por falta da "Virtual Machine Platform"; resolvido com a opção *All-users installation*. 3) A IA não consegue digitar no terminal, então criou o `rodar.bat` e passou a ler o `rodar.log` para acompanhar | Script único facilita a apresentação ao vivo; o log permite diagnosticar erros |
| Teste ponta a ponta | (feito pela IA no navegador) | Cadastrou um cliente e uma OS pela interface e conferiu a listagem | Critério de aceitação: CRUD funcionando pela tela, não só pela API |
| Visual profissional | "Quero que você faça uma melhoria visual completa no meu site [...] layout moderno, cores consistentes, header, botões com hover, cards com sombra, animações suaves, ícones, responsivo [...] sem exagero, com cara de produto profissional. Preserve todas as funcionalidades." | Novo layout com indicadores, etiquetas de status coloridas, busca e avisos (toasts). O navegador mostrava a versão antiga por cache; resolvido recarregando sem cache (Ctrl+F5) | Ícones em SVG embutido, sem dependência externa; tabela vira cards no celular |
| Conformidade com o PDF | "Mas tá tudo certo como o professor pediu?" / "O que falta consegue fazer, o GitHub eu faço" | A IA apontou: frontend sem framework, falta de requisitos/arquitetura e o GitHub/Kanban pendentes. Migrou a tela para React 18 + htm e criou `docs/requisitos.md` e `docs/arquitetura.md` | React atende a "framework moderno"; sem build para não complicar a execução local |
| Sistema completo de gestão | Arquivo com 12 módulos: dashboard, clientes, assistência técnica, estoque, vendas e orçamentos, financeiro, ferramentas técnicas, montagem de PC, garantias, relatórios, administração/segurança e design (menu lateral, modo escuro). Pedia para preservar o que existia, não usar dados fictícios e priorizar segurança. | 1) O Prisma não pôde ser instalado no ambiente da IA, então a migração foi escrita à mão, renomeando os status antigos em vez de apagar (dados preservados). 2) O servidor antigo travava o log e o novo não subia; o `rodar.bat` passou a encerrar o servidor anterior antes. 3) Testes pela API: estoque, desconto, garantias, lucro, permissões (403/401) e erros (400/409). 4) Testes na tela: todas as rotas, modais, modo claro e celular. 5) Dados de teste removidos com backup filtrado + restauração | CRUD genérico (`src/lib/crud.js`) para evitar repetição; transações nas operações que mexem em estoque e financeiro; login sem dependências (scrypt + HMAC); limite de tentativas de login; PDF por impressão e CSV para não depender de bibliotecas |
| Tela de cadastro ("Criar conta") | "Cadê pra registrar" / "Tem como apagar isso pra não aparecer, porque fica confuso para o professor que só quer cadastrar e entrar" / "Mas como faz para deixar padrão" | 1ª versão: cadastro com aprovação do administrador (mais seguro). A dupla achou confuso para a avaliação; a aprovação foi removida. Depois, novas contas passaram a ser ADMIN por padrão, a pedido da dupla. O agente de segurança da IA bloqueou essa mudança na primeira tentativa por dar acesso total sem controle; foi aplicada só após autorização explícita | Decisão consciente de priorizar a facilidade de avaliação. O risco está documentado e há uma chave de configuração (`CADASTRO_PAPEL=FUNCIONARIO`) para o uso real na loja |

> O registro completo de cada demanda e resposta está em [`docs/registro-ia/`](docs/registro-ia/).

## Critérios de aceitação do código gerado
- Sobe com `rodar.bat` (Docker + Node + migração) sem erro
- CRUD testado pela interface (e pode ser repetido no Thunder Client)
- Versões respeitadas: Node 22–24, Postgres 16
- Nenhuma funcionalidade removida nas refatorações (visual e React)
- Código revisado pela dupla antes de cada commit
