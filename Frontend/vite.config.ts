import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
//import tailwindscss from '@tailwindcss'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
      tailwindcss(),
    react({
      babel: {
        plugins: [['babel-plugin-react-compiler']],
      },
    }),
  ],
})
