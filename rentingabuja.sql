-- =========================================
-- REAL ESTATE + SERVICES SUPER APP DATABASE
-- =========================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";

-- =====================
-- USERS
-- =====================
CREATE TABLE IF NOT EXISTS users (
  id bigint(20) unsigned NOT NULL auto_increment,
  full_name varchar(255) NOT NULL default '',
  first_name varchar(100) NOT NULL default '',
  last_name varchar(100) NOT NULL default '',
  email varchar(255) NOT NULL default '',
  phone varchar(20) NOT NULL default '',
  password varchar(255) NOT NULL default '',
  role varchar(50) NOT NULL default 'buyer',
  profile_image varchar(500) NOT NULL default '',
  is_verified tinyint(1) NOT NULL default '0',
  verification_level varchar(50) NOT NULL default 'none',
  nin varchar(50) NOT NULL default '',
  cac_number varchar(50) NOT NULL default '',
  face_verified tinyint(1) NOT NULL default '0',
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  email (email),
  KEY  role (role),
  KEY  phone (phone),
  KEY  verification_status (is_verified, verification_level),
  KEY  is_deleted (is_deleted)
) ENGINE=InnoDB;

-- Alter table to ensure first_name and last_name are added if the table already existed
ALTER TABLE users ADD COLUMN IF NOT EXISTS first_name varchar(100) NOT NULL default '' AFTER full_name;
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_name varchar(100) NOT NULL default '' AFTER first_name;

CREATE TABLE IF NOT EXISTS user_bank_accounts (
  id bigint(20) unsigned NOT NULL auto_increment,
  user_id bigint(20) unsigned NOT NULL default '0',
  bank_name varchar(255) NOT NULL default '',
  account_number varchar(50) NOT NULL default '',
  account_name varchar(255) NOT NULL default '',
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  user_id (user_id),
  KEY  is_deleted (is_deleted)
) ENGINE=InnoDB;

-- =====================
-- PROPERTIES
-- =====================
CREATE TABLE IF NOT EXISTS properties (
  id bigint(20) unsigned NOT NULL auto_increment,
  user_id bigint(20) unsigned NOT NULL default '0',
  title varchar(255) NOT NULL default '',
  description text,
  type varchar(50) NOT NULL default 'apartment',
  purpose varchar(50) NOT NULL default 'rent',
  price decimal(15,2) NOT NULL default '0.00',
  state varchar(100) NOT NULL default '',
  city varchar(100) NOT NULL default '',
  area varchar(100) NOT NULL default '',
  address text,
  image_url varchar(500) NOT NULL default '',
  bedrooms int(11) NOT NULL default '0',
  bathrooms int(11) NOT NULL default '0',
  toilets int(11) NOT NULL default '0',
  latitude decimal(10,8) default null,
  longitude decimal(11,8) default null,
  is_verified tinyint(1) NOT NULL default '0',
  is_featured tinyint(1) NOT NULL default '0',
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  user_id (user_id),
  KEY  location_search (state, city, area),
  KEY  purpose_type_price (purpose, type, price),
  KEY  price (price),
  KEY  is_verified (is_verified),
  KEY  is_featured (is_featured),
  KEY  is_deleted (is_deleted),
  KEY  created_at (created_at)
) ENGINE=InnoDB;

-- Alter table to ensure image_url is added if the table already existed
ALTER TABLE properties ADD COLUMN IF NOT EXISTS image_url varchar(500) NOT NULL default '' AFTER address;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS bedrooms int(11) NOT NULL default '0' AFTER image_url;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS bathrooms int(11) NOT NULL default '0' AFTER bedrooms;
ALTER TABLE properties ADD COLUMN IF NOT EXISTS toilets int(11) NOT NULL default '0' AFTER bathrooms;

