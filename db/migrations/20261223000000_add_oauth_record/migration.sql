-- CreateTable
CREATE TABLE `OAuthRecord` (
    `model` VARCHAR(191) NOT NULL,
    `id` VARCHAR(191) NOT NULL,
    `payload` TEXT NOT NULL,
    `grantId` VARCHAR(191) NULL,
    `uid` VARCHAR(191) NULL,
    `expiresAt` DATETIME(3) NULL,
    `consumedAt` DATETIME(3) NULL,

    INDEX `OAuthRecord_grantId_idx`(`grantId`),
    INDEX `OAuthRecord_uid_idx`(`uid`),
    INDEX `OAuthRecord_expiresAt_idx`(`expiresAt`),
    PRIMARY KEY (`model`, `id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;
