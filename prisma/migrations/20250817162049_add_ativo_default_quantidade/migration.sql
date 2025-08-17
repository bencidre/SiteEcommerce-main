-- AlterTable
ALTER TABLE `produtos` ADD COLUMN `ativo` BOOLEAN NOT NULL DEFAULT true,
    MODIFY `quantidade` INTEGER NULL DEFAULT 0;
