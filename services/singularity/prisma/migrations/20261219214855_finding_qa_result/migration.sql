-- CreateTable
CREATE TABLE `FindingQaResult` (
    `id` VARCHAR(191) NOT NULL,
    `reportFindingId` VARCHAR(191) NOT NULL,
    `overallScore` INTEGER NOT NULL,
    `result` JSON NOT NULL,
    `model` VARCHAR(191) NULL,
    `analyzedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `FindingQaResult_reportFindingId_key`(`reportFindingId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `FindingQaResult` ADD CONSTRAINT `FindingQaResult_reportFindingId_fkey` FOREIGN KEY (`reportFindingId`) REFERENCES `ReportFinding`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
