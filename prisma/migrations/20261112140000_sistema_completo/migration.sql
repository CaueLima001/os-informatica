-- Status da OS: renomeia valores antigos (preserva dados) e adiciona novos
ALTER TYPE "Status" RENAME VALUE 'ABERTA' TO 'RECEBIDO';
ALTER TYPE "Status" RENAME VALUE 'EM_ANDAMENTO' TO 'EM_MANUTENCAO';
ALTER TYPE "Status" RENAME VALUE 'CONCLUIDA' TO 'CONCLUIDO';
ALTER TYPE "Status" ADD VALUE 'EM_DIAGNOSTICO' BEFORE 'EM_MANUTENCAO';
ALTER TYPE "Status" ADD VALUE 'AGUARDANDO_APROVACAO' BEFORE 'EM_MANUTENCAO';
ALTER TABLE "OrdemServico" ALTER COLUMN "status" SET DEFAULT 'RECEBIDO';

-- CreateEnum
CREATE TYPE "Papel" AS ENUM ('ADMIN', 'FUNCIONARIO');
CREATE TYPE "TipoMov" AS ENUM ('ENTRADA', 'SAIDA');
CREATE TYPE "StatusOrcamento" AS ENUM ('ABERTO', 'APROVADO', 'RECUSADO', 'CONVERTIDO');
CREATE TYPE "TipoLanc" AS ENUM ('RECEITA', 'DESPESA');

-- AlterTable
ALTER TABLE "Cliente" ADD COLUMN "cpfCnpj" TEXT,
ADD COLUMN "whatsapp" TEXT,
ADD COLUMN "endereco" TEXT,
ADD COLUMN "observacoes" TEXT;

ALTER TABLE "OrdemServico" ADD COLUMN "marca" TEXT,
ADD COLUMN "modelo" TEXT,
ADD COLUMN "numeroSerie" TEXT,
ADD COLUMN "acessorios" TEXT,
ADD COLUMN "diagnostico" TEXT,
ADD COLUMN "maoDeObra" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN "garantiaDias" INTEGER NOT NULL DEFAULT 90,
ADD COLUMN "equipamentoId" INTEGER;

-- OS antigas: o valor registrado passa a ser a mão de obra
UPDATE "OrdemServico" SET "maoDeObra" = "valor";

