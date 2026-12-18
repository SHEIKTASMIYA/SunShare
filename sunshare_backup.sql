-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: sunshare_db
-- ------------------------------------------------------
-- Server version	8.0.46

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
-- Table structure for table `communities`
--

DROP TABLE IF EXISTS `communities`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `communities` (
  `community_id` bigint NOT NULL AUTO_INCREMENT,
  `community_name` varchar(150) NOT NULL,
  `description` text,
  `address` varchar(255) DEFAULT NULL,
  `city` varchar(100) DEFAULT NULL,
  `state` varchar(100) DEFAULT NULL,
  `postal_code` varchar(15) DEFAULT NULL,
  `coordinator_id` bigint NOT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`community_id`),
  KEY `coordinator_id` (`coordinator_id`),
  CONSTRAINT `communities_ibfk_1` FOREIGN KEY (`coordinator_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `communities`
--

LOCK TABLES `communities` WRITE;
/*!40000 ALTER TABLE `communities` DISABLE KEYS */;
INSERT INTO `communities` VALUES (1,'Green Energy Community Updated','Updated community for renewable energy sharing.','Hyderabad','Hyderabad','Telangana','500001',1,'2026-12-17 13:49:48'),(2,'Green Energy Community','Community for sharing renewable solar energy','Main Road','Hyderabad','Telangana','500001',1,'2026-12-17 20:41:54');
/*!40000 ALTER TABLE `communities` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `community_members`
--

DROP TABLE IF EXISTS `community_members`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `community_members` (
  `membership_id` bigint NOT NULL AUTO_INCREMENT,
  `community_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `membership_status` varchar(20) DEFAULT 'ACTIVE',
  `joined_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`membership_id`),
  UNIQUE KEY `community_id` (`community_id`,`user_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `community_members_ibfk_1` FOREIGN KEY (`community_id`) REFERENCES `communities` (`community_id`),
  CONSTRAINT `community_members_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `community_members`
--

LOCK TABLES `community_members` WRITE;
/*!40000 ALTER TABLE `community_members` DISABLE KEYS */;
INSERT INTO `community_members` VALUES (1,1,1,'INACTIVE','2026-12-17 13:49:48'),(2,1,2,'ACTIVE','2026-12-17 13:49:48'),(3,1,3,'ACTIVE','2026-12-17 13:49:48'),(4,1,4,'ACTIVE','2026-12-17 13:49:48');
/*!40000 ALTER TABLE `community_members` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `community_posts`
--

DROP TABLE IF EXISTS `community_posts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `community_posts` (
  `post_id` bigint NOT NULL AUTO_INCREMENT,
  `community_id` bigint NOT NULL,
  `created_by` bigint NOT NULL,
  `title` varchar(200) NOT NULL,
  `description` text,
  `initiative_type` varchar(50) DEFAULT NULL,
  `post_status` varchar(20) DEFAULT 'PENDING',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`post_id`),
  KEY `community_id` (`community_id`),
  KEY `created_by` (`created_by`),
  CONSTRAINT `community_posts_ibfk_1` FOREIGN KEY (`community_id`) REFERENCES `communities` (`community_id`),
  CONSTRAINT `community_posts_ibfk_2` FOREIGN KEY (`created_by`) REFERENCES `users` (`user_id`),
  CONSTRAINT `community_posts_chk_1` CHECK ((`post_status` in (_utf8mb4'PENDING',_utf8mb4'PUBLISHED',_utf8mb4'REJECTED',_utf8mb4'CLOSED')))
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `community_posts`
--

LOCK TABLES `community_posts` WRITE;
/*!40000 ALTER TABLE `community_posts` DISABLE KEYS */;
INSERT INTO `community_posts` VALUES (2,1,1,'Solar Energy Participation Test','Test post for initiative participation.','AWARENESS','PUBLISHED','2026-12-17 22:38:59','2026-12-17 22:41:16');
/*!40000 ALTER TABLE `community_posts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `emission_factors`
--

DROP TABLE IF EXISTS `emission_factors`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `emission_factors` (
  `factor_id` bigint NOT NULL AUTO_INCREMENT,
  `region` varchar(100) NOT NULL,
  `factor_value` decimal(12,6) NOT NULL,
  `unit` varchar(30) DEFAULT 'kg CO2e/kWh',
  `source_name` varchar(200) DEFAULT NULL,
  `effective_from` date NOT NULL,
  `effective_to` date DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`factor_id`),
  CONSTRAINT `emission_factors_chk_1` CHECK ((`factor_value` >= 0)),
  CONSTRAINT `emission_factors_chk_2` CHECK (((`effective_to` is null) or (`effective_to` >= `effective_from`)))
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `emission_factors`
--

LOCK TABLES `emission_factors` WRITE;
/*!40000 ALTER TABLE `emission_factors` DISABLE KEYS */;
INSERT INTO `emission_factors` VALUES (2,'Telangana',0.500000,'kg CO2e/kWh','Sample factor for testing','2026-01-01',NULL,'2026-12-17 23:00:36');
/*!40000 ALTER TABLE `emission_factors` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `energy_allocations`
--

DROP TABLE IF EXISTS `energy_allocations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `energy_allocations` (
  `allocation_id` bigint NOT NULL AUTO_INCREMENT,
  `offer_id` bigint NOT NULL,
  `request_id` bigint NOT NULL,
  `allocated_kwh` decimal(12,2) NOT NULL,
  `price_per_kwh` decimal(10,2) NOT NULL DEFAULT '0.00',
  `status` varchar(20) DEFAULT 'PENDING',
  `allocated_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`allocation_id`),
  KEY `request_id` (`request_id`),
  KEY `idx_allocations_offer_id` (`offer_id`),
  CONSTRAINT `energy_allocations_ibfk_1` FOREIGN KEY (`offer_id`) REFERENCES `energy_offers` (`offer_id`),
  CONSTRAINT `energy_allocations_ibfk_2` FOREIGN KEY (`request_id`) REFERENCES `energy_requests` (`request_id`),
  CONSTRAINT `energy_allocations_chk_1` CHECK ((`allocated_kwh` > 0)),
  CONSTRAINT `energy_allocations_chk_2` CHECK ((`price_per_kwh` >= 0)),
  CONSTRAINT `energy_allocations_chk_3` CHECK ((`status` in (_utf8mb4'PENDING',_utf8mb4'CONFIRMED',_utf8mb4'COMPLETED',_utf8mb4'CANCELLED')))
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `energy_allocations`
--

LOCK TABLES `energy_allocations` WRITE;
/*!40000 ALTER TABLE `energy_allocations` DISABLE KEYS */;
INSERT INTO `energy_allocations` VALUES (1,2,1,50.00,4.50,'CANCELLED','2026-12-17 19:08:36','2026-12-17 19:24:11'),(2,2,1,50.00,4.50,'COMPLETED','2026-12-17 19:41:41','2026-12-17 19:48:55');
/*!40000 ALTER TABLE `energy_allocations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `energy_initiative_participants`
--

DROP TABLE IF EXISTS `energy_initiative_participants`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `energy_initiative_participants` (
  `participation_id` bigint NOT NULL AUTO_INCREMENT,
  `post_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `participation_status` varchar(20) DEFAULT 'INTERESTED',
  `joined_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`participation_id`),
  UNIQUE KEY `post_id` (`post_id`,`user_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `energy_initiative_participants_ibfk_1` FOREIGN KEY (`post_id`) REFERENCES `community_posts` (`post_id`),
  CONSTRAINT `energy_initiative_participants_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`),
  CONSTRAINT `energy_initiative_participants_chk_1` CHECK ((`participation_status` in (_utf8mb4'INTERESTED',_utf8mb4'WITHDRAWN')))
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `energy_initiative_participants`
--

LOCK TABLES `energy_initiative_participants` WRITE;
/*!40000 ALTER TABLE `energy_initiative_participants` DISABLE KEYS */;
INSERT INTO `energy_initiative_participants` VALUES (1,2,1,'WITHDRAWN','2026-12-17 22:42:00');
/*!40000 ALTER TABLE `energy_initiative_participants` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `energy_offers`
--

DROP TABLE IF EXISTS `energy_offers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `energy_offers` (
  `offer_id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `installation_id` bigint NOT NULL,
  `community_id` bigint NOT NULL,
  `reading_id` bigint NOT NULL,
  `offered_kwh` decimal(12,2) NOT NULL,
  `price_per_kwh` decimal(10,2) DEFAULT '0.00',
  `available_from` date NOT NULL,
  `available_until` date NOT NULL,
  `status` varchar(20) DEFAULT 'AVAILABLE',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`offer_id`),
  KEY `user_id` (`user_id`),
  KEY `installation_id` (`installation_id`),
  KEY `community_id` (`community_id`),
  KEY `reading_id` (`reading_id`),
  CONSTRAINT `energy_offers_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`),
  CONSTRAINT `energy_offers_ibfk_2` FOREIGN KEY (`installation_id`) REFERENCES `installations` (`installation_id`),
  CONSTRAINT `energy_offers_ibfk_3` FOREIGN KEY (`community_id`) REFERENCES `communities` (`community_id`),
  CONSTRAINT `energy_offers_ibfk_4` FOREIGN KEY (`reading_id`) REFERENCES `energy_readings` (`reading_id`),
  CONSTRAINT `energy_offers_chk_1` CHECK ((`offered_kwh` > 0)),
  CONSTRAINT `energy_offers_chk_2` CHECK ((`price_per_kwh` >= 0)),
  CONSTRAINT `energy_offers_chk_3` CHECK ((`available_until` >= `available_from`)),
  CONSTRAINT `energy_offers_chk_4` CHECK ((`status` in (_utf8mb4'AVAILABLE',_utf8mb4'RESERVED',_utf8mb4'COMPLETED',_utf8mb4'CANCELLED')))
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `energy_offers`
--

LOCK TABLES `energy_offers` WRITE;
/*!40000 ALTER TABLE `energy_offers` DISABLE KEYS */;
INSERT INTO `energy_offers` VALUES (1,1,1,1,6,50.00,4.50,'2026-12-18','2026-12-31','CANCELLED','2026-12-17 18:02:27','2026-12-17 18:05:37'),(2,1,1,1,6,50.00,4.50,'2026-12-18','2026-12-30','COMPLETED','2026-12-17 19:06:49','2026-12-17 19:41:41');
/*!40000 ALTER TABLE `energy_offers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `energy_readings`
--

DROP TABLE IF EXISTS `energy_readings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `energy_readings` (
  `reading_id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `installation_id` bigint DEFAULT NULL,
  `community_id` bigint NOT NULL,
  `reading_source` varchar(30) NOT NULL,
  `period_start` date NOT NULL,
  `period_end` date NOT NULL,
  `generation_kwh` decimal(12,2) DEFAULT '0.00',
  `consumption_kwh` decimal(12,2) DEFAULT '0.00',
  `grid_import_kwh` decimal(12,2) DEFAULT NULL,
  `grid_export_kwh` decimal(12,2) DEFAULT NULL,
  `self_consumption_kwh` decimal(12,2) DEFAULT NULL,
  `status` varchar(20) DEFAULT 'PENDING',
  `submitted_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`reading_id`),
  UNIQUE KEY `user_id` (`user_id`,`reading_source`,`installation_id`,`period_start`,`period_end`),
  KEY `installation_id` (`installation_id`),
  KEY `community_id` (`community_id`),
  CONSTRAINT `energy_readings_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`),
  CONSTRAINT `energy_readings_ibfk_2` FOREIGN KEY (`installation_id`) REFERENCES `installations` (`installation_id`),
  CONSTRAINT `energy_readings_ibfk_3` FOREIGN KEY (`community_id`) REFERENCES `communities` (`community_id`),
  CONSTRAINT `energy_readings_chk_1` CHECK ((`reading_source` in (_utf8mb4'INSTALLATION',_utf8mb4'MEMBER_METER'))),
  CONSTRAINT `energy_readings_chk_2` CHECK ((`status` in (_utf8mb4'PENDING',_utf8mb4'APPROVED',_utf8mb4'REJECTED'))),
  CONSTRAINT `energy_readings_chk_3` CHECK ((`period_end` >= `period_start`)),
  CONSTRAINT `energy_readings_chk_4` CHECK ((`generation_kwh` >= 0)),
  CONSTRAINT `energy_readings_chk_5` CHECK ((`consumption_kwh` >= 0)),
  CONSTRAINT `energy_readings_chk_6` CHECK (((`grid_import_kwh` is null) or (`grid_import_kwh` >= 0))),
  CONSTRAINT `energy_readings_chk_7` CHECK (((`grid_export_kwh` is null) or (`grid_export_kwh` >= 0))),
  CONSTRAINT `energy_readings_chk_8` CHECK (((`self_consumption_kwh` is null) or (`self_consumption_kwh` >= 0))),
  CONSTRAINT `energy_readings_chk_9` CHECK ((((`reading_source` = _utf8mb4'INSTALLATION') and (`installation_id` is not null)) or ((`reading_source` = _utf8mb4'MEMBER_METER') and (`installation_id` is null) and (`generation_kwh` = 0))))
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `energy_readings`
--

LOCK TABLES `energy_readings` WRITE;
/*!40000 ALTER TABLE `energy_readings` DISABLE KEYS */;
INSERT INTO `energy_readings` VALUES (1,1,1,1,'INSTALLATION','2026-11-01','2026-11-30',500.00,300.00,NULL,NULL,NULL,'REJECTED','2026-12-17 13:49:48','2026-12-17 16:47:07'),(2,2,2,1,'INSTALLATION','2026-11-01','2026-11-30',400.00,350.00,NULL,NULL,NULL,'PENDING','2026-12-17 13:49:48','2026-12-17 13:49:48'),(3,3,NULL,1,'MEMBER_METER','2026-11-01','2026-11-30',0.00,200.00,NULL,NULL,NULL,'APPROVED','2026-12-17 13:49:48','2026-12-17 17:36:26'),(6,1,1,1,'INSTALLATION','2026-12-01','2026-12-31',500.00,300.00,100.00,200.00,300.00,'APPROVED','2026-12-17 16:18:57','2026-12-17 18:00:48'),(7,1,1,1,'INSTALLATION','2026-12-01','2026-12-17',450.00,250.00,50.00,250.00,200.00,'APPROVED','2026-12-17 20:20:19','2026-12-17 20:22:27'),(8,1,1,1,'INSTALLATION','2026-12-15','2026-12-16',100.00,60.00,10.00,50.00,50.00,'APPROVED','2026-12-17 21:11:27','2026-12-17 21:13:59');
/*!40000 ALTER TABLE `energy_readings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `energy_requests`
--

DROP TABLE IF EXISTS `energy_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `energy_requests` (
  `request_id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `community_id` bigint NOT NULL,
  `requested_kwh` decimal(10,2) NOT NULL,
  `price_per_kwh` decimal(10,2) DEFAULT NULL,
  `request_date` date NOT NULL,
  `required_until` date DEFAULT NULL,
  `status` varchar(30) DEFAULT 'PENDING',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`request_id`),
  KEY `user_id` (`user_id`),
  KEY `community_id` (`community_id`),
  CONSTRAINT `energy_requests_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`),
  CONSTRAINT `energy_requests_ibfk_2` FOREIGN KEY (`community_id`) REFERENCES `communities` (`community_id`),
  CONSTRAINT `energy_requests_chk_1` CHECK ((`requested_kwh` > 0)),
  CONSTRAINT `energy_requests_chk_2` CHECK (((`price_per_kwh` is null) or (`price_per_kwh` > 0))),
  CONSTRAINT `energy_requests_chk_3` CHECK (((`required_until` is null) or (`required_until` >= `request_date`))),
  CONSTRAINT `energy_requests_chk_4` CHECK ((`status` in (_utf8mb4'PENDING',_utf8mb4'APPROVED',_utf8mb4'REJECTED',_utf8mb4'ALLOCATED',_utf8mb4'CANCELLED')))
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `energy_requests`
--

LOCK TABLES `energy_requests` WRITE;
/*!40000 ALTER TABLE `energy_requests` DISABLE KEYS */;
INSERT INTO `energy_requests` VALUES (1,3,1,100.00,4.50,'2026-12-18','2026-12-31','PENDING','2026-12-17 18:43:45','2026-12-17 18:43:45');
/*!40000 ALTER TABLE `energy_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `installations`
--

DROP TABLE IF EXISTS `installations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `installations` (
  `installation_id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `community_id` bigint NOT NULL,
  `installation_name` varchar(150) NOT NULL,
  `installation_type` varchar(50) DEFAULT NULL,
  `capacity_kw` decimal(10,2) NOT NULL,
  `location` varchar(255) DEFAULT NULL,
  `commissioning_date` date DEFAULT NULL,
  `installation_status` varchar(20) DEFAULT 'ACTIVE',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`installation_id`),
  KEY `user_id` (`user_id`),
  KEY `community_id` (`community_id`),
  CONSTRAINT `installations_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`),
  CONSTRAINT `installations_ibfk_2` FOREIGN KEY (`community_id`) REFERENCES `communities` (`community_id`),
  CONSTRAINT `installations_chk_1` CHECK ((`capacity_kw` > 0))
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `installations`
--

LOCK TABLES `installations` WRITE;
/*!40000 ALTER TABLE `installations` DISABLE KEYS */;
INSERT INTO `installations` VALUES (1,1,1,'Sahitya Rooftop Solar','ROOFTOP',5.00,'Vijayawada','2026-12-01',NULL,'2026-12-17 13:49:48'),(2,2,1,'Ravi Rooftop Solar','ROOFTOP',4.00,NULL,NULL,'ACTIVE','2026-12-17 13:49:48'),(3,1,1,'Sahitya Rooftop Solar','ROOFTOP',5.00,'Vijayawada','2026-12-01','ACTIVE','2026-12-17 15:53:29');
/*!40000 ALTER TABLE `installations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `notification_id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `title` varchar(150) NOT NULL,
  `message` text NOT NULL,
  `notification_type` varchar(50) DEFAULT NULL,
  `is_read` tinyint(1) DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`notification_id`),
  KEY `user_id` (`user_id`),
  CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `reading_reviews`
--

DROP TABLE IF EXISTS `reading_reviews`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `reading_reviews` (
  `review_id` bigint NOT NULL AUTO_INCREMENT,
  `reading_id` bigint NOT NULL,
  `coordinator_id` bigint NOT NULL,
  `review_status` varchar(20) NOT NULL,
  `review_comments` text,
  `reviewed_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`review_id`),
  KEY `reading_id` (`reading_id`),
  KEY `coordinator_id` (`coordinator_id`),
  CONSTRAINT `reading_reviews_ibfk_1` FOREIGN KEY (`reading_id`) REFERENCES `energy_readings` (`reading_id`),
  CONSTRAINT `reading_reviews_ibfk_2` FOREIGN KEY (`coordinator_id`) REFERENCES `users` (`user_id`),
  CONSTRAINT `reading_reviews_chk_1` CHECK ((`review_status` in (_utf8mb4'APPROVED',_utf8mb4'REJECTED')))
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reading_reviews`
--

LOCK TABLES `reading_reviews` WRITE;
/*!40000 ALTER TABLE `reading_reviews` DISABLE KEYS */;
INSERT INTO `reading_reviews` VALUES (1,6,1,'APPROVED','Energy reading verified successfully.','2026-12-17 21:08:24'),(2,8,1,'APPROVED','Energy reading verified successfully.','2026-12-17 21:13:59');
/*!40000 ALTER TABLE `reading_reviews` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `user_id` bigint NOT NULL AUTO_INCREMENT,
  `full_name` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `phone_number` varchar(15) DEFAULT NULL,
  `role` varchar(30) NOT NULL,
  `account_status` varchar(20) DEFAULT 'ACTIVE',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `email` (`email`),
  CONSTRAINT `users_chk_1` CHECK ((`role` in (_utf8mb4'PROSUMER',_utf8mb4'MEMBER',_utf8mb4'COORDINATOR')))
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Arjun Kumar','arjun@gmail.com','sample_hash_1',NULL,'PROSUMER','ACTIVE','2026-12-17 13:49:48','2026-12-17 13:49:48'),(2,'Ravi Kumar','ravi@gmail.com','sample_hash_2',NULL,'PROSUMER','ACTIVE','2026-12-17 13:49:48','2026-12-17 13:49:48'),(3,'Priya Sharma','priya@gmail.com','sample_hash_3',NULL,'MEMBER','ACTIVE','2026-12-17 13:49:48','2026-12-17 13:49:48'),(4,'Admin Coordinator','admin@sunshare.com','sample_hash_4',NULL,'COORDINATOR','ACTIVE','2026-12-17 13:49:48','2026-12-17 13:49:48'),(5,'Sahitya','sahitya@gmail.com','$2a$10$HDJuuIhwvEWU4IZQzOXDp.A2QVwnI5Wf3zxRGjg7hv7tI0kY6jVD.','9876543210','PROSUMER','ACTIVE','2026-12-17 15:33:49','2026-12-17 15:33:49'),(7,'Sahitya','sahitya57@gmail.com','$2a$10$Le371ovr04mA1ECsc8o06eOnRlX3TTZrPgd7voB28ijH49JGH.Ana','9876543210','PROSUMER','ACTIVE','2026-12-17 15:35:26','2026-12-17 15:35:26');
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

-- Dump completed on 2026-12-17 23:21:09
