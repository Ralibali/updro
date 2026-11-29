declare module 'virtual:updro-editorial-loaders' {
  const loaders: Record<string, () => Promise<{ default: import('./lib/editorialContent').DeepBlock }>>
  export default loaders
}
declare module 'virtual:updro-sitemap-paths' {
  const paths: string[]
  export default paths
}
