# Etiqueta da OS para colar no equipamento

- **Data:** 2026-12-02
- **Quem fez a demanda:** Cauê Souza de Lima
- **Tipo:** nova funcionalidade
- **Commit relacionado:** feat: adiciona impressao de etiqueta da OS

## Demanda (texto enviado à IA)
> Nova versão do projeto: entre as melhorias levantadas no brainstorming da conversa, a dupla escolheu implementar "Etiqueta da OS — imprimir etiqueta com nº da OS, cliente e defeito para colar no equipamento".

## Resposta da IA
Criou a função `etiqueta(o)` em `public/js/pages/os.js`, que abre uma página no tamanho 100 x 50 mm (`@page`) com o número da OS em destaque, cliente, telefone, equipamento, número de série, defeito, data de entrada e nome da loja. Adicionou o botão "Etiqueta" no detalhe da OS e um ícone na lista de ordens.

## Ajustes e iterações
Escapamento de HTML (`esc`) em todos os dados do cliente para evitar quebra da página ou injeção de código. Linha tracejada só na tela, para recorte em impressora comum.

## Decisão da dupla
Aceito. Resolve um problema real da loja: identificar o aparelho na bancada sem confundir com o de outro cliente.
