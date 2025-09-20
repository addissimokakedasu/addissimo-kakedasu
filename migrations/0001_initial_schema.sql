-- かけダスv2システム - 初期データベーススキーマ
-- 要件定義に基づく4つのアカウント種別対応
-- Created: 2025-09-10

-- ユーザーテーブル（4つのアカウント種別）
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('worker', 'corporate_worker', 'company', 'admin')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'suspended')),
  email_verified BOOLEAN DEFAULT FALSE,
  subscription_status TEXT DEFAULT 'inactive' CHECK (subscription_status IN ('active', 'inactive', 'suspended', 'cancelled')),
  stripe_customer_id TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- ワーカープロフィール（個人ワーカー）
CREATE TABLE IF NOT EXISTS worker_profiles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  phone TEXT,
  birth_date DATE,
  gender TEXT CHECK (gender IN ('male', 'female', 'other', 'prefer_not_to_say')),
  experience_years INTEGER DEFAULT 0,
  skills TEXT, -- JSON形式でスキル情報
  self_introduction TEXT,
  available_areas TEXT, -- JSON形式で対応エリア
  hourly_rate INTEGER, -- 希望時給
  identity_document_url TEXT, -- 本人確認書類
  identity_verified BOOLEAN DEFAULT FALSE,
  company_id INTEGER, -- 所属企業（1企業のみ）
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (company_id) REFERENCES company_profiles(id) ON DELETE SET NULL
);

-- 法人ワーカープロフィール
CREATE TABLE IF NOT EXISTS corporate_worker_profiles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  position TEXT, -- 役職
  company_id INTEGER NOT NULL, -- 所属企業（必須）
  management_scope TEXT, -- JSON形式で管理対象範囲
  permissions TEXT, -- JSON形式で権限設定
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (company_id) REFERENCES company_profiles(id) ON DELETE CASCADE
);

-- 企業プロフィール
CREATE TABLE IF NOT EXISTS company_profiles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL UNIQUE,
  company_name TEXT NOT NULL,
  company_type TEXT, -- 携帯ショップの種類
  contact_person TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT,
  business_hours TEXT,
  company_description TEXT,
  business_license_url TEXT, -- 営業許可証
  license_verified BOOLEAN DEFAULT FALSE,
  worker_limit INTEGER DEFAULT 0, -- 雇用可能ワーカー数上限
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 仕事・案件テーブル
CREATE TABLE IF NOT EXISTS jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  company_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  work_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  hourly_rate INTEGER NOT NULL,
  location TEXT NOT NULL,
  required_skills TEXT, -- JSON形式
  max_workers INTEGER DEFAULT 1,
  current_applicants INTEGER DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'completed', 'cancelled')),
  created_by INTEGER NOT NULL, -- 作成者（企業ユーザーまたは法人ワーカー）
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (company_id) REFERENCES company_profiles(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
);

-- 応募・マッチング管理
CREATE TABLE IF NOT EXISTS job_applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id INTEGER NOT NULL,
  worker_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'applied' CHECK (status IN ('applied', 'accepted', 'rejected', 'completed', 'cancelled')),
  application_message TEXT,
  company_response TEXT,
  applied_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  responded_at DATETIME,
  completed_at DATETIME,
  FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
  FOREIGN KEY (worker_id) REFERENCES worker_profiles(id) ON DELETE CASCADE,
  UNIQUE(job_id, worker_id)
);

