// src/seo/schemas.js
// Structured data builders for pages whose content comes from the database.
// Only facts we actually have — no ratings or reviews (Google penalises self-awarded stars).
import { SITE_URL, absoluteUrl } from './site.js';

const CLINIC_REF = { '@id': SITE_URL + '/#clinic' };

/** Doctors page: one Person per active doctor, each working for the clinic. */
export function doctorsJsonLd(doctors, photoFor) {
  if (!doctors?.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Vaidyas at Shree Mrikula Ji Ayurvedic Clinic',
    itemListElement: doctors.map((d, i) => {
      const photo = photoFor?.(d);
      const specialties = Array.isArray(d.specialties) ? d.specialties.filter(Boolean) : [];
      return {
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'Person',
          '@id': `${SITE_URL}/doctors#${d.id}`,
          name: d.name,
          jobTitle: d.tag ? `${d.tag}, Ayurvedic Vaidya` : 'Ayurvedic Vaidya',
          description: d.bio || undefined,
          image: photo ? absoluteUrl(photo) : undefined,
          knowsAbout: [d.specialty, ...specialties].filter(Boolean),
          worksFor: CLINIC_REF,
          url: `${SITE_URL}/doctors`,
        },
      };
    }),
  };
}

/** Products page: one Product per active product, sold by the clinic in INR. */
export function productsJsonLd(products, imageFor) {
  if (!products?.length) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Ayurvedic products from Shree Mrikula Ji Ayurvedic Clinic',
    itemListElement: products
      .filter((p) => p && p.name && Number(p.price) > 0)
      .map((p, i) => {
        const img = imageFor?.(p);
        return {
          '@type': 'ListItem',
          position: i + 1,
          item: {
            '@type': 'Product',
            '@id': `${SITE_URL}/products#${p.id}`,
            name: p.name,
            description: p.description || p.headline || undefined,
            category: p.category || undefined,
            image: img ? absoluteUrl(img) : absoluteUrl('/images/og/products.jpg'),
            brand: { '@type': 'Brand', name: 'Shree Mrikula Ji' },
            offers: {
              '@type': 'Offer',
              price: Number(p.price).toFixed(2),
              priceCurrency: 'INR',
              availability: Number(p.stock) > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
              url: `${SITE_URL}/products`,
              seller: CLINIC_REF,
            },
          },
        };
      }),
  };
}
