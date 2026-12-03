// src/pages/BlogPost.jsx
// ─────────────────────────────────────────────────────────────
// Individual Blog Post Page
// - Slug-based dynamic routing (/blogs/:slug)
// - Main content on left, sidebar with other blogs on right
// - Bilingual rendering
// - Responsive (sidebar stacks below on mobile)
// - Theme D2: PageHeader title area, readable left-aligned body (max-w-3xl)
// ─────────────────────────────────────────────────────────────

import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Calendar, BookOpen, AlertCircle, Loader2 } from 'lucide-react';
import { useBlog, useBlogs } from '../hooks/useBlogs';
import { getImageUrl } from '../lib/blogStorage';
import PageHeader from '../components/PageHeader';
import { usePageMeta } from '../seo/usePageMeta';
import { absoluteUrl, SITE_NAME } from '../seo/site';

const PLACEHOLDER =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='900' height='500' viewBox='0 0 900 500'%3E%3Crect fill='%23f1f5f9' width='900' height='500'/%3E%3Ctext fill='%23cbd5e1' font-family='sans-serif' font-size='28' x='50%25' y='50%25' text-anchor='middle' dy='.3em'%3ENo Image%3C/text%3E%3C/svg%3E";

// ── Sidebar Card ──────────────────────────────────────────────
const SidebarBlogCard = ({ blog, lang, currentSlug }) => {
  if (blog.slug === currentSlug) return null;
  const isHi  = lang === 'hi';
  const title = (isHi ? blog.title_hi : blog.title) || blog.title || '';
  const imgUrl = getImageUrl(blog.image_path);

  return (
    <Link
      to={`/blogs/${blog.slug}`}
      className="flex items-center gap-3 min-h-[56px] rounded-lg p-2 -mx-2 hover:bg-haldi-light transition-colors"
    >
      <div className="w-16 h-14 rounded-md overflow-hidden bg-white border-2 border-ink/15 shrink-0">
        {imgUrl
          ? <img src={imgUrl} alt="" className="w-full h-full object-cover" onError={e => { e.target.src = PLACEHOLDER; }} />
          : <div className="w-full h-full flex items-center justify-center"><BookOpen size={16} className="text-emerald-700" aria-hidden="true" /></div>
        }
      </div>
      <p
        className="text-base font-bold text-ink line-clamp-2 leading-snug"
        lang={isHi ? 'hi' : 'en'}
      >
        {title}
      </p>
    </Link>
  );
};

