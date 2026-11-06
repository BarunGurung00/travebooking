// app/robots.ts
import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  const baseUrl = 'https://myhimalayantrip.com'

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/api/',
        '/profile/',
        '/wishlist/',
        '/login/',
        '/signup/',
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  }
}