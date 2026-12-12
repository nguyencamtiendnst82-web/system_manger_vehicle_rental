-- AlterTable
ALTER TABLE `bao_tri` ADD COLUMN `loaiSuKien` VARCHAR(20) NOT NULL DEFAULT 'BAO_DUONG';

-- AlterTable
ALTER TABLE `khach_hang` ADD COLUMN `anhBangLai` VARCHAR(2048) NULL,
    ADD COLUMN `anhCCCD` VARCHAR(2048) NULL,
    ADD COLUMN `biKhoa` BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN `xacThuc` ENUM('CHO_DUYET', 'DA_DUYET', 'TU_CHOI') NOT NULL DEFAULT 'CHO_DUYET';

-- AlterTable
ALTER TABLE `loai_xe` MODIFY `hangXe` VARCHAR(100) NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE `nhan_vien` ADD COLUMN `biKhoa` BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE `xe` ADD COLUMN `anhXe` VARCHAR(2048) NULL,
    ADD COLUMN `doiXe` INTEGER NULL,
    ADD COLUMN `giaCuoiTuan` DECIMAL(15, 2) NULL,
    ADD COLUMN `giaGio` DECIMAL(15, 2) NOT NULL DEFAULT 0,
    ADD COLUMN `giaNgay` DECIMAL(15, 2) NULL,
    ADD COLUMN `giaNgayLe` DECIMAL(15, 2) NULL,
    ADD COLUMN `maBai` INTEGER NULL,
    ADD COLUMN `maHang` INTEGER NULL,
    ADD COLUMN `moTa` TEXT NULL,
    ADD COLUMN `nhienLieu` VARCHAR(30) NULL,
    ADD COLUMN `tenXe` VARCHAR(120) NULL,
    ADD COLUMN `tienCoc` DECIMAL(15, 2) NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE `hang_xe` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `ten` VARCHAR(100) NOT NULL,

    UNIQUE INDEX `hang_xe_ten_key`(`ten`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `bai_xe` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `ten` VARCHAR(120) NOT NULL,
    `diaChi` VARCHAR(255) NOT NULL,
    `hoatDong` BOOLEAN NOT NULL DEFAULT true,

    UNIQUE INDEX `bai_xe_ten_key`(`ten`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tien_ich` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `ten` VARCHAR(100) NOT NULL,

    UNIQUE INDEX `tien_ich_ten_key`(`ten`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `xe_tien_ich` (
    `maXe` INTEGER NOT NULL,
    `maTienIch` INTEGER NOT NULL,

    PRIMARY KEY (`maXe`, `maTienIch`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `voucher` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `ma` VARCHAR(32) NOT NULL,
    `ten` VARCHAR(120) NOT NULL,
    `phanTram` INTEGER NOT NULL,
    `batDau` DATE NOT NULL,
    `ketThuc` DATE NOT NULL,
    `hoatDong` BOOLEAN NOT NULL DEFAULT true,
    `maLoaiXe` INTEGER NULL,

    UNIQUE INDEX `voucher_ma_key`(`ma`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `xe` ADD CONSTRAINT `xe_maHang_fkey` FOREIGN KEY (`maHang`) REFERENCES `hang_xe`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `xe` ADD CONSTRAINT `xe_maBai_fkey` FOREIGN KEY (`maBai`) REFERENCES `bai_xe`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `xe_tien_ich` ADD CONSTRAINT `xe_tien_ich_maXe_fkey` FOREIGN KEY (`maXe`) REFERENCES `xe`(`maXe`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `xe_tien_ich` ADD CONSTRAINT `xe_tien_ich_maTienIch_fkey` FOREIGN KEY (`maTienIch`) REFERENCES `tien_ich`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `voucher` ADD CONSTRAINT `voucher_maLoaiXe_fkey` FOREIGN KEY (`maLoaiXe`) REFERENCES `loai_xe`(`maLoaiXe`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- Reuse the manufacturer names from the existing vehicle categories.
INSERT INTO `hang_xe` (`ten`)
SELECT DISTINCT TRIM(`hangXe`) COLLATE utf8mb4_unicode_ci
FROM `loai_xe` WHERE TRIM(`hangXe`) <> '';

UPDATE `xe` AS vehicle
JOIN `loai_xe` AS category ON category.`maLoaiXe` = vehicle.`maLoaiXe`
JOIN `hang_xe` AS brand ON brand.`ten` = TRIM(category.`hangXe`) COLLATE utf8mb4_unicode_ci
SET vehicle.`maHang` = brand.`id`;

