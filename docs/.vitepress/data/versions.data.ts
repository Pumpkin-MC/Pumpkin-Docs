import { createContentLoader } from 'vitepress'

export default createContentLoader('en_us/**/*.md', {
  transform(rawData) {
    const versions: Record<string, string> = {}

    for (const page of rawData) {
      let cleanUrl = page.url.replace(/\.html$/, '').replace(/\/$/, '')

      if (cleanUrl.startsWith('/en_us/')) {
        cleanUrl = cleanUrl.replace(/^\/en_us\//, '/')
      } else if (cleanUrl === '/en_us') {
        cleanUrl = '/'
      }

      versions[cleanUrl] = String(page.frontmatter.version || '0')
    }

    return versions
  }
})
