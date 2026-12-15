import {defineConfig} from 'vite';
import {svelte} from '@sveltejs/vite-plugin-svelte';
import {VitePWA} from 'vite-plugin-pwa';
export default defineConfig({
  plugins:[svelte(),VitePWA({registerType:'prompt',injectRegister:null,manifest:{name:'DOCU-LENS Document Studio',short_name:'DOCU-LENS',description:'Private document editing on your device',theme_color:'#101b19',background_color:'#101b19',display:'standalone',start_url:'/'},workbox:{globPatterns:['**/*.{html,js,css,svg,png,woff2,ttf,gz}'],maximumFileSizeToCacheInBytes:5*1024*1024,navigateFallback:'/index.html',cleanupOutdatedCaches:true}})],
  server:{host:'0.0.0.0',allowedHosts:true}
});
