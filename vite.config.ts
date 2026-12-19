import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [{
    name: 'forma-product-preload',
    transformIndexHtml: {
      order: 'post',
      handler(html, {bundle}) {
        if (!bundle) return []
        // Discover the hashed files without requesting the renderer on tool routes.
        const files = Object.values(bundle)
        const scene = files.filter(x => x.type === 'chunk' && ['viewer','three-core','three-webgl'].includes(x.name))
        const planner = files.filter(x => x.type === 'chunk' && ['top','desk-tools'].includes(x.name))
        const titleFont = files.find(x => x.fileName.includes('space-grotesk-latin-wght-normal'))
        const tags: import('vite').HtmlTagDescriptor[] = []
        // Let the title font finish before competing for bandwidth with WebGL.
        // Normal dynamic imports still work if the font fails or arrives later.
        const routes = {'/':scene.map(x=>'/'+x.fileName),'/desk':planner.map(x=>'/'+x.fileName)}
        const preload = "for(const href of ("+JSON.stringify(routes)+"[location.pathname]||[])){const link=document.createElement('link');link.rel='modulepreload';link.href=href;link.fetchPriority='low';document.head.append(link)}"
        if (titleFont) tags.push({tag:'link',attrs:{rel:'preload',as:'font',href:'/'+titleFont.fileName,crossorigin:'anonymous',onload:preload},injectTo:'head'})
        // Keep the small common stylesheet on the first response. Tool styles
        // remain independently cached and load with their routes.
        const css = files.find(x=>x.type==='asset' && /^assets\/index-[\w-]+\.css$/.test(x.fileName))
        if (css?.type==='asset' && typeof css.source==='string'){
          const tag = '<link rel="stylesheet" crossorigin href="/'+css.fileName+'">'
          const styles = css.source
          html = html.replace(tag,()=>'<style>'+styles+'</style>')
        }
        return {html,tags}
      }
    }
  }],
  build: {
    rollupOptions: {
      output: {
        // Cache Three's core and WebGL renderer separately from the app's scene.
        manualChunks(id) {
          if (id.endsWith('/three/build/three.core.js')) return 'three-core'
          if (id.endsWith('/three/build/three.module.js')) return 'three-webgl'
        },
      },
    },
  },
})
