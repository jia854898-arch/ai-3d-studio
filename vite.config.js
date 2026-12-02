import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
    plugins: [react()],
    build: {
        rollupOptions: {
            output: {
                manualChunks: {
                    three: ['three', '@react-three/fiber', '@react-three/drei'],
                    react: ['react', 'react-dom', 'framer-motion'],
                    ui: ['lucide-react', 'clsx', 'tailwind-merge'],
                },
            },
        },
    },
    server: {
        port: 5174,
        host: true,
        proxy: {
            '/api/ark': {
                target: 'http://localhost:3001',
                changeOrigin: true,
            }
        }
    }
});