-- CreateTable
CREATE TABLE "Usuario" (
    "id" SERIAL NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senhaHash" TEXT NOT NULL,
    "papel" "Papel" NOT NULL DEFAULT 'FUNCIONARIO',
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Equipamento" (
    "id" SERIAL NOT NULL,
    "clienteId" INTEGER NOT NULL,
    "tipo" TEXT NOT NULL,
    "marca" TEXT,
    "modelo" TEXT,
    "numeroSerie" TEXT,
    "observacoes" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Equipamento_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ItemOS" (
    "id" SERIAL NOT NULL,
    "ordemId" INTEGER NOT NULL,
    "produtoId" INTEGER,
    "descricao" TEXT NOT NULL,
    "quantidade" INTEGER NOT NULL DEFAULT 1,
    "precoUnit" DECIMAL(10,2) NOT NULL,
    "custoUnit" DECIMAL(10,2) NOT NULL DEFAULT 0,
    CONSTRAINT "ItemOS_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "HistoricoOS" (
    "id" SERIAL NOT NULL,
    "ordemId" INTEGER NOT NULL,
    "status" "Status" NOT NULL,
    "observacao" TEXT,
    "usuario" TEXT,
    "data" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "HistoricoOS_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Fornecedor" (
    "id" SERIAL NOT NULL,
    "nome" TEXT NOT NULL,
    "cnpj" TEXT,
    "telefone" TEXT,
    "email" TEXT,
    "contato" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Fornecedor_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Produto" (
    "id" SERIAL NOT NULL,
    "nome" TEXT NOT NULL,
    "sku" TEXT,
    "categoria" TEXT NOT NULL,
    "marca" TEXT,
    "custo" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "preco" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "quantidade" INTEGER NOT NULL DEFAULT 0,
    "estoqueMinimo" INTEGER NOT NULL DEFAULT 0,
    "garantiaMeses" INTEGER NOT NULL DEFAULT 0,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "fornecedorId" INTEGER,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Produto_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MovimentacaoEstoque" (
    "id" SERIAL NOT NULL,
    "produtoId" INTEGER NOT NULL,
    "tipo" "TipoMov" NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "motivo" TEXT,
    "usuario" TEXT,
    "data" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MovimentacaoEstoque_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Orcamento" (
    "id" SERIAL NOT NULL,
    "clienteId" INTEGER,
    "clienteNome" TEXT,
    "status" "StatusOrcamento" NOT NULL DEFAULT 'ABERTO',
    "descontoTipo" TEXT NOT NULL DEFAULT 'VALOR',
    "desconto" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "validadeDias" INTEGER NOT NULL DEFAULT 7,
    "observacoes" TEXT,
    "vendaId" INTEGER,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Orcamento_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "OrcamentoItem" (
    "id" SERIAL NOT NULL,
    "orcamentoId" INTEGER NOT NULL,
    "produtoId" INTEGER,
    "tipo" TEXT NOT NULL DEFAULT 'PRODUTO',
    "descricao" TEXT NOT NULL,
    "quantidade" INTEGER NOT NULL DEFAULT 1,
    "precoUnit" DECIMAL(10,2) NOT NULL,
    "custoUnit" DECIMAL(10,2) NOT NULL DEFAULT 0,
    CONSTRAINT "OrcamentoItem_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Venda" (
    "id" SERIAL NOT NULL,
    "clienteId" INTEGER,
    "clienteNome" TEXT,
    "subtotal" DECIMAL(10,2) NOT NULL,
    "desconto" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "total" DECIMAL(10,2) NOT NULL,
    "custoTotal" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "formaPagamento" TEXT NOT NULL,
    "usuario" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Venda_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "VendaItem" (
    "id" SERIAL NOT NULL,
    "vendaId" INTEGER NOT NULL,
    "produtoId" INTEGER,
    "tipo" TEXT NOT NULL DEFAULT 'PRODUTO',
    "descricao" TEXT NOT NULL,
    "quantidade" INTEGER NOT NULL DEFAULT 1,
    "precoUnit" DECIMAL(10,2) NOT NULL,
    "custoUnit" DECIMAL(10,2) NOT NULL DEFAULT 0,
    CONSTRAINT "VendaItem_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Lancamento" (
    "id" SERIAL NOT NULL,
    "tipo" "TipoLanc" NOT NULL,
    "categoria" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "valor" DECIMAL(10,2) NOT NULL,
    "vencimento" TIMESTAMP(3) NOT NULL,
    "pago" BOOLEAN NOT NULL DEFAULT false,
    "dataPagamento" TIMESTAMP(3),
    "fixa" BOOLEAN NOT NULL DEFAULT false,
    "vendaId" INTEGER,
    "ordemId" INTEGER,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Lancamento_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Garantia" (
    "id" SERIAL NOT NULL,
    "clienteId" INTEGER,
    "tipo" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "inicio" TIMESTAMP(3) NOT NULL,
    "fim" TIMESTAMP(3) NOT NULL,
    "ordemId" INTEGER,
    "vendaId" INTEGER,
    "observacoes" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Garantia_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Montagem" (
    "id" SERIAL NOT NULL,
    "nome" TEXT NOT NULL,
    "clienteId" INTEGER,
    "componentes" JSONB NOT NULL,
    "margem" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "observacoes" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Montagem_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Log" (
    "id" SERIAL NOT NULL,
    "usuario" TEXT,
    "acao" TEXT NOT NULL,
    "detalhe" TEXT,
    "data" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");
CREATE UNIQUE INDEX "Produto_sku_key" ON "Produto"("sku");

-- AddForeignKey
ALTER TABLE "Equipamento" ADD CONSTRAINT "Equipamento_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OrdemServico" ADD CONSTRAINT "OrdemServico_equipamentoId_fkey" FOREIGN KEY ("equipamentoId") REFERENCES "Equipamento"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ItemOS" ADD CONSTRAINT "ItemOS_ordemId_fkey" FOREIGN KEY ("ordemId") REFERENCES "OrdemServico"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "HistoricoOS" ADD CONSTRAINT "HistoricoOS_ordemId_fkey" FOREIGN KEY ("ordemId") REFERENCES "OrdemServico"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Produto" ADD CONSTRAINT "Produto_fornecedorId_fkey" FOREIGN KEY ("fornecedorId") REFERENCES "Fornecedor"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MovimentacaoEstoque" ADD CONSTRAINT "MovimentacaoEstoque_produtoId_fkey" FOREIGN KEY ("produtoId") REFERENCES "Produto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Orcamento" ADD CONSTRAINT "Orcamento_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "OrcamentoItem" ADD CONSTRAINT "OrcamentoItem_orcamentoId_fkey" FOREIGN KEY ("orcamentoId") REFERENCES "Orcamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Venda" ADD CONSTRAINT "Venda_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "VendaItem" ADD CONSTRAINT "VendaItem_vendaId_fkey" FOREIGN KEY ("vendaId") REFERENCES "Venda"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Garantia" ADD CONSTRAINT "Garantia_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Montagem" ADD CONSTRAINT "Montagem_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE SET NULL ON UPDATE CASCADE;
