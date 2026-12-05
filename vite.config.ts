/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// base를 상대 경로로 두어 GitHub Pages(하위 경로)와 Vercel(루트) 어디서든 그대로 동작합니다.
export default defineConfig({
  base: './',
  // 그림 문자를 토스페이스 그림으로 바꿔 그리는 화면 만들기 함수(src/tfjsx)를 씁니다.
  plugins: [react({ jsxImportSource: 'tf-jsx' }), tailwindcss()],
  resolve: { alias: { 'tf-jsx': fileURLToPath(new URL('./src/tfjsx', import.meta.url)) } },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
