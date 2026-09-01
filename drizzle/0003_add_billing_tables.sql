CREATE TABLE `billingInformation` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`fullName` text,
	`email` varchar(320),
	`companyName` text,
	`country` varchar(128),
	`address` text,
	`city` varchar(128),
	`postalCode` varchar(32),
	`taxId` varchar(128),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `billingInformation_id` PRIMARY KEY(`id`),
	CONSTRAINT `billingInformation_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `invoices` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`subscriptionId` varchar(128),
	`amount` decimal(12,2) NOT NULL,
	`currency` varchar(8) NOT NULL DEFAULT 'USD',
	`status` varchar(32) NOT NULL,
	`description` text,
	`plan` varchar(64) NOT NULL DEFAULT 'pro',
	`provider` varchar(64) NOT NULL,
	`providerInvoiceId` varchar(255),
	`providerPaymentId` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `invoices_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `paymentMethods` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`provider` varchar(64) NOT NULL,
	`providerPaymentMethodId` varchar(255),
	`type` varchar(64) NOT NULL,
	`last4` varchar(4),
	`expMonth` int,
	`expYear` int,
	`brand` varchar(64),
	`isDefault` boolean NOT NULL DEFAULT false,
	`phoneNumber` varchar(32),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `paymentMethods_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `bangladeshTransactions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`subscriptionId` varchar(128),
	`amount` decimal(12,2) NOT NULL,
	`currency` varchar(8) NOT NULL DEFAULT 'BDT',
	`method` varchar(64) NOT NULL,
	`providerTransactionId` varchar(255),
	`status` varchar(32) NOT NULL,
	`phoneNumber` varchar(32),
	`reference` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `bangladeshTransactions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `subscriptions` ADD `updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP;