-- 勤怠記録テーブル（新機能）
CREATE TABLE IF NOT EXISTS attendance_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_application_id INTEGER NOT NULL,
  worker_id INTEGER NOT NULL,
  company_id INTEGER NOT NULL,
  work_date DATE NOT NULL,
  clock_in_time DATETIME,
  clock_out_time DATETIME,
  break_duration INTEGER DEFAULT 0, -- 休憩時間（分）
  total_hours DECIMAL(4,2), -- 総労働時間
  hourly_rate INTEGER NOT NULL,
  total_amount INTEGER, -- 報酬額（計算値）
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'approved', 'rejected', 'modified')),
  worker_notes TEXT, -- ワーカーのメモ
  approval_notes TEXT, -- 承認者のメモ
  submitted_at DATETIME,
  approved_at DATETIME,
  approved_by INTEGER, -- 承認者ID（企業ユーザーまたは法人ワーカー）
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (job_application_id) REFERENCES job_applications(id) ON DELETE CASCADE,
  FOREIGN KEY (worker_id) REFERENCES worker_profiles(id) ON DELETE CASCADE,
  FOREIGN KEY (company_id) REFERENCES company_profiles(id) ON DELETE CASCADE,
  FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL
);

-- サブスクリプション契約管理
CREATE TABLE IF NOT EXISTS subscriptions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  subscription_type TEXT NOT NULL CHECK (subscription_type IN ('worker', 'corporate_worker')),
  stripe_subscription_id TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'inactive' CHECK (status IN ('active', 'inactive', 'past_due', 'cancelled', 'unpaid')),
  current_period_start DATE,
  current_period_end DATE,
  worker_count INTEGER DEFAULT 1, -- 法人ワーカーの場合、管理対象ワーカー数
  monthly_fee INTEGER NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 通知履歴
CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  type TEXT NOT NULL, -- 'job_offer', 'attendance_approval', 'payment', 'system' etc.
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  read_status BOOLEAN DEFAULT FALSE,
  email_sent BOOLEAN DEFAULT FALSE,
  email_sent_at DATETIME,
  related_id INTEGER, -- 関連するレコードのID（job_id, attendance_id等）
  related_type TEXT, -- 関連するテーブル名
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 監査ログ（運営管理者用）
CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER, -- 操作実行者
  action_type TEXT NOT NULL, -- 'create', 'update', 'delete', 'approve', 'reject'
  target_type TEXT NOT NULL, -- 'user', 'attendance', 'job', 'subscription'
  target_id INTEGER NOT NULL, -- 対象レコードのID
  old_values TEXT, -- JSON形式で変更前の値
  new_values TEXT, -- JSON形式で変更後の値
  ip_address TEXT,
  user_agent TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- インデックス作成
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role_status ON users(role, status);
CREATE INDEX IF NOT EXISTS idx_users_subscription_status ON users(subscription_status);
CREATE INDEX IF NOT EXISTS idx_worker_profiles_user_id ON worker_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_worker_profiles_company_id ON worker_profiles(company_id);
CREATE INDEX IF NOT EXISTS idx_corporate_worker_profiles_user_id ON corporate_worker_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_corporate_worker_profiles_company_id ON corporate_worker_profiles(company_id);
CREATE INDEX IF NOT EXISTS idx_company_profiles_user_id ON company_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_jobs_company_id ON jobs(company_id);
CREATE INDEX IF NOT EXISTS idx_jobs_status_work_date ON jobs(status, work_date);
CREATE INDEX IF NOT EXISTS idx_job_applications_job_id ON job_applications(job_id);
CREATE INDEX IF NOT EXISTS idx_job_applications_worker_id ON job_applications(worker_id);
CREATE INDEX IF NOT EXISTS idx_attendance_records_job_application_id ON attendance_records(job_application_id);
CREATE INDEX IF NOT EXISTS idx_attendance_records_worker_id ON attendance_records(worker_id);
CREATE INDEX IF NOT EXISTS idx_attendance_records_company_id ON attendance_records(company_id);
CREATE INDEX IF NOT EXISTS idx_attendance_records_work_date ON attendance_records(work_date);
CREATE INDEX IF NOT EXISTS idx_attendance_records_status ON attendance_records(status);
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe_id ON subscriptions(stripe_subscription_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read_status ON notifications(read_status);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_target ON audit_logs(target_type, target_id);