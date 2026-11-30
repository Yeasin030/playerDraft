-- MySQL dump 10.13  Distrib 8.4.3, for Win64 (x86_64)
--
-- Host: localhost    Database: player_draft
-- ------------------------------------------------------
-- Server version	8.4.3

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `auction_states`
--

DROP TABLE IF EXISTS `auction_states`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auction_states` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'IDLE',
  `current_player_id` bigint unsigned DEFAULT NULL,
  `current_category_id` bigint unsigned DEFAULT NULL,
  `timer_seconds` int unsigned NOT NULL DEFAULT '20',
  `timer_ends_at` timestamp NULL DEFAULT NULL,
  `is_timer_running` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `auction_states_current_player_id_foreign` (`current_player_id`),
  KEY `auction_states_current_category_id_foreign` (`current_category_id`),
  CONSTRAINT `auction_states_current_category_id_foreign` FOREIGN KEY (`current_category_id`) REFERENCES `categories` (`id`) ON DELETE SET NULL,
  CONSTRAINT `auction_states_current_player_id_foreign` FOREIGN KEY (`current_player_id`) REFERENCES `players` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auction_states`
--

LOCK TABLES `auction_states` WRITE;
/*!40000 ALTER TABLE `auction_states` DISABLE KEYS */;
INSERT INTO `auction_states` VALUES (1,'IN_PROGRESS',NULL,1,20,'2026-11-23 21:31:55',0,'2026-11-21 22:53:05','2026-11-23 21:31:39');
/*!40000 ALTER TABLE `auction_states` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `bids`
--

DROP TABLE IF EXISTS `bids`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bids` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `player_id` bigint unsigned NOT NULL,
  `team_id` bigint unsigned NOT NULL,
  `amount` int unsigned NOT NULL,
  `bid_count` int unsigned NOT NULL DEFAULT '1',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `bids_team_id_foreign` (`team_id`),
  KEY `bids_player_id_created_at_index` (`player_id`,`created_at`),
  CONSTRAINT `bids_player_id_foreign` FOREIGN KEY (`player_id`) REFERENCES `players` (`id`) ON DELETE CASCADE,
  CONSTRAINT `bids_team_id_foreign` FOREIGN KEY (`team_id`) REFERENCES `teams` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=34 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bids`
--

LOCK TABLES `bids` WRITE;
/*!40000 ALTER TABLE `bids` DISABLE KEYS */;
INSERT INTO `bids` VALUES (27,2,4,550,1,'2026-11-23 21:21:34','2026-11-23 21:21:34'),(28,2,2,600,2,'2026-11-23 21:21:41','2026-11-23 21:21:41'),(29,3,1,550,1,'2026-11-23 21:22:27','2026-11-23 21:22:27'),(30,3,3,600,2,'2026-11-23 21:22:44','2026-11-23 21:22:44'),(31,4,6,550,1,'2026-11-23 21:31:17','2026-11-23 21:31:17'),(32,4,5,600,2,'2026-11-23 21:31:32','2026-11-23 21:31:32'),(33,4,6,650,3,'2026-11-23 21:31:35','2026-11-23 21:31:35');
/*!40000 ALTER TABLE `bids` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cache`
--

DROP TABLE IF EXISTS `cache`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cache` (
  `key` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `value` mediumtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `expiration` bigint NOT NULL,
  PRIMARY KEY (`key`),
  KEY `cache_expiration_index` (`expiration`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cache`
--

LOCK TABLES `cache` WRITE;
/*!40000 ALTER TABLE `cache` DISABLE KEYS */;
INSERT INTO `cache` VALUES ('ambagna-premier-league-cache-roster:project:v3:94cd1c58d7391ed0a4e9982ac80502fa','O:26:\"Laravel\\Roster\\ProjectScan\":8:{s:8:\"basePath\";s:27:\"C:\\laragon\\www\\PlayerDraft\\\";s:3:\"php\";O:35:\"Laravel\\Roster\\Ecosystems\\Ecosystem\":2:{s:9:\"\0*\0byName\";a:0:{}s:11:\"\0*\0packages\";O:32:\"Laravel\\Roster\\PackageCollection\":2:{s:8:\"\0*\0items\";a:0:{}s:28:\"\0*\0escapeWhenCastingToString\";b:0;}}s:2:\"js\";O:37:\"Laravel\\Roster\\Ecosystems\\JsEcosystem\":3:{s:9:\"\0*\0byName\";a:0:{}s:11:\"\0*\0packages\";O:32:\"Laravel\\Roster\\PackageCollection\":2:{s:8:\"\0*\0items\";a:0:{}s:28:\"\0*\0escapeWhenCastingToString\";b:0;}s:17:\"\0*\0packageManager\";E:41:\"Laravel\\Roster\\Enums\\JsPackageManager:Npm\";}s:6:\"stacks\";O:30:\"Laravel\\Roster\\Support\\EnumSet\":1:{s:8:\"\0*\0cases\";a:0:{}}s:21:\"browserTestFrameworks\";O:30:\"Laravel\\Roster\\Support\\EnumSet\":1:{s:8:\"\0*\0cases\";a:0:{}}s:9:\"frontends\";O:30:\"Laravel\\Roster\\Support\\EnumSet\":1:{s:8:\"\0*\0cases\";a:0:{}}s:6:\"agents\";O:30:\"Laravel\\Roster\\Support\\EnumSet\":1:{s:8:\"\0*\0cases\";a:2:{i:0;E:37:\"Laravel\\Roster\\Enums\\Agent:ClaudeCode\";i:1;E:32:\"Laravel\\Roster\\Enums\\Agent:Codex\";}}s:7:\"editors\";O:30:\"Laravel\\Roster\\Support\\EnumSet\":1:{s:8:\"\0*\0cases\";a:0:{}}}',1795497762),('playerdraft-cache-yeasinarafat5331@gmail.com|127.0.0.1','i:1;',1795323474),('playerdraft-cache-yeasinarafat5331@gmail.com|127.0.0.1:timer','i:1795323474;',1795323474);
/*!40000 ALTER TABLE `cache` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cache_locks`
--

DROP TABLE IF EXISTS `cache_locks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cache_locks` (
  `key` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `owner` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expiration` bigint NOT NULL,
  PRIMARY KEY (`key`),
  KEY `cache_locks_expiration_index` (`expiration`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cache_locks`
--

LOCK TABLES `cache_locks` WRITE;
/*!40000 ALTER TABLE `cache_locks` DISABLE KEYS */;
/*!40000 ALTER TABLE `cache_locks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `categories`
--

DROP TABLE IF EXISTS `categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `categories` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `sort_order` int unsigned NOT NULL,
  `base_price` int unsigned NOT NULL,
  `opening_bid` int unsigned NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `categories_code_unique` (`code`),
  UNIQUE KEY `categories_sort_order_unique` (`sort_order`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `categories`
--

LOCK TABLES `categories` WRITE;
/*!40000 ALTER TABLE `categories` DISABLE KEYS */;
INSERT INTO `categories` VALUES (1,'Category A','A',1,500,550,'Iconic Platinum All-Rounders & World-Class Match Winners','2026-11-21 22:53:04','2026-11-21 22:53:04'),(2,'Category B','B',2,450,500,'Diamond Opening Batsmen & Explosive Power Hitters','2026-11-21 22:53:04','2026-11-21 22:53:04'),(3,'Category C','C',3,400,450,'Premier Strike Fast Bowlers & Pace Spearheads','2026-11-21 22:53:04','2026-11-21 22:53:04'),(4,'Category D','D',4,350,400,'Elite Mystery Spinners & Slow Left-Arm Weapons','2026-11-21 22:53:04','2026-11-21 22:53:04'),(5,'Category E','E',5,300,350,'Solid Middle-Order Anchors & Crisis Men','2026-11-21 22:53:04','2026-11-21 22:53:04'),(6,'Category F','F',6,250,300,'Dynamic Bowling All-Rounders & Death-Over Hitters','2026-11-21 22:53:04','2026-11-21 22:53:04'),(7,'Category G','G',7,200,250,'Specialist Wicketkeepers & Agile Finisher Batsmen','2026-11-21 22:53:04','2026-11-21 22:53:04'),(8,'Category H','H',8,150,200,'Aggressive Death-Overs Specialists & Seam Bowlers','2026-11-21 22:53:04','2026-11-21 22:53:04'),(9,'Category I','I',9,100,150,'Emerging Prodigies & High-Impact Young Guns','2026-11-21 22:53:04','2026-11-21 22:53:04');
/*!40000 ALTER TABLE `categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `failed_jobs`
--

DROP TABLE IF EXISTS `failed_jobs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `failed_jobs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `uuid` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `connection` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `queue` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `payload` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `exception` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `failed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `failed_jobs_uuid_unique` (`uuid`),
  KEY `failed_jobs_connection_queue_failed_at_index` (`connection`,`queue`,`failed_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `failed_jobs`
--

LOCK TABLES `failed_jobs` WRITE;
/*!40000 ALTER TABLE `failed_jobs` DISABLE KEYS */;
/*!40000 ALTER TABLE `failed_jobs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `job_batches`
--

DROP TABLE IF EXISTS `job_batches`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `job_batches` (
  `id` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `total_jobs` int NOT NULL,
  `pending_jobs` int NOT NULL,
  `failed_jobs` int NOT NULL,
  `failed_job_ids` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `options` mediumtext COLLATE utf8mb4_unicode_ci,
  `cancelled_at` int DEFAULT NULL,
  `created_at` int NOT NULL,
  `finished_at` int DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `job_batches`
--

LOCK TABLES `job_batches` WRITE;
/*!40000 ALTER TABLE `job_batches` DISABLE KEYS */;
/*!40000 ALTER TABLE `job_batches` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `jobs`
--

DROP TABLE IF EXISTS `jobs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `jobs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `queue` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `payload` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `attempts` smallint unsigned NOT NULL,
  `reserved_at` int unsigned DEFAULT NULL,
  `available_at` int unsigned NOT NULL,
  `created_at` int unsigned NOT NULL,
  PRIMARY KEY (`id`),
  KEY `jobs_queue_index` (`queue`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `jobs`
--

LOCK TABLES `jobs` WRITE;
/*!40000 ALTER TABLE `jobs` DISABLE KEYS */;
/*!40000 ALTER TABLE `jobs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `migrations`
--

DROP TABLE IF EXISTS `migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `migrations` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `migration` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `batch` int NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `migrations`
--

LOCK TABLES `migrations` WRITE;
/*!40000 ALTER TABLE `migrations` DISABLE KEYS */;
INSERT INTO `migrations` VALUES (1,'0001_01_01_000000_create_users_table',1),(2,'0001_01_01_000001_create_cache_table',1),(3,'0001_01_01_000002_create_jobs_table',1),(4,'2026_11_22_043947_create_auction_system_tables',1);
/*!40000 ALTER TABLE `migrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `password_reset_tokens`
--

DROP TABLE IF EXISTS `password_reset_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `password_reset_tokens` (
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `token` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `password_reset_tokens`
--

LOCK TABLES `password_reset_tokens` WRITE;
/*!40000 ALTER TABLE `password_reset_tokens` DISABLE KEYS */;
/*!40000 ALTER TABLE `password_reset_tokens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `players`
--

DROP TABLE IF EXISTS `players`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `players` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `category_id` bigint unsigned NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `batting_style` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `bowling_style` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `nationality` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Bangladesh',
  `jersey_number` int unsigned DEFAULT NULL,
  `image_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `matches_played` int unsigned NOT NULL DEFAULT '0',
  `runs` int unsigned NOT NULL DEFAULT '0',
  `batting_average` decimal(6,2) NOT NULL DEFAULT '0.00',
  `strike_rate` decimal(6,2) NOT NULL DEFAULT '0.00',
  `wickets` int unsigned NOT NULL DEFAULT '0',
  `economy_rate` decimal(5,2) NOT NULL DEFAULT '0.00',
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'UPCOMING',
  `current_bid` int unsigned DEFAULT NULL,
  `current_highest_bidder_id` bigint unsigned DEFAULT NULL,
  `sold_to_team_id` bigint unsigned DEFAULT NULL,
  `sold_price` int unsigned DEFAULT NULL,
  `stage_order` int unsigned DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `players_category_id_foreign` (`category_id`),
  KEY `players_current_highest_bidder_id_foreign` (`current_highest_bidder_id`),
  KEY `players_sold_to_team_id_foreign` (`sold_to_team_id`),
  CONSTRAINT `players_category_id_foreign` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE CASCADE,
  CONSTRAINT `players_current_highest_bidder_id_foreign` FOREIGN KEY (`current_highest_bidder_id`) REFERENCES `teams` (`id`) ON DELETE SET NULL,
  CONSTRAINT `players_sold_to_team_id_foreign` FOREIGN KEY (`sold_to_team_id`) REFERENCES `teams` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=55 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `players`
--

LOCK TABLES `players` WRITE;
/*!40000 ALTER TABLE `players` DISABLE KEYS */;
INSERT INTO `players` VALUES (1,1,'Shakib Al Hasan','All-Rounder','Left-hand bat','Slow left-arm orthodox','Bangladesh',75,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',129,2551,23.82,122.40,149,6.81,'UPCOMING',NULL,NULL,NULL,NULL,1,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(2,1,'Mehidy Hasan Miraz','All-Rounder','Right-hand bat','Right-arm offbreak','Bangladesh',53,'/storage/player-images/1CqRsrcEusnmvJLXiLrDYxETCjPJDj2mEbPqaRdD.jpg',84,1240,25.10,128.50,78,7.15,'SOLD',600,2,2,600,2,'2026-11-21 22:53:05','2026-11-23 21:22:13'),(3,1,'Andre Russell','All-Rounder','Right-hand bat','Right-arm fast','Bangladesh',12,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',145,2980,28.50,168.20,112,8.42,'SOLD',600,3,3,600,3,'2026-11-21 22:53:05','2026-11-23 21:30:59'),(4,1,'Glenn Maxwell','All-Rounder','Right-hand bat','Right-arm offbreak','Bangladesh',32,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',138,3120,29.40,154.60,54,7.88,'SOLD',650,6,6,650,4,'2026-11-21 22:53:05','2026-11-23 21:31:39'),(5,1,'Sunil Narine','All-Rounder','Left-hand bat','Right-arm offbreak','Bangladesh',74,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',162,1530,18.20,165.10,180,6.22,'UPCOMING',NULL,NULL,NULL,NULL,5,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(6,1,'Hardik Pandya','All-Rounder','Right-hand bat','Right-arm medium-fast','Bangladesh',33,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',124,2340,28.80,143.50,86,8.12,'UPCOMING',NULL,NULL,NULL,NULL,6,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(7,2,'Tamim Iqbal','Batsman','Left-hand bat','Right-arm offbreak','Bangladesh',28,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',120,3450,32.10,128.40,2,8.10,'UPCOMING',NULL,NULL,NULL,NULL,7,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(8,2,'Litton Das','Batsman','Right-hand bat','Right-arm offbreak','Bangladesh',16,'/storage/player-images/qPjUjGUwds0MTDaLqeGvhwBxoSVEBaBqR7VPavAj.png',95,2410,27.80,134.20,0,0.00,'UPCOMING',NULL,NULL,NULL,NULL,8,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(9,2,'Travis Head','Batsman','Left-hand bat','Right-arm offbreak','Bangladesh',62,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',86,2680,34.20,158.40,12,8.20,'UPCOMING',NULL,NULL,NULL,NULL,9,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(10,2,'Jos Buttler','Batsman','Right-hand bat','Right-arm medium','Bangladesh',63,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',140,3950,35.60,146.80,0,0.00,'UPCOMING',NULL,NULL,NULL,NULL,10,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(11,2,'David Warner','Batsman','Left-hand bat','Right-arm legbreak','Bangladesh',31,'/storage/player-images/g0rTy87ca3ONPVpHiBk7rZyHoDypkpvZQuRdtLVH.jpg',160,4500,34.80,142.10,4,9.10,'UPCOMING',NULL,NULL,NULL,NULL,11,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(12,2,'Quinton de Kock','Batsman','Left-hand bat','Slow left-arm orthodox','Bangladesh',17,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',130,3600,32.90,138.90,0,0.00,'UPCOMING',NULL,NULL,NULL,NULL,12,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(13,3,'Mustafizur Rahman','Bowler','Left-hand bat','Left-arm fast-medium','Bangladesh',90,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',115,120,6.20,78.40,142,7.25,'UPCOMING',NULL,NULL,NULL,NULL,13,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(14,3,'Taskin Ahmed','Bowler','Left-hand bat','Right-arm fast','Bangladesh',3,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',88,180,8.10,98.20,96,7.55,'UPCOMING',NULL,NULL,NULL,NULL,14,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(15,3,'Jasprit Bumrah','Bowler','Right-hand bat','Right-arm fast','Bangladesh',93,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',135,85,5.40,64.20,165,6.45,'UPCOMING',NULL,NULL,NULL,NULL,15,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(16,3,'Shaheen Shah Afridi','Bowler','Left-hand bat','Left-arm fast','Bangladesh',10,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',98,210,11.20,125.00,128,7.40,'UPCOMING',NULL,NULL,NULL,NULL,16,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(17,3,'Kagiso Rabada','Bowler','Left-hand bat','Right-arm fast','Bangladesh',25,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',110,240,12.10,114.50,138,7.60,'UPCOMING',NULL,NULL,NULL,NULL,17,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(18,3,'Mitchell Starc','Bowler','Left-hand bat','Left-arm fast','Bangladesh',56,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',92,215,10.80,110.20,120,7.80,'UPCOMING',NULL,NULL,NULL,NULL,18,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(19,4,'Rashid Khan','Bowler','Right-hand bat','Right-arm legbreak','Bangladesh',19,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',150,840,14.50,145.20,205,6.30,'UPCOMING',NULL,NULL,NULL,NULL,19,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(20,4,'Taijul Islam','Bowler','Left-hand bat','Slow left-arm orthodox','Bangladesh',45,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',64,130,7.10,82.50,72,6.90,'UPCOMING',NULL,NULL,NULL,NULL,20,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(21,4,'Wanindu Hasaranga','Bowler','Right-hand bat','Right-arm legbreak','Bangladesh',49,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',94,710,16.20,124.50,118,6.85,'UPCOMING',NULL,NULL,NULL,NULL,21,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(22,4,'Adam Zampa','Bowler','Right-hand bat','Right-arm legbreak','Bangladesh',88,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',102,90,5.20,75.00,124,7.12,'UPCOMING',NULL,NULL,NULL,NULL,22,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(23,4,'Mahedi Hasan','Bowler','Right-hand bat','Right-arm offbreak','Bangladesh',55,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',72,580,17.40,120.80,68,6.75,'UPCOMING',NULL,NULL,NULL,NULL,23,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(24,4,'Tabraiz Shamsi','Bowler','Right-hand bat','Left-arm wrist spin','Bangladesh',26,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',80,45,4.10,65.00,95,7.20,'UPCOMING',NULL,NULL,NULL,NULL,24,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(25,5,'Najmul Hossain Shanto','Batsman','Left-hand bat','Right-arm offbreak','Bangladesh',99,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',65,1820,31.40,124.60,2,8.40,'UPCOMING',NULL,NULL,NULL,NULL,25,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(26,5,'Towhid Hridoy','Batsman','Right-hand bat','Right-arm offbreak','Bangladesh',77,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',45,1320,34.80,136.50,0,0.00,'UPCOMING',NULL,NULL,NULL,NULL,26,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(27,5,'Mahmudullah Riyad','Batsman','Right-hand bat','Right-arm offbreak','Bangladesh',30,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',139,2390,24.50,118.20,40,7.30,'UPCOMING',NULL,NULL,NULL,NULL,27,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(28,5,'Kane Williamson','Batsman','Right-hand bat','Right-arm offbreak','Bangladesh',22,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',90,2580,33.60,123.50,6,7.60,'UPCOMING',NULL,NULL,NULL,NULL,28,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(29,5,'Daryl Mitchell','Batsman','Right-hand bat','Right-arm medium','Bangladesh',47,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',75,1950,32.10,137.80,18,8.90,'UPCOMING',NULL,NULL,NULL,NULL,29,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(30,5,'Shimron Hetmyer','Batsman','Left-hand bat','Right-arm offbreak','Bangladesh',2,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',82,1780,27.50,148.20,0,0.00,'UPCOMING',NULL,NULL,NULL,NULL,30,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(31,6,'Shoriful Islam','All-Rounder','Left-hand bat','Left-arm medium-fast','Bangladesh',42,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',52,190,11.50,115.00,65,7.65,'UPCOMING',NULL,NULL,NULL,NULL,31,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(32,6,'Mohammad Saifuddin','All-Rounder','Left-hand bat','Right-arm fast-medium','Bangladesh',96,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',58,480,18.20,126.80,62,8.10,'UPCOMING',NULL,NULL,NULL,NULL,32,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(33,6,'Sam Curran','All-Rounder','Left-hand bat','Left-arm medium-fast','Bangladesh',58,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',85,950,19.80,134.20,82,8.45,'UPCOMING',NULL,NULL,NULL,NULL,33,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(34,6,'Marcus Stoinis','All-Rounder','Right-hand bat','Right-arm medium','Bangladesh',21,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',92,1450,26.40,141.00,48,8.70,'UPCOMING',NULL,NULL,NULL,NULL,34,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(35,6,'Romario Shepherd','All-Rounder','Right-hand bat','Right-arm fast-medium','Bangladesh',48,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',60,620,24.80,162.50,52,9.20,'UPCOMING',NULL,NULL,NULL,NULL,35,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(36,6,'Soumya Sarkar','All-Rounder','Left-hand bat','Right-arm medium','Bangladesh',59,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',86,1520,19.40,125.00,28,8.50,'UPCOMING',NULL,NULL,NULL,NULL,36,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(37,7,'Mushfiqur Rahim','Wicket-Keeper','Right-hand bat','Right-arm medium','Bangladesh',15,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',135,3100,29.50,126.80,0,0.00,'UPCOMING',NULL,NULL,NULL,NULL,37,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(38,7,'Nurul Hasan Sohan','Wicket-Keeper','Right-hand bat','Right-arm offbreak','Bangladesh',81,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',54,740,21.20,129.50,0,0.00,'UPCOMING',NULL,NULL,NULL,NULL,38,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(39,7,'Nicholas Pooran','Wicket-Keeper','Left-hand bat','Right-arm offbreak','Bangladesh',29,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',98,2250,28.10,144.50,0,0.00,'UPCOMING',NULL,NULL,NULL,NULL,39,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(40,7,'Heinrich Klaasen','Wicket-Keeper','Right-hand bat','Right-arm offbreak','Bangladesh',4,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',70,1740,32.50,161.20,0,0.00,'UPCOMING',NULL,NULL,NULL,NULL,40,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(41,7,'Jitesh Sharma','Wicket-Keeper','Right-hand bat','Right-arm offbreak','Bangladesh',6,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',48,890,23.40,152.00,0,0.00,'UPCOMING',NULL,NULL,NULL,NULL,41,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(42,7,'Anamul Haque Bijoy','Wicket-Keeper','Right-hand bat','Right-arm offbreak','Bangladesh',66,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',50,1100,24.80,122.00,0,0.00,'UPCOMING',NULL,NULL,NULL,NULL,42,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(43,8,'Hasan Mahmud','Bowler','Right-hand bat','Right-arm fast-medium','Bangladesh',91,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',42,75,7.50,88.00,54,7.85,'UPCOMING',NULL,NULL,NULL,NULL,43,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(44,8,'Tanzim Hasan Sakib','Bowler','Right-hand bat','Right-arm medium-fast','Bangladesh',8,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',30,95,9.50,95.00,41,7.40,'UPCOMING',NULL,NULL,NULL,NULL,44,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(45,8,'Ebadot Hossain','Bowler','Right-hand bat','Right-arm fast','Bangladesh',20,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',38,40,5.00,70.00,46,8.20,'UPCOMING',NULL,NULL,NULL,NULL,45,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(46,8,'Arshdeep Singh','Bowler','Left-hand bat','Left-arm medium-fast','Bangladesh',87,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',65,35,4.20,60.00,92,8.15,'UPCOMING',NULL,NULL,NULL,NULL,46,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(47,8,'Naveen-ul-Haq','Bowler','Right-hand bat','Right-arm medium-fast','Bangladesh',78,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',55,80,8.00,85.00,70,7.95,'UPCOMING',NULL,NULL,NULL,NULL,47,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(48,8,'Al-Amin Hossain','Bowler','Right-hand bat','Right-arm medium-fast','Bangladesh',38,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',45,30,4.50,62.00,51,7.70,'UPCOMING',NULL,NULL,NULL,NULL,48,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(49,9,'Rishad Hossain','All-Rounder','Right-hand bat','Right-arm legbreak','Bangladesh',89,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',32,320,17.80,135.00,38,7.20,'UPCOMING',NULL,NULL,NULL,NULL,49,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(50,9,'Tanzid Hasan Tamim','Batsman','Left-hand bat','Right-arm offbreak','Bangladesh',97,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',28,680,25.20,131.50,0,0.00,'UPCOMING',NULL,NULL,NULL,NULL,50,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(51,9,'Parvez Hossain Emon','Batsman','Left-hand bat','Right-arm offbreak','Bangladesh',14,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',22,540,24.50,138.20,0,0.00,'UPCOMING',NULL,NULL,NULL,NULL,51,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(52,9,'Nahid Rana','Bowler','Right-hand bat','Right-arm express fast (150+ km/h)','Bangladesh',95,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',18,15,3.00,50.00,26,7.90,'UPCOMING',NULL,NULL,NULL,NULL,52,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(53,9,'Shamim Hossain Patwary','All-Rounder','Left-hand bat','Right-arm offbreak','Bangladesh',24,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',36,480,20.00,132.00,8,8.10,'UPCOMING',NULL,NULL,NULL,NULL,53,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(54,9,'Rejaur Rahman Raja','Bowler','Right-hand bat','Right-arm medium-fast','Bangladesh',71,'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=300&h=300&fit=crop&crop=faces',20,25,5.00,60.00,24,8.05,'UPCOMING',NULL,NULL,NULL,NULL,54,'2026-11-21 22:53:05','2026-11-22 23:41:08');
/*!40000 ALTER TABLE `players` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sessions`
--

DROP TABLE IF EXISTS `sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sessions` (
  `id` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` bigint unsigned DEFAULT NULL,
  `ip_address` varchar(45) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_agent` text COLLATE utf8mb4_unicode_ci,
  `payload` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `last_activity` int NOT NULL,
  PRIMARY KEY (`id`),
  KEY `sessions_user_id_index` (`user_id`),
  KEY `sessions_last_activity_index` (`last_activity`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sessions`
--

LOCK TABLES `sessions` WRITE;
/*!40000 ALTER TABLE `sessions` DISABLE KEYS */;
INSERT INTO `sessions` VALUES ('79UlRQGTpNq0Kb42H5PVMGTWvY3X0JQQM1iUjp6X',NULL,'127.0.0.1','Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818','eyJfdG9rZW4iOiIzaE8zdWs0MmxIbzBveEZmQWxRZGJRNnQ5aGR2RVhGWm9SQ3hhR0txIiwiX3ByZXZpb3VzIjp7InVybCI6Imh0dHA6XC9cLzEyNy4wLjAuMTo4MDAwIiwicm91dGUiOiJhdWN0aW9uLmluZGV4In0sIl9mbGFzaCI6eyJvbGQiOltdLCJuZXciOltdfX0=',1795402111),('9YQ1I6lpkBZm4VDOMVBkMBppJ6qN63D9SjfLNQU9',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36','eyJfdG9rZW4iOiJNcWluU3J2aW81Qm5JNE9KeDR1YWhaczRaREU3QjUzRDk2Y0tLWUxqIiwidXJsIjpbXSwiX3ByZXZpb3VzIjp7InVybCI6Imh0dHA6XC9cLzEyNy4wLjAuMTo4MDAwXC9kYXNoYm9hcmQiLCJyb3V0ZSI6ImRhc2hib2FyZCJ9LCJfZmxhc2giOnsib2xkIjpbXSwibmV3IjpbXX0sImxvZ2luX3dlYl81OWJhMzZhZGRjMmIyZjk0MDE1ODBmMDE0YzdmNThlYTRlMzA5ODlkIjoxLCJwYXNzd29yZF9oYXNoX3dlYiI6ImVjMGYwNWFmZDlkZjNiMzUzNjZmNWM1Y2IyMmY1YzAxMTZiYzhjOGYwNDExOTk0YTg1Y2U0MDVjMzlhNDIxMjMifQ==',1795492381),('d0LGttHMp6SnccfA2MVvkbrshr4Q7wUUfpdHALpO',NULL,'127.0.0.1','Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818','eyJfdG9rZW4iOiJSQ3JOSmNxTzh0aGRLeExNTFQxVG9PcGlUOGZZYlZEV2NXeHJuVURtIiwiX3ByZXZpb3VzIjp7InVybCI6Imh0dHA6XC9cLzEyNy4wLjAuMTo4MDAwXC90ZWFtcyIsInJvdXRlIjoidGVhbXMuaW5kZXgifSwiX2ZsYXNoIjp7Im9sZCI6W10sIm5ldyI6W119fQ==',1795402112),('heU6VLJ9uZ4ROUKimIVPp026C2aOgrkOdnWbb3nt',NULL,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36','eyJfdG9rZW4iOiJaNUtya1pUdm9wSkNQR0hTNE5mWFNwTTYwZnJMQk9vMTZrcWNpVjZ3IiwiX3ByZXZpb3VzIjp7InVybCI6Imh0dHA6XC9cLzEyNy4wLjAuMTo4MDAwXC9hdWRpZW5jZSIsInJvdXRlIjoiYXVjdGlvbi5hdWRpZW5jZSJ9LCJfZmxhc2giOnsib2xkIjpbXSwibmV3IjpbXX19',1795490398),('jzcedCOgEUiO6Z04mKXBSFwlbnuad7pGAbGW7NfP',NULL,'127.0.0.1','Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818','eyJfdG9rZW4iOiI2NXFGS3BOeHVlOUxTQmxleGFpUXg0QlRxM21IVGxYOEdaOVY1UW1RIiwiX3ByZXZpb3VzIjp7InVybCI6Imh0dHA6XC9cLzEyNy4wLjAuMTo4MDAwIiwicm91dGUiOiJhdWN0aW9uLmluZGV4In0sIl9mbGFzaCI6eyJvbGQiOltdLCJuZXciOltdfX0=',1795405187),('O6Jdrvxp1NzAjMsziBSiYC0duPhtBWJb3Np1wsop',NULL,'127.0.0.1','Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818','eyJfdG9rZW4iOiJBcnkwR0xQVDdIa29IZUlPcHZjQW9PTTBPaGd6MENTcWdoYTllaGV3IiwiX3ByZXZpb3VzIjp7InVybCI6Imh0dHA6XC9cLzEyNy4wLjAuMTo4MDAwXC9hdWRpZW5jZSIsInJvdXRlIjoiYXVjdGlvbi5hdWRpZW5jZSJ9LCJfZmxhc2giOnsib2xkIjpbXSwibmV3IjpbXX19',1795402112),('Tnb5uF3j7QeG8A3dTzDFU1SQCPWR0TiEL3cyAxBP',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36','eyJfdG9rZW4iOiJIS25tOGhCZzBQRm5hSzc3aG5FdVpKeWlNWkdzRnljcjAxYnFONE42IiwiX3ByZXZpb3VzIjp7InVybCI6Imh0dHA6XC9cLzEyNy4wLjAuMTo4MDAwXC9hdWRpZW5jZSIsInJvdXRlIjoiYXVjdGlvbi5hdWRpZW5jZSJ9LCJfZmxhc2giOnsib2xkIjpbXSwibmV3IjpbXX0sImxvZ2luX3dlYl81OWJhMzZhZGRjMmIyZjk0MDE1ODBmMDE0YzdmNThlYTRlMzA5ODlkIjoxLCJwYXNzd29yZF9oYXNoX3dlYiI6ImVjMGYwNWFmZDlkZjNiMzUzNjZmNWM1Y2IyMmY1YzAxMTZiYzhjOGYwNDExOTk0YTg1Y2U0MDVjMzlhNDIxMjMifQ==',1795412469),('xgKr1AWpV1qk99OokoanRu5vKYVkiJv1QXrh5ODd',NULL,'127.0.0.1','Mozilla/5.0 (Windows NT; Windows NT 10.0; en-US) WindowsPowerShell/5.1.26100.9818','eyJfdG9rZW4iOiJQYzVjOWFRZlRSRzc5Q0RrbXlXMGpNUEVxbzVvenNMdDNzVzNkOVVlIiwiX3ByZXZpb3VzIjp7InVybCI6Imh0dHA6XC9cLzEyNy4wLjAuMTo4MDAwIiwicm91dGUiOiJhdWN0aW9uLmluZGV4In0sIl9mbGFzaCI6eyJvbGQiOltdLCJuZXciOltdfX0=',1795409125),('xyZcGSyzTeCxNAtnXAFuglQgUwatnl8eGP6cRdYE',1,'127.0.0.1','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Safari/537.36','eyJfdG9rZW4iOiJoYUV4dUF2MjRYcm00d0hPSWRvSUR2c041ZDFkeEdiZzRXWURCQUhWIiwiX3ByZXZpb3VzIjp7InVybCI6Imh0dHA6XC9cLzEyNy4wLjAuMTo4MDAwXC9kYXNoYm9hcmQiLCJyb3V0ZSI6ImRhc2hib2FyZCJ9LCJfZmxhc2giOnsib2xkIjpbXSwibmV3IjpbXX0sImxvZ2luX3dlYl81OWJhMzZhZGRjMmIyZjk0MDE1ODBmMDE0YzdmNThlYTRlMzA5ODlkIjoxLCJwYXNzd29yZF9oYXNoX3dlYiI6ImVjMGYwNWFmZDlkZjNiMzUzNjZmNWM1Y2IyMmY1YzAxMTZiYzhjOGYwNDExOTk0YTg1Y2U0MDVjMzlhNDIxMjMifQ==',1795491990);
/*!40000 ALTER TABLE `sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `teams`
--

DROP TABLE IF EXISTS `teams`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `teams` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `short_code` varchar(10) COLLATE utf8mb4_unicode_ci NOT NULL,
  `color` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '#ffffff',
  `logo` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `total_budget` int unsigned NOT NULL DEFAULT '5000',
  `spent_budget` int unsigned NOT NULL DEFAULT '0',
  `manager_id` bigint unsigned DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `teams_short_code_unique` (`short_code`),
  KEY `teams_manager_id_foreign` (`manager_id`),
  CONSTRAINT `teams_manager_id_foreign` FOREIGN KEY (`manager_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `teams`
--

LOCK TABLES `teams` WRITE;
/*!40000 ALTER TABLE `teams` DISABLE KEYS */;
INSERT INTO `teams` VALUES (1,'Dhaka Dynamites','DD','#3b82f6','/storage/team-logos/bpK14s3W9V9Z9TkCBNYnWyzrK2yHA7fstpY8LyhV.png',5000,0,2,'2026-11-21 22:53:04','2026-11-22 23:41:08'),(2,'Chittagong Vikings','CV','#ef4444','/storage/team-logos/cv.svg',5000,600,3,'2026-11-21 22:53:04','2026-11-23 21:22:13'),(3,'Sylhet Strikers','SS','#10b981','/storage/team-logos/ss.svg',5000,600,4,'2026-11-21 22:53:04','2026-11-23 21:30:59'),(4,'Khulna Titans','KT','#f59e0b','/storage/team-logos/kt.svg',5000,0,5,'2026-11-21 22:53:04','2026-11-22 23:41:08'),(5,'Rajshahi Royals','RR','#8b5cf6','/storage/team-logos/rr.svg',5000,0,6,'2026-11-21 22:53:05','2026-11-22 23:41:08'),(6,'Barisal Bulls','BB','#ec4899','/storage/team-logos/bb.svg',5000,650,7,'2026-11-21 22:53:05','2026-11-23 21:31:39');
/*!40000 ALTER TABLE `teams` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'MANAGER',
  `email_verified_at` timestamp NULL DEFAULT NULL,
  `password` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `remember_token` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_email_unique` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Chief Auctioneer','admin@auction.local','ADMIN',NULL,'$2y$12$eRdOeNjDTgqB83MEa.gWzeCDc2IgZO.b6npc6CcoXZEJL9sFpiRbW',NULL,'2026-11-21 22:53:04','2026-11-21 22:53:04'),(2,'Dhaka Manager','dhaka@auction.local','MANAGER',NULL,'$2y$12$sdh5k.K0c6.WWMVl/vGO9uQWgwcxepxQxVqRahpuPU3lMNfo4/sD.',NULL,'2026-11-21 22:53:04','2026-11-21 22:53:04'),(3,'Chittagong Manager','chittagong@auction.local','MANAGER',NULL,'$2y$12$hzA.JEY3qbr2xiQHQ4beW.0xYdQHdUrXP6ulZxR036hxm7ncMTmfi',NULL,'2026-11-21 22:53:04','2026-11-21 22:53:04'),(4,'Sylhet Manager','sylhet@auction.local','MANAGER',NULL,'$2y$12$rUsOYVBGnNAbTVBI6rYHKe4.DgCm4bJG7ZjB3Rx4u7JMaqVyvaV3i',NULL,'2026-11-21 22:53:04','2026-11-21 22:53:04'),(5,'Khulna Manager','khulna@auction.local','MANAGER',NULL,'$2y$12$9BG3WaID4LCyS8sVUdr48.3oqhBnA1KiSWX8HQsOEu6VZ6VfU0UoS',NULL,'2026-11-21 22:53:04','2026-11-21 22:53:04'),(6,'Rajshahi Manager','rajshahi@auction.local','MANAGER',NULL,'$2y$12$3Q7Qk0CVwPfBZ9fJVCl6peaNkRXC892Fq1ULP5hZLnONBjDTminTa',NULL,'2026-11-21 22:53:05','2026-11-21 22:53:05'),(7,'Barisal Manager','barisal@auction.local','MANAGER',NULL,'$2y$12$EBUmLWgtFr.18AdhOKSl.OW55388YlAskNfRczSpCZLqSyR6CF.F2',NULL,'2026-11-21 22:53:05','2026-11-21 22:53:05');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-25 11:34:13
