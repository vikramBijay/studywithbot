import { MetadataRoute } from 'next'
 
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Lantern Village',
    short_name: 'Lantern',
    description: 'A virtual study village for deep focus and productivity',
    start_url: '/',
    display: 'standalone',
    background_color: '#0a0a1a',
    theme_color: '#0a0a1a',
    icons: [
      {
        src: '/aarav.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/aarav.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  }
}
