CREATE TABLE `settings` (
	`key` text PRIMARY KEY NOT NULL
);
--> statement-breakpoint
CREATE TABLE `shipments` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`cargo` text NOT NULL,
	`origin` text NOT NULL,
	`destination` text NOT NULL,
	`weight` integer NOT NULL,
	`status` text NOT NULL,
	`vehicle_id` integer,
	FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles`(`id`) ON UPDATE no action ON DELETE restrict
);
--> statement-breakpoint
CREATE UNIQUE INDEX `one_active_trip` ON `shipments` (`vehicle_id`) WHERE status = 'transit';--> statement-breakpoint
CREATE TABLE `vehicles` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`model` text NOT NULL,
	`plate` text NOT NULL,
	`capacity` integer NOT NULL,
	`driver` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `vehicles_plate_unique` ON `vehicles` (`plate`);