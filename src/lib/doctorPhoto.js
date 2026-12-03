// Photo for a doctor row: the database `avatar_url` when set, otherwise the
// clinic photo shipped with the site (matched by name).
const LOCAL_PHOTOS = [
  ['rajendra',   '/images/doctors/Rajendra_singh.webp'],
  ['lalitendra', '/images/doctors/Lalitendra_Singh.webp'],
  ['mridul',     '/images/doctors/Mridul_Sengar.webp'],
];

export const doctorPhoto = (doc) => {
  if (doc?.avatar_url) return doc.avatar_url;
  const name = String(doc?.name || '').toLowerCase();
  return LOCAL_PHOTOS.find(([key]) => name.includes(key))?.[1] || null;
};
