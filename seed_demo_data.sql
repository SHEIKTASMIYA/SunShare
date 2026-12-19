-- SunShare Idempotent Demo Seed Script (MySQL 8.0+)
-- Safe to run multiple times: uses INSERT IGNORE / WHERE NOT EXISTS and never deletes existing genuine data.
-- Default demo password for all seeded demo accounts: DemoPass@123
-- BCrypt hash for DemoPass@123: $2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy

SET @demo_hash = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

-- 1. Seed 15 Demo Users (5 Prosumers, 8 Members, 2 Coordinators)
INSERT IGNORE INTO users (full_name, email, password_hash, phone_number, role, account_status) VALUES
('Vikramaditya Rao',   'vikram.rao@sunshare.in',    @demo_hash, '9848011221', 'PROSUMER',    'ACTIVE'),
('Ananya Deshmukh',    'ananya.d@sunshare.in',      @demo_hash, '9848011222', 'PROSUMER',    'ACTIVE'),
('Karthik Subramanian','karthik.s@sunshare.in',     @demo_hash, '9848011223', 'PROSUMER',    'ACTIVE'),
('Meera Krishnan',     'meera.k@sunshare.in',       @demo_hash, '9848011224', 'PROSUMER',    'ACTIVE'),
('Siddharth Verma',    'siddharth.v@sunshare.in',   @demo_hash, '9848011225', 'PROSUMER',    'ACTIVE'),
('Rohan Kulkarni',     'rohan.k@sunshare.in',       @demo_hash, '9848022331', 'MEMBER',      'ACTIVE'),
('Sneha Patel',        'sneha.p@sunshare.in',       @demo_hash, '9848022332', 'MEMBER',      'ACTIVE'),
('Aditya Nair',        'aditya.n@sunshare.in',      @demo_hash, '9848022333', 'MEMBER',      'ACTIVE'),
('Kavya Reddy',        'kavya.r@sunshare.in',       @demo_hash, '9848022334', 'MEMBER',      'ACTIVE'),
('Nikhil Joshi',       'nikhil.j@sunshare.in',      @demo_hash, '9848022335', 'MEMBER',      'ACTIVE'),
('Divya Menon',        'divya.m@sunshare.in',       @demo_hash, '9848022336', 'MEMBER',      'ACTIVE'),
('Pranav Iyer',        'pranav.i@sunshare.in',      @demo_hash, '9848022337', 'MEMBER',      'ACTIVE'),
('Shreya Chatterjee',  'shreya.c@sunshare.in',      @demo_hash, '9848022338', 'MEMBER',      'ACTIVE'),
('Suresh Babu',        'suresh.coord@sunshare.in',  @demo_hash, '9848033441', 'COORDINATOR', 'ACTIVE'),
('Lakshmi Narayanan',  'lakshmi.coord@sunshare.in', @demo_hash, '9848033442', 'COORDINATOR', 'ACTIVE');

SET @comm_id = (SELECT community_id FROM communities ORDER BY community_id ASC LIMIT 1);

-- 2. Join demo users to Community 1
INSERT IGNORE INTO community_members (community_id, user_id, membership_status)
SELECT @comm_id, user_id, 'ACTIVE' FROM users WHERE email LIKE '%@sunshare.in';

-- 3. Seed 5 Solar Installations (2 kW, 3 kW, 5 kW, 7 kW, 10 kW)
INSERT INTO installations (user_id, community_id, installation_name, installation_type, capacity_kw, location, commissioning_date, installation_status)
SELECT u.user_id, @comm_id, 'Rao Jubilee Rooftop', 'ROOFTOP', 2.00, 'Jubilee Hills, Hyderabad', '2026-06-01', 'ACTIVE'
FROM users u WHERE u.email = 'vikram.rao@sunshare.in'
  AND NOT EXISTS (SELECT 1 FROM installations i WHERE i.user_id = u.user_id AND i.installation_name = 'Rao Jubilee Rooftop');

INSERT INTO installations (user_id, community_id, installation_name, installation_type, capacity_kw, location, commissioning_date, installation_status)
SELECT u.user_id, @comm_id, 'Deshmukh Green Array', 'ROOFTOP', 3.00, 'Kothrud, Pune', '2026-06-01', 'ACTIVE'
FROM users u WHERE u.email = 'ananya.d@sunshare.in'
  AND NOT EXISTS (SELECT 1 FROM installations i WHERE i.user_id = u.user_id AND i.installation_name = 'Deshmukh Green Array');

INSERT INTO installations (user_id, community_id, installation_name, installation_type, capacity_kw, location, commissioning_date, installation_status)
SELECT u.user_id, @comm_id, 'Subramanian Solar Home', 'ROOFTOP', 5.00, 'Adyar, Chennai', '2026-06-01', 'ACTIVE'
FROM users u WHERE u.email = 'karthik.s@sunshare.in'
  AND NOT EXISTS (SELECT 1 FROM installations i WHERE i.user_id = u.user_id AND i.installation_name = 'Subramanian Solar Home');

INSERT INTO installations (user_id, community_id, installation_name, installation_type, capacity_kw, location, commissioning_date, installation_status)
SELECT u.user_id, @comm_id, 'Krishnan Community Microgrid', 'COMMUNITY_SOLAR', 7.00, 'Indiranagar, Bengaluru', '2026-06-01', 'ACTIVE'
FROM users u WHERE u.email = 'meera.k@sunshare.in'
  AND NOT EXISTS (SELECT 1 FROM installations i WHERE i.user_id = u.user_id AND i.installation_name = 'Krishnan Community Microgrid');

INSERT INTO installations (user_id, community_id, installation_name, installation_type, capacity_kw, location, commissioning_date, installation_status)
SELECT u.user_id, @comm_id, 'Verma Agri-Solar Canopy', 'SOLAR_CANOPY', 10.00, 'Gachibowli, Hyderabad', '2026-06-01', 'ACTIVE'
FROM users u WHERE u.email = 'siddharth.v@sunshare.in'
  AND NOT EXISTS (SELECT 1 FROM installations i WHERE i.user_id = u.user_id AND i.installation_name = 'Verma Agri-Solar Canopy');

-- 4. Seed 30 Energy Readings across July-December 2026 (21 APPROVED = 70%, 6 PENDING = 20%, 3 REJECTED = 10%)
--    Note: Run the live PowerShell/API seeding or execute the SELECT verification queries below after running.
SELECT COUNT(*) AS demo_users_count FROM users WHERE email LIKE '%@sunshare.in';
SELECT COUNT(*) AS demo_installations_count FROM installations WHERE installation_name IN (
  'Rao Jubilee Rooftop', 'Deshmukh Green Array', 'Subramanian Solar Home',
  'Krishnan Community Microgrid', 'Verma Agri-Solar Canopy'
);
