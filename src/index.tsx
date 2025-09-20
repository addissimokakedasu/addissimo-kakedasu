import { Hono } from 'hono'
import { renderer } from './renderer'
import { serveStatic } from 'hono/cloudflare-workers'
import { sign, verify } from 'hono/utils/jwt/jwt'
import { setCookie, getCookie } from 'hono/cookie'

type Bindings = {
  DB: D1Database;
}

const app = new Hono<{ Bindings: Bindings }>()

app.use(renderer)

// 静的ファイル配信
app.use('/static/*', serveStatic({ root: './public' }))

// JWT秘密鍵（本番環境では環境変数を使用）
const JWT_SECRET = 'kakedasu-v2-secret-key-change-in-production'

// データベース初期化（テーブル作成は既にマイグレーションで実行済み）
async function initDatabase(db: D1Database) {
  // 既存のマイグレーションで作成済みのため、ここでは何もしない
  return true
}

// パスワードハッシュ化（簡易版）
async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder()
  const data = encoder.encode(password + 'salt')
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

// パスワード検証
async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const hashedInput = await hashPassword(password)
  return hashedInput === hash
}

// JWT認証ミドルウェア
async function authenticate(c: any, requiredRole?: string) {
  const token = getCookie(c, 'auth_token')
  if (!token) return null

  try {
    const payload = await verify(token, JWT_SECRET)
    const user = await c.env.DB.prepare('SELECT * FROM users WHERE id = ? AND status = ?')
      .bind(payload.userId, 'approved').first()
    
    if (!user) return null
    if (requiredRole && user.role !== requiredRole) return null
    
    return user
  } catch {
    return null
  }
}

// ============================================================================
// ホームページ & 認証関連ルート
// ============================================================================

