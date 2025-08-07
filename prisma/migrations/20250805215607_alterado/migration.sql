/*
  Warnings:

  - The primary key for the `usuarios` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `usuarioscomuns` table will be changed. If it partially fails, the table could be left without primary key constraint.

*/
-- DropForeignKey
ALTER TABLE `carrinhos` DROP FOREIGN KEY `carrinhos_id_usuario_fkey`;

-- DropForeignKey
ALTER TABLE `produtos` DROP FOREIGN KEY `produtos_usuario_id_fkey`;

-- DropIndex
DROP INDEX `carrinhos_id_usuario_fkey` ON `carrinhos`;

-- DropIndex
DROP INDEX `produtos_usuario_id_fkey` ON `produtos`;

-- AlterTable
ALTER TABLE `carrinhos` MODIFY `id_usuario` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `produtos` MODIFY `usuario_id` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `usuarios` DROP PRIMARY KEY,
    MODIFY `id` VARCHAR(191) NOT NULL,
    ADD PRIMARY KEY (`id`);

-- AlterTable
ALTER TABLE `usuarioscomuns` DROP PRIMARY KEY,
    MODIFY `id` VARCHAR(191) NOT NULL,
    ADD PRIMARY KEY (`id`);

-- AddForeignKey
ALTER TABLE `carrinhos` ADD CONSTRAINT `carrinhos_id_usuario_fkey` FOREIGN KEY (`id_usuario`) REFERENCES `usuarioscomuns`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `produtos` ADD CONSTRAINT `produtos_usuario_id_fkey` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
