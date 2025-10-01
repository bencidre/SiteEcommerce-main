-- AlterTable
ALTER TABLE `pedidos` ADD COLUMN `despachado` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `despachado_em` DATETIME(3) NULL;

-- CreateIndex
CREATE INDEX `pedidos_createdAt_idx` ON `pedidos`(`createdAt`);

-- CreateIndex
CREATE INDEX `pedidos_despachado_despachado_em_idx` ON `pedidos`(`despachado`, `despachado_em`);