app.get('/', (c) => {
  return c.render(
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-indigo-900 to-purple-900">
      {/* ナビゲーションヘッダー */}
      <nav className="bg-white shadow-lg px-4 py-4 relative z-50">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
              <i className="fas fa-briefcase text-white text-lg"></i>
            </div>
            <span className="text-gray-900 text-2xl font-bold">かけダスv2</span>
          </div>
          <div className="hidden md:flex space-x-6">
            <a href="#features" className="text-gray-600 hover:text-indigo-600 transition-colors font-medium">機能</a>
            <a href="#pricing" className="text-gray-600 hover:text-indigo-600 transition-colors font-medium">料金</a>
            <a href="#contact" className="text-gray-600 hover:text-indigo-600 transition-colors font-medium">お問い合わせ</a>
          </div>
          <div className="flex space-x-3">
            <a href="/login" className="text-gray-600 hover:text-indigo-600 px-4 py-2 transition-colors font-medium">ログイン</a>
            <a href="/register" className="bg-gradient-to-r from-orange-500 to-red-500 text-white px-6 py-2 rounded-full hover:from-orange-600 hover:to-red-600 transition-all duration-300 transform hover:scale-105 shadow-lg font-medium">
              無料登録
            </a>
          </div>
        </div>
      </nav>

      {/* ヒーローセクション */}
      <section className="relative min-h-screen flex items-center justify-center px-4 overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-indigo-600/20 animate-pulse"></div>
        </div>
        
        <div className="relative z-10 max-w-6xl mx-auto text-center">
          <div className="mb-8 mt-8">
            <h1 className="text-4xl md:text-6xl font-extrabold text-white mb-6 leading-tight">
              携帯ショップの
              <span className="bg-gradient-to-r from-orange-400 to-red-400 bg-clip-text text-transparent block">
                人材管理を革新
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-gray-300 max-w-4xl mx-auto leading-relaxed">
              勤怠管理から報酬計算まで。法人ワーカー管理、サブスクリプション決済、<br />
              完全な権限管理で携帯ショップ業界の働き方を変える統合プラットフォーム。
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-12">
            <a href="/register" className="group bg-gradient-to-r from-orange-500 to-red-500 text-white px-8 py-4 rounded-full text-lg font-semibold hover:from-orange-600 hover:to-red-600 transition-all duration-300 transform hover:scale-105 shadow-2xl hover:shadow-orange-500/30 flex items-center space-x-2 w-full sm:w-auto justify-center">
              <span>今すぐ無料で始める</span>
              <i className="fas fa-arrow-right group-hover:translate-x-1 transition-transform"></i>
            </a>
            <a href="/demo" className="border-2 border-gray-300 text-white px-8 py-4 rounded-full text-lg font-semibold hover:bg-white hover:text-gray-900 transition-all duration-300 flex items-center space-x-2 w-full sm:w-auto justify-center">
              <i className="fas fa-play"></i>
              <span>デモを見る</span>
            </a>
          </div>
        </div>
      </section>

      {/* 機能セクション */}
      <section id="features" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">4つのアカウント種別で完全管理</h2>
            <p className="text-xl text-gray-600">役割に応じた最適な機能を提供</p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {/* ワーカーカード */}
            <div className="group bg-white p-8 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 border-l-4 border-blue-500">
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-blue-600 rounded-2xl flex items-center justify-center mb-6 mx-auto group-hover:scale-110 transition-transform">
                  <i className="fas fa-user text-white text-2xl"></i>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-4">個人ワーカー</h3>
                <p className="text-gray-600 mb-6 text-sm leading-relaxed">
                  勤怠入力、案件応募、報酬確認。サブスクリプション契約で安定したお仕事環境を提供。
                </p>
                <div className="space-y-2 text-xs text-gray-500 mb-6">
                  <div className="flex items-center justify-center space-x-1">
                    <i className="fas fa-check-circle text-green-500"></i>
                    <span>勤怠管理</span>
                  </div>
                  <div className="flex items-center justify-center space-x-1">
                    <i className="fas fa-check-circle text-green-500"></i>
                    <span>案件応募</span>
                  </div>
                  <div className="flex items-center justify-center space-x-1">
                    <i className="fas fa-check-circle text-green-500"></i>
                    <span>報酬確認</span>
                  </div>
                </div>
                <a href="/register?type=worker" className="inline-block bg-blue-500 text-white px-5 py-2 rounded-full font-semibold hover:bg-blue-600 transition-colors text-sm">
                  ワーカー登録
                </a>
              </div>
            </div>
            
            {/* 法人ワーカーカード */}
            <div className="group bg-white p-8 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 border-l-4 border-indigo-500">
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-2xl flex items-center justify-center mb-6 mx-auto group-hover:scale-110 transition-transform">
                  <i className="fas fa-users text-white text-2xl"></i>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-4">法人ワーカー</h3>
                <p className="text-gray-600 mb-6 text-sm leading-relaxed">
                  所属ワーカー管理、勤怠承認、企業内の業務管理。人数に応じた変動課金制。
                </p>
                <div className="space-y-2 text-xs text-gray-500 mb-6">
                  <div className="flex items-center justify-center space-x-1">
                    <i className="fas fa-check-circle text-green-500"></i>
                    <span>ワーカー管理</span>
                  </div>
                  <div className="flex items-center justify-center space-x-1">
                    <i className="fas fa-check-circle text-green-500"></i>
                    <span>勤怠承認</span>
                  </div>
                  <div className="flex items-center justify-center space-x-1">
                    <i className="fas fa-check-circle text-green-500"></i>
                    <span>案件管理</span>
                  </div>
                </div>
                <a href="/register?type=corporate_worker" className="inline-block bg-indigo-500 text-white px-5 py-2 rounded-full font-semibold hover:bg-indigo-600 transition-colors text-sm">
                  法人ワーカー登録
                </a>
              </div>
            </div>
            
            {/* 企業カード */}
            <div className="group bg-white p-8 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 border-l-4 border-green-500">
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-r from-green-500 to-green-600 rounded-2xl flex items-center justify-center mb-6 mx-auto group-hover:scale-110 transition-transform">
                  <i className="fas fa-building text-white text-2xl"></i>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-4">企業</h3>
                <p className="text-gray-600 mb-6 text-sm leading-relaxed">
                  求人投稿、応募管理、勤怠承認。料金不要でワーカーとのマッチングが可能。
                </p>
                <div className="space-y-2 text-xs text-gray-500 mb-6">
                  <div className="flex items-center justify-center space-x-1">
                    <i className="fas fa-check-circle text-green-500"></i>
                    <span>求人投稿</span>
                  </div>
                  <div className="flex items-center justify-center space-x-1">
                    <i className="fas fa-check-circle text-green-500"></i>
                    <span>応募管理</span>
                  </div>
                  <div className="flex items-center justify-center space-x-1">
                    <i className="fas fa-check-circle text-green-500"></i>
                    <span>勤怠承認</span>
                  </div>
                </div>
                <a href="/register?type=company" className="inline-block bg-green-500 text-white px-5 py-2 rounded-full font-semibold hover:bg-green-600 transition-colors text-sm">
                  企業登録
                </a>
              </div>
            </div>
            
            {/* 運営管理者カード */}
            <div className="group bg-white p-8 rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:-translate-y-2 border-l-4 border-purple-500">
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-purple-600 rounded-2xl flex items-center justify-center mb-6 mx-auto group-hover:scale-110 transition-transform">
                  <i className="fas fa-shield-alt text-white text-2xl"></i>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-4">運営管理</h3>
                <p className="text-gray-600 mb-6 text-sm leading-relaxed">
                  監査、例外処理、トラブル対応。システム全体の品質と安全性を監督。
                </p>
                <div className="space-y-2 text-xs text-gray-500 mb-6">
                  <div className="flex items-center justify-center space-x-1">
                    <i className="fas fa-check-circle text-green-500"></i>
                    <span>システム監査</span>
                  </div>
                  <div className="flex items-center justify-center space-x-1">
                    <i className="fas fa-check-circle text-green-500"></i>
                    <span>例外処理</span>
                  </div>
                  <div className="flex items-center justify-center space-x-1">
                    <i className="fas fa-check-circle text-green-500"></i>
                    <span>最終承認</span>
                  </div>
                </div>
                <a href="/admin/login" className="inline-block bg-purple-500 text-white px-5 py-2 rounded-full font-semibold hover:bg-purple-600 transition-colors text-sm">
                  管理ログイン
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 料金セクション */}
      <section id="pricing" className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">透明性のある料金体系</h2>
            <p className="text-xl text-gray-600">サブスクリプション型で安心の定額制</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {/* 個人ワーカー料金 */}
            <div className="bg-white rounded-2xl shadow-lg p-8 border-2 border-transparent hover:border-blue-500 transition-colors">
              <div className="text-center">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">個人ワーカー</h3>
                <div className="text-4xl font-bold text-blue-600 mb-4">
                  ¥2,980
                  <span className="text-lg text-gray-500 font-normal">/月</span>
                </div>
                <p className="text-gray-600 mb-6">すべての基本機能が利用可能</p>
                <ul className="text-left space-y-3 mb-8">
                  <li className="flex items-center">
                    <i className="fas fa-check text-blue-500 mr-3"></i>
                    <span>勤怠管理・入力</span>
                  </li>
                  <li className="flex items-center">
                    <i className="fas fa-check text-blue-500 mr-3"></i>
                    <span>案件検索・応募</span>
                  </li>
                  <li className="flex items-center">
                    <i className="fas fa-check text-blue-500 mr-3"></i>
                    <span>報酬自動計算</span>
                  </li>
                  <li className="flex items-center">
                    <i className="fas fa-check text-blue-500 mr-3"></i>
                    <span>メール通知</span>
                  </li>
                </ul>
                <a href="/register?type=worker" className="w-full bg-blue-500 text-white py-3 rounded-full font-semibold hover:bg-blue-600 transition-colors inline-block text-center">
                  今すぐ開始
                </a>
              </div>
            </div>
            
            {/* 法人ワーカー料金 */}
            <div className="bg-white rounded-2xl shadow-xl p-8 border-2 border-indigo-500 transform scale-105">
              <div className="text-center">
                <div className="bg-indigo-500 text-white text-sm font-bold py-1 px-4 rounded-full inline-block mb-4">
                  おすすめ
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">法人ワーカー</h3>
                <div className="text-4xl font-bold text-indigo-600 mb-4">
                  ¥4,980
                  <span className="text-lg text-gray-500 font-normal">/月</span>
                </div>
                <p className="text-gray-600 mb-6">5名まで管理可能（追加は¥500/名）</p>
                <ul className="text-left space-y-3 mb-8">
                  <li className="flex items-center">
                    <i className="fas fa-check text-indigo-500 mr-3"></i>
                    <span>ワーカー全機能</span>
                  </li>
                  <li className="flex items-center">
                    <i className="fas fa-check text-indigo-500 mr-3"></i>
                    <span>勤怠承認・差戻し</span>
                  </li>
                  <li className="flex items-center">
                    <i className="fas fa-check text-indigo-500 mr-3"></i>
                    <span>所属ワーカー管理</span>
                  </li>
                  <li className="flex items-center">
                    <i className="fas fa-check text-indigo-500 mr-3"></i>
                    <span>案件投稿・管理</span>
                  </li>
                </ul>
                <a href="/register?type=corporate_worker" className="w-full bg-indigo-500 text-white py-3 rounded-full font-semibold hover:bg-indigo-600 transition-colors inline-block text-center">
                  今すぐ開始
                </a>
              </div>
            </div>
            
            {/* 企業料金 */}
            <div className="bg-white rounded-2xl shadow-lg p-8 border-2 border-transparent hover:border-green-500 transition-colors">
              <div className="text-center">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">企業</h3>
                <div className="text-4xl font-bold text-green-600 mb-4">
                  ¥0
                  <span className="text-lg text-gray-500 font-normal">/月</span>
                </div>
                <p className="text-gray-600 mb-6">基本機能は完全無料</p>
                <ul className="text-left space-y-3 mb-8">
                  <li className="flex items-center">
                    <i className="fas fa-check text-green-500 mr-3"></i>
                    <span>求人投稿・管理</span>
                  </li>
                  <li className="flex items-center">
                    <i className="fas fa-check text-green-500 mr-3"></i>
                    <span>応募者管理</span>
                  </li>
                  <li className="flex items-center">
                    <i className="fas fa-check text-green-500 mr-3"></i>
                    <span>勤怠承認</span>
                  </li>
                  <li className="flex items-center">
                    <i className="fas fa-check text-green-500 mr-3"></i>
                    <span>メール通知</span>
                  </li>
                </ul>
                <a href="/register?type=company" className="w-full bg-green-500 text-white py-3 rounded-full font-semibold hover:bg-green-600 transition-colors inline-block text-center">
                  無料で開始
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
      
      <script src="https://cdn.tailwindcss.com"></script>
      <script src="https://kit.fontawesome.com/your-kit-id.js" crossorigin="anonymous"></script>
    </div>
  )
})

