CREATE TABLE `emailEvents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`leadId` int NOT NULL,
	`type` varchar(64) NOT NULL,
	`sentAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `emailEvents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `leads` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sourceId` int,
	`externalId` varchar(255),
	`fingerprint` varchar(512) NOT NULL,
	`title` varchar(512) NOT NULL,
	`organization` varchar(255) NOT NULL,
	`location` varchar(255),
	`sourceUrl` varchar(1024) NOT NULL,
	`budgetText` varchar(255),
	`budgetMin` decimal(12,2),
	`budgetMax` decimal(12,2),
	`currency` varchar(8) DEFAULT 'USD',
	`deadline` datetime,
	`summary` text,
	`requirements` json,
	`matchTopics` json,
	`rawExcerpt` text,
	`status` enum('pending','approved','rejected','archived') NOT NULL DEFAULT 'pending',
	`confidence` decimal(4,3),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `leads_id` PRIMARY KEY(`id`),
	CONSTRAINT `leads_fingerprint_unique` UNIQUE(`fingerprint`)
);
--> statement-breakpoint
CREATE TABLE `scrapeRuns` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sourceId` int NOT NULL,
	`startedAt` timestamp NOT NULL DEFAULT (now()),
	`finishedAt` datetime,
	`status` varchar(32) NOT NULL,
	`foundCount` int NOT NULL DEFAULT 0,
	`errorMessage` text,
	CONSTRAINT `scrapeRuns_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sources` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`url` varchar(1024) NOT NULL,
	`sourceType` varchar(64) NOT NULL,
	`active` boolean NOT NULL DEFAULT true,
	`config` json,
	`lastScrapedAt` datetime,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `sources_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `subscriptions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`stripeSubscriptionId` varchar(128),
	`stripePriceId` varchar(128),
	`status` varchar(32) NOT NULL,
	`plan` varchar(64) NOT NULL DEFAULT 'pro',
	`currentPeriodEnd` datetime,
	`cancelAtPeriodEnd` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `subscriptions_id` PRIMARY KEY(`id`),
	CONSTRAINT `subscriptions_stripeSubscriptionId_unique` UNIQUE(`stripeSubscriptionId`)
);
--> statement-breakpoint
CREATE TABLE `userLeadStates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`leadId` int NOT NULL,
	`seen` boolean NOT NULL DEFAULT false,
	`saved` boolean NOT NULL DEFAULT false,
	`dismissed` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `userLeadStates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `userPreferences` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`niche` varchar(255) NOT NULL,
	`keywords` json NOT NULL,
	`locations` json NOT NULL,
	`minBudget` decimal(12,2),
	`maxBudget` decimal(12,2),
	`emailFrequency` varchar(32) NOT NULL DEFAULT 'daily',
	`timezone` varchar(64) NOT NULL DEFAULT 'UTC',
	`notifyEnabled` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `userPreferences_id` PRIMARY KEY(`id`),
	CONSTRAINT `userPreferences_userId_unique` UNIQUE(`userId`)
);
