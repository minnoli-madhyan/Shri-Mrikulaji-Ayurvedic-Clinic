// src/pages/Blogs.jsx
// ─────────────────────────────────────────────────────────────
// Public Blog Listing Page
// - Fetches visible blogs from Supabase
// - Bilingual rendering via react-i18next
// - Responsive grid layout (theme D2: PageHeader + bordered cards)
// ─────────────────────────────────────────────────────────────

import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BookOpen, Calendar } from 'lucide-react';
import LoadError from '../components/LoadError';
import PageHeader from '../components/PageHeader';
import { useBlogs } from '../hooks/useBlogs';
import { getImageUrl } from '../lib/blogStorage';

// Fallback placeholder image (inline SVG data-url)
const PLACEHOLDER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='340' viewBox='0 0 600 340'%3E%3Crect fill='%23f1f5f9' width='600' height='340'/%3E%3Ctext fill='%23cbd5e1' font-family='sans-serif' font-size='24' x='50%25' y='50%25' text-anchor='middle' dy='.3em'%3ENo Image%3C/text%3E%3C/svg%3E";

const BlogCard = ({ blog, lang }) => {
  const isHi     = lang === 'hi';
  const title    = (isHi ? blog.title_hi    : blog.title)    || blog.title    || '';
  const subhead  = (isHi ? blog.subheading_hi : blog.subheading) || blog.subheading || '';
  const summary  = (isHi ? blog.summary_hi  : blog.summary)  || blog.summary  || '';
  const imgUrl   = getImageUrl(blog.image_path) || PLACEHOLDER;

  const date = blog.created_at
    ? new Date(blog.created_at).toLocaleDateString(isHi ? 'hi-IN' : 'en-IN', {
        day: 'numeric', month: 'long', year: 'numeric',
      })
    : '';

  return (
    <Link
      to={`/blogs/${blog.slug}`}
      className="group d2-card overflow-hidden flex flex-col h-full hover:bg-haldi-light transition-colors focus-visible:outline focus-visible:outline-4 focus-visible:outline-haldi"
    >
      {/* Image */}
      <div className="relative h-48 overflow-hidden bg-white border-b-2 border-ink">
        <img
          src={imgUrl}
          alt={title}
          className="w-full h-full object-cover"
          onError={e => { e.target.src = PLACEHOLDER; }}
          loading="lazy"
        />
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 p-5">
        {date && (
          <div className="flex items-center gap-1.5 text-sm d2-muted mb-2">
            <Calendar size={14} aria-hidden="true" />
            <span>{date}</span>
          </div>
        )}
        <h2
          className="font-bold text-ink text-xl leading-snug mb-1.5 line-clamp-2"
          lang={isHi ? 'hi' : 'en'}
        >
          {title}
        </h2>
        {subhead && (
          <p
            className="text-emerald-700 text-base font-bold mb-2 line-clamp-1"
            lang={isHi ? 'hi' : 'en'}
          >
            {subhead}
          </p>
        )}
        {summary && (
          <p
            className="d2-muted text-base leading-relaxed line-clamp-3 flex-1"
            lang={isHi ? 'hi' : 'en'}
          >
            {summary}
          </p>
        )}
        <div className="mt-4 inline-flex items-center gap-1.5 text-ink text-base font-bold underline underline-offset-4 decoration-2 decoration-haldi">
          <BookOpen size={16} aria-hidden="true" />
          <span>{isHi ? 'पूरा पढ़ें' : 'Read More'}</span>
        </div>
      </div>
    </Link>
  );
};

const Blogs = () => {
  const { i18n, t } = useTranslation();
  const lang        = i18n.language?.split('-')[0] || 'en';
  const { blogs, loading, error } = useBlogs();

  return (
    <div className="min-h-screen bg-paper text-ink">

      <div lang={lang}>
        <PageHeader
          badge={lang === 'hi' ? 'स्वास्थ्य लेख' : 'Health Articles'}
          title={lang === 'hi' ? 'हमारा ब्लॉग' : 'Our Blog'}
          subtitle={lang === 'hi'
            ? 'आयुर्वेद, खान-पान और रोज़ की दिनचर्या पर हमारे क्लिनिक से लेख'
            : 'Articles from our clinic on Ayurveda, diet and daily routine'}
        />
      </div>

      {/* Content */}
      <div className="d2-x d2-section">

        {/* Loading */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map(n => (
              <div key={n} className="d2-card overflow-hidden animate-pulse" aria-hidden="true">
                <div className="h-48 bg-ink/10 border-b-2 border-ink" />
                <div className="p-5 space-y-3">
                  <div className="h-3 bg-ink/10 rounded w-1/3" />
                  <div className="h-5 bg-ink/10 rounded" />
                  <div className="h-4 bg-ink/10 rounded w-4/5" />
                  <div className="h-4 bg-ink/10 rounded" />
                  <div className="h-4 bg-ink/10 rounded w-3/4" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <LoadError error={error} />
        )}

        {/* Empty state */}
        {!loading && !error && blogs.length === 0 && (
          <div className="py-12 px-5 rounded-xl border-2 border-dashed border-ink/40 bg-white">
            <BookOpen size={40} className="mb-4 text-emerald-700" aria-hidden="true" />
            <p className="text-ink text-xl font-bold">
              {lang === 'hi' ? 'अभी कोई लेख नहीं है।' : 'No articles yet.'}
            </p>
            <p className="d2-muted text-base mt-1">
              {lang === 'hi' ? 'नए लेख जल्द ही जोड़े जाएँगे।' : 'New articles will be added soon.'}
            </p>
          </div>
        )}

        {/* Blog grid */}
        {!loading && !error && blogs.length > 0 && (
          <>
            <p className="d2-kicker mb-5">
              {blogs.length} {lang === 'hi' ? 'लेख' : 'article'}{blogs.length !== 1 ? (lang === 'hi' ? '' : 's') : ''}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {blogs.map(blog => (
                <BlogCard key={blog.id} blog={blog} lang={lang} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Blogs;