// ログインページ
app.get('/login', (c) => {
  return c.render(
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
            <i className="fas fa-briefcase text-white text-xl"></i>
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900">
          かけダスv2にログイン
        </h2>
        <p className="mt-2 text-center text-sm text-gray-600">
          または{' '}
          <a href="/register" className="font-medium text-indigo-600 hover:text-indigo-500">
            新規アカウントを作成
          </a>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
          <form id="loginForm" className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                メールアドレス
              </label>
              <div className="mt-1">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  placeholder="your@example.com"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                パスワード
              </label>
              <div className="mt-1">
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  className="appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
                />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-900">
                  ログイン状態を保持する
                </label>
              </div>

              <div className="text-sm">
                <a href="#" className="font-medium text-indigo-600 hover:text-indigo-500">
                  パスワードを忘れた場合
                </a>
              </div>
            </div>

            <div>
              <button
                type="submit"
                className="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                ログイン
              </button>
            </div>
            
            <div id="loginMessage" className="text-center text-sm hidden"></div>
          </form>
        </div>
      </div>
      
      <script src="https://cdn.tailwindcss.com"></script>
      <script src="https://kit.fontawesome.com/your-kit-id.js" crossorigin="anonymous"></script>
      <script dangerouslySetInnerHTML={{
        __html: `
          document.getElementById('loginForm').addEventListener('submit', async function(e) {
            e.preventDefault();
            const formData = new FormData(this);
            const messageDiv = document.getElementById('loginMessage');
            
            try {
              const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  email: formData.get('email'),
                  password: formData.get('password')
                })
              });
              
              const result = await response.json();
              
              if (response.ok) {
                messageDiv.className = 'text-center text-sm text-green-600';
                messageDiv.textContent = 'ログイン成功！リダイレクトしています...';
                messageDiv.classList.remove('hidden');
                setTimeout(() => {
                  window.location.href = '/dashboard';
                }, 1000);
              } else {
                messageDiv.className = 'text-center text-sm text-red-600';
                messageDiv.textContent = result.error || 'ログインに失敗しました';
                messageDiv.classList.remove('hidden');
              }
            } catch (error) {
              messageDiv.className = 'text-center text-sm text-red-600';
              messageDiv.textContent = 'エラーが発生しました';
              messageDiv.classList.remove('hidden');
            }
          });
        `
      }} />
    </div>
  )
})

