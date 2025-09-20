-- かけダスv2 - テストデータ
-- Created: 2025-09-10

-- 管理者アカウント
INSERT OR IGNORE INTO users (email, password_hash, role, status, subscription_status) VALUES 
  ('admin@kakedasu.com', '$2b$10$example_admin_hash', 'admin', 'approved', 'active');

-- 企業アカウント
INSERT OR IGNORE INTO users (email, password_hash, role, status, subscription_status) VALUES 
  ('company1@example.com', '$2b$10$example_company_hash', 'company', 'approved', 'active'),
  ('company2@example.com', '$2b$10$example_company_hash', 'company', 'approved', 'active');

-- ワーカーアカウント（有効なサブスクリプション）
INSERT OR IGNORE INTO users (email, password_hash, role, status, subscription_status, stripe_customer_id) VALUES 
  ('worker1@example.com', '$2b$10$example_worker_hash', 'worker', 'approved', 'active', 'cus_example1'),
  ('worker2@example.com', '$2b$10$example_worker_hash', 'worker', 'approved', 'active', 'cus_example2'),
  ('worker3@example.com', '$2b$10$example_worker_hash', 'worker', 'pending', 'inactive', NULL);

-- 法人ワーカーアカウント
INSERT OR IGNORE INTO users (email, password_hash, role, status, subscription_status) VALUES 
  ('corp_worker1@example.com', '$2b$10$example_corp_hash', 'corporate_worker', 'approved', 'active'),
  ('corp_worker2@example.com', '$2b$10$example_corp_hash', 'corporate_worker', 'approved', 'active');

-- 企業プロフィール
INSERT OR IGNORE INTO company_profiles (user_id, company_name, company_type, contact_person, phone, address, business_hours, company_description, license_verified, worker_limit) VALUES 
  (2, 'ドコモショップ渋谷店', 'docomo', '田中太郎', '03-1234-5678', '東京都渋谷区渋谷1-1-1', '10:00-20:00', 'ドコモショップの直営店です', TRUE, 10),
  (3, 'auショップ新宿店', 'au', '佐藤花子', '03-2345-6789', '東京都新宿区新宿2-2-2', '10:00-19:00', 'auショップのフランチャイズ店です', TRUE, 8);

-- ワーカープロフィール
INSERT OR IGNORE INTO worker_profiles (user_id, full_name, phone, experience_years, skills, self_introduction, available_areas, hourly_rate, identity_verified, company_id) VALUES 
  (4, '山田一郎', '090-1111-2222', 3, '["接客", "機種変更", "料金プラン説明"]', '携帯ショップで3年の経験があります。', '["渋谷区", "新宿区", "港区"]', 1800, TRUE, 1),
  (5, '鈴木美咲', '090-3333-4444', 5, '["接客", "機種変更", "料金プラン説明", "法人営業"]', '法人営業の経験もある熟練スタッフです。', '["新宿区", "千代田区", "中央区"]', 2000, TRUE, 2),
  (6, '高橋健太', '090-5555-6666', 1, '["接客", "基本操作説明"]', '新人ですが頑張ります！', '["渋谷区", "世田谷区"]', 1500, FALSE, NULL);

-- 法人ワーカープロフィール
INSERT OR IGNORE INTO corporate_worker_profiles (user_id, full_name, phone, position, company_id, management_scope, permissions) VALUES 
  (7, '企業管理者A', '03-1111-2222', 'マネージャー', 1, '["attendance_approval", "worker_management", "job_posting"]', '["approve_attendance", "manage_workers", "create_jobs"]'),
  (8, '企業管理者B', '03-3333-4444', 'スーパーバイザー', 2, '["attendance_approval", "worker_management"]', '["approve_attendance", "manage_workers"]');

-- サブスクリプション契約
INSERT OR IGNORE INTO subscriptions (user_id, subscription_type, stripe_subscription_id, status, current_period_start, current_period_end, worker_count, monthly_fee) VALUES 
  (4, 'worker', 'sub_example1', 'active', date('now', '-15 days'), date('now', '+15 days'), 1, 2980),
  (5, 'worker', 'sub_example2', 'active', date('now', '-10 days'), date('now', '+20 days'), 1, 2980),
  (7, 'corporate_worker', 'sub_corp1', 'active', date('now', '-5 days'), date('now', '+25 days'), 5, 4980);

-- テスト求人
INSERT OR IGNORE INTO jobs (company_id, title, description, work_date, start_time, end_time, hourly_rate, location, required_skills, max_workers, status, created_by) VALUES 
  (1, '平日接客スタッフ募集', 'ドコモショップでの接客業務をお願いします。', date('now', '+3 days'), '10:00', '18:00', 1800, '東京都渋谷区渋谷1-1-1', '["接客", "機種変更"]', 2, 'open', 2),
  (2, '土日祝日スタッフ募集', 'auショップでの土日祝日対応スタッフを募集します。', date('now', '+5 days'), '10:00', '19:00', 2000, '東京都新宿区新宿2-2-2', '["接客", "料金プラン説明"]', 1, 'open', 3),
  (1, '繁忙期対応スタッフ', '年末年始の繁忙期対応をお願いします。', date('now', '+10 days'), '09:00', '20:00', 2200, '東京都渋谷区渋谷1-1-1', '["接客", "機種変更", "法人営業"]', 3, 'open', 7);

-- テスト応募
INSERT OR IGNORE INTO job_applications (job_id, worker_id, status, application_message, applied_at) VALUES 
  (1, 1, 'accepted', 'よろしくお願いします！', datetime('now', '-2 days')),
  (2, 2, 'applied', '土日祝日の勤務希望です。', datetime('now', '-1 day')),
  (3, 1, 'applied', '繁忙期対応の経験があります。', datetime('now', '-4 hours'));

-- テスト勤怠記録
INSERT OR IGNORE INTO attendance_records (job_application_id, worker_id, company_id, work_date, clock_in_time, clock_out_time, break_duration, total_hours, hourly_rate, total_amount, status, worker_notes, submitted_at) VALUES 
  (1, 1, 1, date('now', '-1 day'), datetime('now', '-1 day', '10:00'), datetime('now', '-1 day', '18:00'), 60, 7.0, 1800, 12600, 'submitted', '順調に業務を完了しました。', datetime('now', '-1 day', '18:30')),
  (1, 1, 1, date('now', '-2 days'), datetime('now', '-2 day', '10:00'), datetime('now', '-2 day', '17:45'), 45, 7.25, 1800, 13050, 'approved', '時間通りに業務完了', datetime('now', '-2 day', '18:00'));

-- テスト通知
INSERT OR IGNORE INTO notifications (user_id, type, title, message, read_status, email_sent, related_id, related_type) VALUES 
  (4, 'job_offer', '新しい求人のお知らせ', 'ドコモショップ渋谷店から新しい求人が投稿されました。', FALSE, TRUE, 1, 'jobs'),
  (2, 'attendance_approval', '勤怠承認待ち', '山田一郎さんの勤怠記録の承認をお待ちしています。', FALSE, TRUE, 1, 'attendance_records'),
  (4, 'payment', 'お支払い完了', '月額会費のお支払いが完了しました。', TRUE, TRUE, NULL, NULL);