// ── Main Component ────────────────────────────────────────────
const BlogPost = () => {
  const { slug }                 = useParams();
  const { t, i18n }              = useTranslation();
  const lang                     = i18n.language?.split('-')[0] || 'en';
  const { blog, loading, error } = useBlog(slug);
  const { blogs: allBlogs }      = useBlogs();

  const isHi = lang === 'hi';

  // Derived bilingual fields
  const title    = blog && ((isHi ? blog.title_hi    : blog.title)    || blog.title    || '');
  const subhead  = blog && ((isHi ? blog.subheading_hi : blog.subheading) || blog.subheading || '');
  const body     = blog && ((isHi ? blog.body_hi     : blog.body)     || blog.body     || '');
  const imgUrl   = blog?.image_path ? getImageUrl(blog.image_path) : null;

  const date = blog?.created_at
    ? new Date(blog.created_at).toLocaleDateString(isHi ? 'hi-IN' : 'en-IN', {
        day: 'numeric', month: 'long', year: 'numeric',
      })
    : '';

  const otherBlogs = allBlogs.filter(b => b.slug !== slug).slice(0, 6);

  // SEO: per-article title, description, social image and Article structured data
  const plain = (s) => (s || '').replace(/<[^>]*>/g, ' ').replace(/[#*_>`~[\]()]/g, ' ').replace(/\s+/g, ' ').trim();
  const metaDesc = blog ? (plain(subhead) || plain(body)).slice(0, 158) : t('blogsPage.meta.description');
  const metaTitle = blog ? `${title} — Shree Mrikula Ji Ayurvedic Clinic` : (loading ? t('blogsPage.meta.title') : `${isHi ? 'लेख नहीं मिला' : 'Article not found'} — Shree Mrikula Ji`);
  usePageMeta({
    title: metaTitle,
    description: metaDesc,
    path: `/blogs/${slug}`,
    image: imgUrl || undefined,
    index: !!blog || loading,
    type: blog ? 'article' : 'website',
    jsonLd: blog ? {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: title.slice(0, 110),
      description: metaDesc,
      image: imgUrl ? [imgUrl] : undefined,
      datePublished: blog.created_at,
      dateModified: blog.updated_at || blog.created_at,
      inLanguage: isHi ? 'hi-IN' : 'en-IN',
      mainEntityOfPage: absoluteUrl(`/blogs/${slug}`),
      author: { '@type': 'Organization', name: SITE_NAME, url: absoluteUrl('/') },
      publisher: { '@id': absoluteUrl('/#clinic') },
    } : null,
  });

  // ── Loading ──────────────────────────────────────────────
  if (loading) {
    return (
      <div className="min-h-screen bg-paper d2-x pt-28 md:pt-40" role="status">
        <div className="flex items-center gap-3">
          <Loader2 size={28} className="text-emerald-700 animate-spin" aria-hidden="true" />
          <p className="d2-muted text-base font-bold">
            {isHi ? 'लोड हो रहा है...' : 'Loading...'}
          </p>
        </div>
      </div>
    );
  }

  // ── Error / Not found ────────────────────────────────────
  if (error || !blog) {
    return (
      <div className="min-h-screen bg-paper d2-x pt-28 md:pt-40 pb-16">
        <div className="d2-card p-6 md:p-8 max-w-xl">
          <AlertCircle size={36} className="text-red-700 mb-4" aria-hidden="true" />
          <h2 className="d2-h2 mb-2">
            {isHi ? 'लेख नहीं मिला' : 'Article Not Found'}
          </h2>
          <p className="d2-muted text-base mb-6">
            {error || (isHi ? 'यह लेख हटा दिया गया है या इसका लिंक बदल गया है।' : 'This article may have been removed or its link has changed.')}
          </p>
          <Link
            to="/blogs"
            className="d2-btn-dark"
          >
            <ArrowLeft size={18} aria-hidden="true" />
            {isHi ? 'सभी लेख पर लौटें' : 'Back to Articles'}
          </Link>
        </div>
      </div>
    );
  }

  // ── Main render ──────────────────────────────────────────
  return (
    <div className="min-h-screen bg-paper text-ink">

      {/* Title area */}
      <div lang={isHi ? 'hi' : 'en'}>
        <PageHeader title={title} subtitle={subhead || undefined}>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link
              to="/blogs"
              className="inline-flex items-center gap-2 min-h-[44px] text-emerald-700 font-bold underline underline-offset-4 hover:text-emerald-900"
            >
              <ArrowLeft size={18} aria-hidden="true" />
              {isHi ? 'सभी लेख' : 'All Articles'}
            </Link>
            {date && (
              <span className="inline-flex items-center gap-1.5 text-base d2-muted">
                <Calendar size={16} aria-hidden="true" />
                {date}
              </span>
            )}
          </div>
        </PageHeader>
      </div>

      <div className="d2-x d2-section">
        <div className="flex flex-col lg:flex-row gap-10 lg:gap-12">

          {/* ── Main Content (readable measure, left aligned) ── */}
          <article className="flex-1 min-w-0 max-w-3xl">

            {/* Hero image */}
            {imgUrl && (
              <div className="w-full h-56 sm:h-72 md:h-96 overflow-hidden bg-white border-2 border-ink rounded-xl mb-8">
                <img
                  src={imgUrl}
                  alt={title}
                  className="w-full h-full object-cover"
                  onError={e => { e.target.src = PLACEHOLDER; }}
                />
              </div>
            )}

            {/* Body */}
            {body ? (
              <div
                className="text-[#2A2721] text-lg leading-[1.8] whitespace-pre-wrap break-words"
                lang={isHi ? 'hi' : 'en'}
                style={isHi ? { fontFamily: "'Noto Sans Devanagari', sans-serif" } : undefined}
              >
                {body}
              </div>
            ) : (
              <p className="d2-muted text-base">
                {isHi ? 'इस लेख का पूरा पाठ अभी जोड़ा नहीं गया है।' : 'The full text of this article has not been added yet.'}
              </p>
            )}
          </article>

          {/* ── Sidebar ──────────────────────────────────── */}
          <aside className="w-full lg:w-80 shrink-0 lg:ml-auto">
            <div className="d2-card p-5 lg:sticky lg:top-28">
              <h2 className="text-ink text-2xl leading-tight mb-4 flex items-center gap-2">
                <BookOpen size={20} className="text-emerald-700" aria-hidden="true" />
                {isHi ? 'अन्य लेख' : 'More Articles'}
              </h2>

              {otherBlogs.length === 0 ? (
                <p className="d2-muted text-base py-2">
                  {isHi ? 'अभी और लेख नहीं हैं।' : 'No other articles yet.'}
                </p>
              ) : (
                <div className="space-y-1">
                  {otherBlogs.map(b => (
                    <SidebarBlogCard
                      key={b.id}
                      blog={b}
                      lang={lang}
                      currentSlug={slug}
                    />
                  ))}
                </div>
              )}

              <div className="mt-5 pt-4 border-t-2 border-ink">
                <Link to="/blogs" className="d2-btn-outline w-full">
                  {isHi ? 'सभी लेख देखें' : 'View All Articles'}
                </Link>
              </div>
            </div>
          </aside>

        </div>
      </div>
    </div>
  );
};

export default BlogPost;