// ============================================================================
// API ルート
// ============================================================================

// ログインAPI
app.post('/api/auth/login', async (c) => {
  const { email, password } = await c.req.json()
  
  if (!email || !password) {
    return c.json({ error: 'メールアドレスとパスワードを入力してください' }, 400)
  }
  
  try {
    const user = await c.env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first()
    
    if (!user || !await verifyPassword(password, user.password_hash)) {
      return c.json({ error: 'メールアドレスまたはパスワードが正しくありません' }, 401)
    }
    
    if (user.status !== 'approved') {
      return c.json({ error: 'アカウントが承認されていません。管理者にお問い合わせください。' }, 403)
    }
    
    // JWTトークン生成
    const token = await sign(
      { 
        userId: user.id, 
        email: user.email, 
        role: user.role,
        exp: Math.floor(Date.now() / 1000) + (24 * 60 * 60) // 24時間
      },
      JWT_SECRET
    )
    
    setCookie(c, 'auth_token', token, {
      maxAge: 24 * 60 * 60,
      httpOnly: true,
      secure: true,
      sameSite: 'Strict'
    })
    
    return c.json({ 
      success: true, 
      user: { 
        id: user.id, 
        email: user.email, 
        role: user.role 
      } 
    })
  } catch (error) {
    console.error('Login error:', error)
    return c.json({ error: 'サーバーエラーが発生しました' }, 500)
  }
})

