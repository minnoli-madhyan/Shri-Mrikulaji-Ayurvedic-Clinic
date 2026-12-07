// Photo for a doctor row: the database `avatar_url` when set, otherwise the
// ?v=2 busts browser caches after the photos were replaced (images are cached for 30 days); bump when photos change.
// clinic photo shipped with the site (matched by name).
const LOCAL_PHOTOS = [
  ['rajendra',   '/images/doctors/Rajendra_singh.webp?v=2'],
  ['lalitendra', '/images/doctors/Lalitendra_Singh.webp?v=2'],
  ['mridul',     '/images/doctors/Mridul_Sengar.webp?v=2'],
];

export const doctorPhoto = (doc) => {
  if (doc?.avatar_url) return doc.avatar_url;
  const name = String(doc?.name || '').toLowerCase();
  return LOCAL_PHOTOS.find(([key]) => name.includes(key))?.[1] || null;
};

// srcset for the clinic's own photos (240w copies live in /images/doctors/sm/); null for uploaded avatars.
export const doctorSrcSet = (doc) => {
  const src = doctorPhoto(doc);
  if (!src || !src.startsWith('/images/doctors/')) return undefined;
  return `${src.replace('/images/doctors/', '/images/doctors/sm/')} 240w, ${src} 720w`;
};
