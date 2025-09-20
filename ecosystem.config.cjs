module.exports = {
  apps: [
    {
      name: 'kakedasu-v2',
      script: 'npx',
      args: 'wrangler pages dev dist --d1=kakedasu-v2-production --local --ip 0.0.0.0 --port 3001',
      env: {
        NODE_ENV: 'development',
        PORT: 3001
      },
      watch: false, // Disable PM2 file monitoring (wrangler handles hot reload)
      instances: 1, // Development mode uses only one instance
      exec_mode: 'fork'
    }
  ]
}