ALTER TABLE `subscriptions` ADD `stripeCustomerId` varchar(128);
--> statement-breakpoint
ALTER TABLE `subscriptions` ADD CONSTRAINT `subscriptions_stripeCustomerId_unique` UNIQUE(`stripeCustomerId`);
