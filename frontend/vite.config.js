import {execFileSync, spawn} from 'node:child_process'
import {mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {defineConfig} from 'vite'

const backend = 'http://127.0.0.1:8080'
const proxy = {
  '/ws': {target:backend, ws:true},
  '/api': backend,
  '/healthz': backend
}

// Own the actual Go process so that closing or restarting Vite releases its port.
function localBackend(){
  return {
    name: 'quy-xa-go',
    apply: 'serve',
    configureServer(server){
      const dir = mkdtempSync(join(tmpdir(), 'quy-xa-'))
      const binary = join(dir, process.platform === 'win32' ? 'server.exe' : 'server')
      const options = {cwd:'../backend', stdio:'inherit'}
      const cleanup = () => rmSync(dir, {recursive:true, force:true})
      try {
        execFileSync('go', ['build', '-buildvcs=false', '-o', binary, '.'], options)
      } catch (error) {
        cleanup()
        throw error
      }
      const child = spawn(binary, [], options)
      const stop = () => child.kill()
      server.httpServer.once('close', stop)
      process.once('exit', stop)
      child.once('close', code => {
        process.off('exit', stop)
        cleanup()
        if (code && !child.killed) {
          server.config.logger.error('Máy chủ Go đã dừng. Hãy kiểm tra cổng 8080.')
          process.exitCode = code
          server.close()
        }
      })
    }
  }
}

// Vite inlines images, fonts and audio. Embed the remaining JS and CSS so a
// file:// page never needs a module loader request or a network connection.
function offlinePage(){
  return {
    name: 'quy-xa-offline',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle){
        const files = Object.values(bundle)
        const js = files.find(f => f.type === 'chunk' && f.isEntry)
        const css = files.find(f => f.fileName.endsWith('.css'))
        const html = bundle['index.html']
        if (!js || !css || !html || files.length !== 3) this.error('Bản ngoại tuyến còn tài nguyên ngoài HTML.')
        const licenses = ['three','@fontsource/barlow-condensed','@fontsource/be-vietnam-pro']
          .map(pkg => readFileSync(join('node_modules', pkg, 'LICENSE'), 'utf8')).join('\n')
        const script = js.code.replace(/<\/script/gi, '<\\/script')
        const page = html.source
          .replace(/<script type="module" [^>]+><\/script>/, '')
          .replace(/<link rel="stylesheet" [^>]+>/, () => '<style>' + css.source + '</style>')
          .replace('</body>', () => '<script type="module">' + script + '</script>\n<!--\n' + licenses + '\n-->\n</body>')
        for (const file of files) delete bundle[file.fileName]
        this.emitFile({type:'asset', fileName:'Quy-Xa.html', source:page})
      }
    }
  }
}

export default defineConfig(({mode}) => {
  const offline = mode === 'standalone'
  return {
    base: './',
    plugins: [mode === 'full' && localBackend(), offline && offlinePage()],
    build: {
      outDir: process.env.QX_OUT_DIR || 'dist',
      ...(offline ? {
        emptyOutDir:false, cssCodeSplit:false, assetsInlineLimit:Infinity,
        rollupOptions:{output:{inlineDynamicImports:true}}
      } : {
        rollupOptions:{output:{manualChunks(id){
          if(id.endsWith('/three/build/three.core.js')) return 'three-core'
        }}}
      })
    },
    optimizeDeps: {entries:['index.html']},
    server: {host:process.env.QX_HOST || '0.0.0.0', proxy},
    preview: {proxy}
  }
})
