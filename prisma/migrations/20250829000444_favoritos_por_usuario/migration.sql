/*
  Ajuste para permitir adicionar `usuario_id` NOT NULL em `produto_favoritos`
  e criar as tabelas de pedidos/itens normalmente.
*/

-- Drop FKs existentes que atrapalhem a alteração
ALTER TABLE `produto_favoritos` DROP FOREIGN KEY `produto_favoritos_id_produto_fkey`;

-- Limpamos os registros antigos (sem `usuario_id`)
DELETE FROM `produto_favoritos`;

-- Altera a tabela de favoritos
ALTER TABLE `produto_favoritos`
  ADD COLUMN `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  ADD COLUMN `usuario_id` VARCHAR(191) NOT NULL;

-- Tabelas de pedidos
CREATE TABLE `pedidos` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `usuario_id` VARCHAR(191) NOT NULL,
  `status` VARCHAR(191) NULL,
  `payment` INTEGER NULL,
  `merchantOrder` INTEGER NULL,
  `id_pagamento` VARCHAR(191) NULL,
  `numero` VARCHAR(191) NULL,
  `total` INTEGER NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  INDEX `pedidos_usuario_id_idx`(`usuario_id`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `pedido_items` (
  `id` INTEGER NOT NULL AUTO_INCREMENT,
  `pedido_id` INTEGER NOT NULL,
  `produto_id` INTEGER NOT NULL,
  `quantidade` INTEGER NOT NULL DEFAULT 1,
  `valor_unit` INTEGER NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  INDEX `pedido_items_pedido_id_idx`(`pedido_id`),
  INDEX `pedido_items_produto_id_idx`(`produto_id`),
  UNIQUE INDEX `pedido_items_pedido_id_produto_id_key`(`pedido_id`, `produto_id`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Índices úteis no legado
CREATE INDEX `carrinhos_id_usuario_numero_pedido_idx` ON `carrinhos`(`id_usuario`, `numero_pedido`);
CREATE INDEX `carrinhos_status_idx` ON `carrinhos`(`status`);

-- Índices dos favoritos
CREATE INDEX `produto_favoritos_usuario_id_idx` ON `produto_favoritos`(`usuario_id`);
CREATE INDEX `produto_favoritos_id_produto_idx` ON `produto_favoritos`(`id_produto`);
CREATE UNIQUE INDEX `produto_favoritos_usuario_id_id_produto_key`
  ON `produto_favoritos`(`usuario_id`, `id_produto`);

-- Foreign keys novas
ALTER TABLE `produto_favoritos`
  ADD CONSTRAINT `produto_favoritos_usuario_id_fkey`
  FOREIGN KEY (`usuario_id`) REFERENCES `usuarioscomuns`(`id`)
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `produto_favoritos`
  ADD CONSTRAINT `produto_favoritos_id_produto_fkey`
  FOREIGN KEY (`id_produto`) REFERENCES `produtos`(`id`)
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `pedidos`
  ADD CONSTRAINT `pedidos_usuario_id_fkey`
  FOREIGN KEY (`usuario_id`) REFERENCES `usuarioscomuns`(`id`)
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `pedido_items`
  ADD CONSTRAINT `pedido_items_pedido_id_fkey`
  FOREIGN KEY (`pedido_id`) REFERENCES `pedidos`(`id`)
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `pedido_items`
  ADD CONSTRAINT `pedido_items_produto_id_fkey`
  FOREIGN KEY (`produto_id`) REFERENCES `produtos`(`id`)
  ON DELETE RESTRICT ON UPDATE CASCADE;
