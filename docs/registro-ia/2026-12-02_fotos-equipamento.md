# Fotos do equipamento na OS

- **Data:** 2026-12-02
- **Quem fez a demanda:** Cauê Souza de Lima
- **Tipo:** nova funcionalidade
- **Commit relacionado:** feat: adiciona fotos do equipamento na OS

## Demanda (texto enviado à IA)
> Nova versão do projeto: a dupla escolheu implementar "Foto do equipamento — anexar fotos na OS (estado em que o aparelho chegou)".

## Resposta da IA
- **Banco:** nova tabela `FotoOS` (migração `20261202120000_fotos_os`), ligada à OS com exclusão em cascata.
- **API:** `GET/POST /api/ordens/:id/fotos` e `DELETE /api/ordens/:id/fotos/:fid`, com validação do formato (JPEG/PNG/WebP), limite de tamanho e no máximo 12 fotos por OS.
- **Tela:** card "Fotos do equipamento" no detalhe da OS, com miniaturas, foto ampliada, download e exclusão. No celular, o botão abre a câmera.
- **Backup:** a tabela entrou no backup e na restauração.

## Ajustes e iterações
Para não pesar o banco, a foto é reduzida no navegador (lado maior de 1280 px, JPEG 78%) antes de enviar. A foto fica no banco, e não numa pasta do servidor, para ir junto no backup e funcionar também se o sistema for para a nuvem.

## Decisão da dupla
Aceito. Protege a loja: comprova riscos ou defeitos que o aparelho já tinha ao chegar.