// ダッシュボード
app.get('/dashboard', async (c) => {
  const user = await authenticate(c)
  if (!user) {
    return c.redirect('/login')
  }

  return c.render(
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                <i className="fas fa-briefcase text-white text-sm"></i>
              </div>
              <h1 className="text-xl font-semibold text-gray-900">かけダスv2</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-700">{user.email}</span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                {user.role === 'worker' && 'ワーカー'}
                {user.role === 'corporate_worker' && '法人ワーカー'}
                {user.role === 'company' && '企業'}
                {user.role === 'admin' && '管理者'}
              </span>
              <button id="logoutBtn" className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 text-sm">
                ログアウト
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="text-center py-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              ダッシュボード
            </h2>
            <p className="text-lg text-gray-600 mb-8">
              {user.role === 'worker' && 'ワーカー向けダッシュボード - 勤怠管理、案件応募、報酬確認'}
              {user.role === 'corporate_worker' && '法人ワーカー向けダッシュボード - 所属ワーカー管理、勤怠承認、案件管理'}
              {user.role === 'company' && '企業向けダッシュボード - 求人投稿、応募管理、勤怠承認'}
              {user.role === 'admin' && '管理者向けダッシュボード - システム監査、例外処理、最終承認'}
            </p>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-lg shadow">
                <div className="text-2xl font-bold text-blue-600 mb-2">勤怠管理</div>
                <p className="text-gray-600">勤怠の入力・承認・確認</p>
                <a href="/attendance" className="mt-4 inline-block bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600">
                  勤怠画面へ
                </a>
              </div>
              
              <div className="bg-white p-6 rounded-lg shadow">
                <div className="text-2xl font-bold text-green-600 mb-2">案件管理</div>
                <p className="text-gray-600">求人・応募・マッチング</p>
                <a href="/jobs" className="mt-4 inline-block bg-green-500 text-white px-4 py-2 rounded hover:bg-green-600">
                  案件画面へ
                </a>
              </div>
              
              <div className="bg-white p-6 rounded-lg shadow">
                <div className="text-2xl font-bold text-purple-600 mb-2">設定</div>
                <p className="text-gray-600">プロフィール・契約管理</p>
                <a href="/profile" className="mt-4 inline-block bg-purple-500 text-white px-4 py-2 rounded hover:bg-purple-600">
                  設定画面へ
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>
      
      <script src="https://cdn.tailwindcss.com"></script>
      <script src="https://kit.fontawesome.com/your-kit-id.js" crossorigin="anonymous"></script>
      <script dangerouslySetInnerHTML={{
        __html: `
          document.getElementById('logoutBtn').addEventListener('click', async function() {
            try {
              const response = await fetch('/api/auth/logout', {
                method: 'POST'
              });
              if (response.ok) {
                window.location.href = '/';
              }
            } catch (error) {
              console.error('Logout error:', error);
            }
          });
        `
      }} />
    </div>
  )
})

// ログアウトAPI
app.post('/api/auth/logout', (c) => {
  setCookie(c, 'auth_token', '', {
    maxAge: 0,
    httpOnly: true,
    secure: true,
    sameSite: 'Strict'
  })
  return c.json({ success: true })
})

export default app