CREATE TABLE IF NOT EXISTS property_features (
  id bigint(20) unsigned NOT NULL auto_increment,
  property_id bigint(20) unsigned NOT NULL default '0',
  feature varchar(100) NOT NULL default '',
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  property_id (property_id),
  KEY  feature_name (feature),
  KEY  is_deleted (is_deleted)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS property_images (
  id bigint(20) unsigned NOT NULL auto_increment,
  property_id bigint(20) unsigned NOT NULL default '0',
  image_url varchar(500) NOT NULL default '',
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  property_id (property_id),
  KEY  is_deleted (is_deleted)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS property_videos (
  id bigint(20) unsigned NOT NULL auto_increment,
  property_id bigint(20) unsigned NOT NULL default '0',
  video_url varchar(500) NOT NULL default '',
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  property_id (property_id),
  KEY  is_deleted (is_deleted)
) ENGINE=InnoDB;

-- =====================
-- SERVICE MARKETPLACE
-- =====================
CREATE TABLE IF NOT EXISTS service_categories (
  id bigint(20) unsigned NOT NULL auto_increment,
  name varchar(255) NOT NULL default '',
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  name (name),
  KEY  is_deleted (is_deleted)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS services (
  id bigint(20) unsigned NOT NULL auto_increment,
  user_id bigint(20) unsigned NOT NULL default '0',
  category_id bigint(20) unsigned default null,
  title varchar(255) NOT NULL default '',
  description text,
  price_range varchar(100) NOT NULL default '',
  location varchar(255) NOT NULL default '',
  image_url varchar(500) NOT NULL default '',
  is_verified tinyint(1) NOT NULL default '0',
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  user_id (user_id),
  KEY  category_id (category_id),
  KEY  location_category (location, category_id),
  KEY  is_verified (is_verified),
  KEY  is_deleted (is_deleted),
  KEY  created_at (created_at)
) ENGINE=InnoDB;

-- Alter table to ensure image_url is added if the table already existed
ALTER TABLE services ADD COLUMN IF NOT EXISTS image_url varchar(500) NOT NULL default '' AFTER location;

-- =====================
-- BOOKINGS
-- =====================
CREATE TABLE IF NOT EXISTS service_bookings (
  id bigint(20) unsigned NOT NULL auto_increment,
  user_id bigint(20) unsigned NOT NULL default '0',
  service_id bigint(20) unsigned NOT NULL default '0',
  booking_date datetime NOT NULL default '0000-00-00 00:00:00',
  status varchar(50) NOT NULL default 'pending',
  total_amount decimal(10,2) NOT NULL default '0.00',
  commission decimal(10,2) NOT NULL default '0.00',
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  user_id (user_id),
  KEY  service_id (service_id),
  KEY  booking_status (status, booking_date),
  KEY  is_deleted (is_deleted),
  KEY  created_at (created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS inspection_bookings (
  id bigint(20) unsigned NOT NULL auto_increment,
  user_id bigint(20) unsigned NOT NULL default '0',
  total_properties int(11) NOT NULL default '0',
  total_amount decimal(10,2) NOT NULL default '0.00',
  commission decimal(10,2) NOT NULL default '0.00',
  status varchar(50) NOT NULL default 'pending',
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  user_id (user_id),
  KEY  status (status),
  KEY  is_deleted (is_deleted),
  KEY  created_at (created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS inspection_properties (
  id bigint(20) unsigned NOT NULL auto_increment,
  inspection_id bigint(20) unsigned NOT NULL default '0',
  property_id bigint(20) unsigned NOT NULL default '0',
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  inspection_id (inspection_id),
  KEY  property_id (property_id),
  KEY  is_deleted (is_deleted)
) ENGINE=InnoDB;

-- =====================
-- CHAT SYSTEM
-- =====================
CREATE TABLE IF NOT EXISTS conversations (
  id bigint(20) unsigned NOT NULL auto_increment,
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  is_deleted (is_deleted),
  KEY  created_at (created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS conversation_participants (
  id bigint(20) unsigned NOT NULL auto_increment,
  conversation_id bigint(20) unsigned NOT NULL default '0',
  user_id bigint(20) unsigned NOT NULL default '0',
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  conversation_id (conversation_id),
  KEY  user_id (user_id),
  KEY  conversation_user (conversation_id, user_id),
  KEY  is_deleted (is_deleted)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS messages (
  id bigint(20) unsigned NOT NULL auto_increment,
  conversation_id bigint(20) unsigned NOT NULL default '0',
  sender_id bigint(20) unsigned NOT NULL default '0',
  message text,
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  conversation_id (conversation_id),
  KEY  sender_id (sender_id),
  KEY  chat_flow (conversation_id, created_at),
  KEY  is_deleted (is_deleted)
) ENGINE=InnoDB;

-- =====================
-- REVIEWS
-- =====================
CREATE TABLE IF NOT EXISTS reviews (
  id bigint(20) unsigned NOT NULL auto_increment,
  reviewer_id bigint(20) unsigned NOT NULL default '0',
  target_user_id bigint(20) unsigned NOT NULL default '0',
  rating int(11) NOT NULL default '0',
  comment text,
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  reviewer_id (reviewer_id),
  KEY  target_user_id (target_user_id),
  KEY  rating (rating),
  KEY  is_deleted (is_deleted)
) ENGINE=InnoDB;

-- =====================
-- NOTIFICATIONS
-- =====================
CREATE TABLE IF NOT EXISTS notifications (
  id bigint(20) unsigned NOT NULL auto_increment,
  user_id bigint(20) unsigned NOT NULL default '0',
  title varchar(255) NOT NULL default '',
  message text,
  type varchar(100) NOT NULL default '',
  is_read tinyint(1) NOT NULL default '0',
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  user_id (user_id),
  KEY  user_unread (user_id, is_read),
  KEY  is_deleted (is_deleted),
  KEY  created_at (created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS saved_searches (
  id bigint(20) unsigned NOT NULL auto_increment,
  user_id bigint(20) unsigned NOT NULL default '0',
  property_id bigint(20) unsigned default null,
  service_id bigint(20) unsigned default null,
  location varchar(255) NOT NULL default '',
  min_price decimal(10,2) default null,
  max_price decimal(10,2) default null,
  property_type varchar(100) NOT NULL default '',
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  user_id (user_id),
  KEY  property_id (property_id),
  KEY  service_id (service_id),
  KEY  is_deleted (is_deleted)
) ENGINE=InnoDB;

-- =====================
-- PAYMENTS & WALLET
-- =====================
CREATE TABLE IF NOT EXISTS wallets (
  id bigint(20) unsigned NOT NULL auto_increment,
  user_id bigint(20) unsigned NOT NULL default '0',
  balance decimal(15,2) NOT NULL default '0.00',
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  user_id (user_id),
  KEY  is_deleted (is_deleted)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS transactions (
  id bigint(20) unsigned NOT NULL auto_increment,
  wallet_id bigint(20) unsigned NOT NULL default '0',
  amount decimal(10,2) NOT NULL default '0.00',
  type varchar(50) NOT NULL default 'credit',
  description text,
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  wallet_id (wallet_id),
  KEY  transaction_type (type),
  KEY  is_deleted (is_deleted),
  KEY  created_at (created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS payments (
  id bigint(20) unsigned NOT NULL auto_increment,
  user_id bigint(20) unsigned NOT NULL default '0',
  amount decimal(10,2) NOT NULL default '0.00',
  type varchar(50) NOT NULL default 'service',
  status varchar(50) NOT NULL default 'pending',
  reference varchar(255) NOT NULL default '',
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  user_id (user_id),
  KEY  payment_reference (reference),
  KEY  payment_status (status),
  KEY  is_deleted (is_deleted),
  KEY  created_at (created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS withdrawals (
  id bigint(20) unsigned NOT NULL auto_increment,
  user_id bigint(20) unsigned NOT NULL default '0',
  amount decimal(10,2) NOT NULL default '0.00',
  status varchar(50) NOT NULL default 'pending',
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  user_id (user_id),
  KEY  withdrawal_status (status),
  KEY  is_deleted (is_deleted),
  KEY  created_at (created_at)
) ENGINE=InnoDB;

-- =====================
-- BOOST & SUBSCRIPTIONS
-- =====================
CREATE TABLE IF NOT EXISTS listing_boosts (
  id bigint(20) unsigned NOT NULL auto_increment,
  property_id bigint(20) unsigned NOT NULL default '0',
  type varchar(50) NOT NULL default 'featured',
  start_date datetime NOT NULL default '0000-00-00 00:00:00',
  end_date datetime NOT NULL default '0000-00-00 00:00:00',
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  property_id (property_id),
  KEY  boost_dates (start_date, end_date),
  KEY  is_deleted (is_deleted)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS subscriptions (
  id bigint(20) unsigned NOT NULL auto_increment,
  user_id bigint(20) unsigned NOT NULL default '0',
  plan varchar(100) NOT NULL default '',
  price decimal(10,2) NOT NULL default '0.00',
  start_date datetime NOT NULL default '0000-00-00 00:00:00',
  end_date datetime NOT NULL default '0000-00-00 00:00:00',
  status varchar(50) NOT NULL default 'active',
  created_at datetime NOT NULL default '0000-00-00 00:00:00',
  created_by bigint(20) unsigned default null,
  updated_at datetime NOT NULL default '0000-00-00 00:00:00',
  updated_by bigint(20) unsigned default null,
  is_deleted tinyint(1) NOT NULL default '0',
  deleted_at datetime default null,
  deleted_by bigint(20) unsigned default null,
  PRIMARY KEY  (id),
  KEY  user_id (user_id),
  KEY  sub_dates (start_date, end_date),
  KEY  sub_status (status),
  KEY  is_deleted (is_deleted)
) ENGINE=InnoDB;
