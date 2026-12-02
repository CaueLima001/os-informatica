# Busca do cliente por CPF na nova OS

- **Data:** 2026-12-02
- **Quem fez a demanda:** Cauê Souza de Lima
- **Tipo:** nova funcionalidade
- **Commit relacionado:** feat: busca cliente por CPF e cadastro rapido na nova OS

## Demanda (texto enviado à IA)
> Nova versão do projeto: a dupla escolheu implementar "Busca por CPF na OS — achar ou cadastrar o cliente pelo CPF direto na tela de nova OS".

## Resposta da IA
Na janela "Abrir ordem de serviço" foi adicionado o campo **Buscar cliente**, que filtra por CPF/CNPJ, telefone/WhatsApp ou nome. A comparação usa só os números, então "123.456.789-00" e "12345678900" encontram o mesmo cliente. Quando sobra um único resultado, ele já fica selecionado. O botão **Novo cliente** abre o cadastro sem sair da OS, já preenchido com o CPF ou o nome digitado, e seleciona o cliente criado.

## Ajustes e iterações
O formulário de cliente foi reaproveitado (`CAMPOS_CLIENTE` de `clientes.js`) para não duplicar código. Um resumo do cliente selecionado (telefone, CPF e número de OS anteriores) aparece antes de abrir a OS.

## Decisão da dupla
Aceito. No balcão, o cliente costuma informar o CPF, e antes era preciso procurar o nome numa lista longa ou sair da tela para cadastrar.
