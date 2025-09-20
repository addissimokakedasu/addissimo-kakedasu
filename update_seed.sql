-- テスト用パスワード（password123）のハッシュを生成
-- 簡易ハッシュ: SHA-256(password123 + salt)
UPDATE users SET password_hash = 'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f' WHERE email = 'admin@kakedasu.com';
UPDATE users SET password_hash = 'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f' WHERE email = 'company1@example.com';
UPDATE users SET password_hash = 'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f' WHERE email = 'company2@example.com';
UPDATE users SET password_hash = 'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f' WHERE email = 'worker1@example.com';
UPDATE users SET password_hash = 'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f' WHERE email = 'worker2@example.com';
UPDATE users SET password_hash = 'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f' WHERE email = 'worker3@example.com';
UPDATE users SET password_hash = 'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f' WHERE email = 'corp_worker1@example.com';
UPDATE users SET password_hash = 'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f' WHERE email = 'corp_worker2@example.com';