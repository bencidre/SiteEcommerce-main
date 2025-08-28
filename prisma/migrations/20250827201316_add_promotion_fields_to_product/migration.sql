-- AlterTable
ALTER TABLE `produtos` ADD COLUMN `desconto_percent` INTEGER NULL,
    ADD COLUMN `em_promocao` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `promo_inicia_em` DATETIME(3) NULL,
    ADD COLUMN `promo_termina_em` DATETIME(3) NULL;

-- CreateIndex
CREATE INDEX `produtos_em_promocao_promo_inicia_em_promo_termina_em_idx` ON `produtos`(`em_promocao`, `promo_inicia_em`, `promo_termina_em`);

-- CreateIndex
CREATE INDEX `produtos_updatedAt_idx` ON `produtos`(`updatedAt`);
