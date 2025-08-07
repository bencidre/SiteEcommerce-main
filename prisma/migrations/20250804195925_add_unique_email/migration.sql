/*
  Warnings:

  - A unique constraint covering the columns `[email]` on the table `usuarioscomuns` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX `usuarioscomuns_email_key` ON `usuarioscomuns`(`email`);
