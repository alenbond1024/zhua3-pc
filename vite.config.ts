import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // 部署到 UniCloud 子目录时（如 /admin/）取消注释并改为对应路径，且上传时把 dist 内容放到该目录下
  base: './',
  // 开发时监听 0.0.0.0，同局域网设备可通过本机 IP 访问（如 http://192.168.x.x:5173）
  server: {
    host: true,
  },
  build: {
    // 适当提高告警阈值，避免分包后仍出现边缘告警影响信噪比
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return

          // 将 antd 及其生态（rc-*, @rc-component, cssinjs, icon/svg）归并，避免互相交叉导致环依赖
          if (
            id.includes('/antd/') ||
            id.includes('/@ant-design/') ||
            id.includes('/rc-') ||
            id.includes('/@rc-component/') ||
            id.includes('/@emotion/') ||
            id.includes('/stylis/')
          ) {
            return 'vendor-antd'
          }

          if (id.includes('/react-router') || id.includes('/@remix-run/')) return 'vendor-router'
          if (id.includes('/@tanstack/')) return 'vendor-query'
          if (id.includes('/dayjs/')) return 'vendor-dayjs'
          if (id.includes('/react/') || id.includes('/react-dom/') || id.includes('/scheduler/')) {
            return 'vendor-react'
          }

          return 'vendor'
        },
      },
    },
  },
})
