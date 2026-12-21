import { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Clock, Calendar, ArrowLeft, ArrowRight, Share2, Heart, Bookmark,
  Hash, Sparkles, BookOpen, ChevronUp, Copy, Check, Compass, Loader2
} from 'lucide-react';
import { publicService } from '../../services/api';
import ContentImage from '../../components/common/ContentImage';
import PhotoCredit from '../../components/common/PhotoCredit';
import { guideImagesFor, guideSearchLink } from '../../services/catalogMedia';

import { getAvatarFallback } from '../../utils/avatarFallback';

function GuideAuthorAvatar({ author, className }) {
  const [failedSource, setFailedSource] = useState(null);
  const source = author?.avatar;

  if (source && source !== failedSource) {
    return <img src={source} alt="" className={className} onError={() => setFailedSource(source)} />;
  }

  return (
    <span aria-hidden="true" className={`${className} inline-grid shrink-0 place-items-center bg-blue-700 font-bold text-white`}>
      {getAvatarFallback(author?.name) || 'V'}
    </span>
  );
}

export default function TravelGuideDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [guide, setGuide] = useState(null);
  const [allGuides, setAllGuides] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setIsLoading(true);
      try {
        const [detail, list, categoryResult] = await Promise.all([
          publicService.getGuideDetail(slug),
          publicService.getGuideList({ size: 50 }).catch(() => null),
          publicService.getGuideCategories().catch(() => null),
        ]);
        if (cancelled) return;
        setGuide(detail.success && detail.data?.status === 'published' ? detail.data : null);
        setAllGuides(list?.success ? list.data : []);
        setCategories(categoryResult?.success ? categoryResult.data : []);
      } catch {
        if (!cancelled) setGuide(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const related = useMemo(() => {
    if (!guide) return [];
    const guideCat = guide.categoryCode || guide.category;
    return allGuides
      .filter((g) => {
        if (g.id === guide.id) return false;
        const gCat = g.categoryCode || g.category;
        return gCat === guideCat || (g.tags || []).some((t) => (guide.tags || []).includes(t));
      })
      .slice(0, 3);
  }, [guide, allGuides]);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [copied, setCopied] = useState(false);
  const [liked, setLiked] = useState(false);
  const [bookmarked, setBookmarked] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - doc.clientHeight;
      const progress = total > 0 ? (window.scrollY / total) * 100 : 0;
      setScrollProgress(progress);
    };
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  const category = categories.find((c) => c.code === guide?.categoryCode || c.code === guide?.category);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-10 h-10 text-[#0A68FF] animate-spin" />
      </div>
    );
  }

  if (!guide) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <div className="text-6xl mb-4">📭</div>
        <h1 className="text-2xl font-bold mb-2">Bài viết không tồn tại</h1>
        <p className="text-gray-500 mb-6">Có thể bài viết đã bị xóa hoặc đường dẫn không đúng</p>
        <Link
          to="/travel-guide"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#003399] text-white rounded-full font-semibold hover:bg-blue-700"
        >
          <ArrowLeft size={16} />
          Quay lại cẩm nang
        </Link>
      </div>
    );
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
    setShowShareMenu(false);
  };

  const handleScrollTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  const [guideCover] = guideImagesFor(guide.slug);
  const gallery = [...new Set(guide.gallery || [])].filter(source => source !== (guide.heroImage || guideCover));
  const searchLink = guideSearchLink(guide.slug);

  return (
    <div className="bg-white min-h-screen">
      {/* Reading progress bar */}
      <div className="fixed top-0 left-0 right-0 h-1 bg-gray-100 z-50">
        <div
          className="h-full bg-gradient-to-r from-[#003399] to-[#FF6B35] transition-all"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>

      {/* Hero */}
      <section className="relative h-[60vh] min-h-[480px] overflow-hidden">
        <ContentImage
          src={guide.heroImage}
          fallback={guideCover}
          alt={guide.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/30" />
        <div className="absolute inset-x-0 bottom-0 container mx-auto px-4 pb-10 text-white">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-3xl"
          >
            <button
              onClick={() => navigate('/travel-guide')}
              className="inline-flex items-center gap-2 mb-5 text-sm text-white/85 hover:text-white"
            >
              <ArrowLeft size={16} />
              Cẩm nang du lịch
            </button>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/20 backdrop-blur rounded-full text-xs font-semibold mb-4">
              {category?.icon} {category?.label}
            </div>
            <h1 className="text-3xl md:text-5xl font-bold leading-tight mb-4">
              {guide.title}
            </h1>
            <p className="text-lg text-white/85 mb-6">{guide.excerpt}</p>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3">
                <GuideAuthorAvatar
                  author={guide.author}
                  className="w-11 h-11 rounded-full object-cover border-2 border-white/30"
                />
                <div>
                  <p className="font-semibold">{guide.author?.name}</p>
                  <p className="text-xs text-white/70">
                    {new Date(guide.publishedAt).toLocaleDateString('vi-VN', {
                      day: 'numeric', month: 'long', year: 'numeric'
                    })}
                  </p>
                </div>
              </div>
              <span className="w-px h-10 bg-white/20" />
              <div className="flex items-center gap-2 text-sm text-white/85">
                <Clock size={16} />
                {guide.readTime} phút đọc
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <div className="container mx-auto px-4 py-10">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sticky action bar */}
          <aside className="lg:w-14 shrink-0 order-2 lg:order-1">
            <div className="lg:sticky lg:top-24 flex lg:flex-col gap-2">
              <button
                onClick={() => setLiked(!liked)}
                className={`w-12 h-12 rounded-full border flex items-center justify-center transition-all ${
                  liked
                    ? 'bg-red-50 border-red-200 text-red-500'
                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
                title="Yêu thích"
              >
                <Heart size={18} fill={liked ? 'currentColor' : 'none'} />
              </button>
              <button
                onClick={() => setBookmarked(!bookmarked)}
                className={`w-12 h-12 rounded-full border flex items-center justify-center transition-all ${
                  bookmarked
                    ? 'bg-blue-50 border-blue-200 text-blue-600'
                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
                title="Lưu lại"
              >
                <Bookmark size={18} fill={bookmarked ? 'currentColor' : 'none'} />
              </button>
              <div className="relative">
                <button
                  onClick={() => setShowShareMenu(!showShareMenu)}
                  className="w-12 h-12 rounded-full bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 flex items-center justify-center"
                  title="Chia sẻ"
                >
                  <Share2 size={18} />
                </button>
                {showShareMenu && (
                  <div className="absolute left-14 lg:left-14 top-0 bg-white rounded-xl shadow-xl border border-gray-100 p-2 w-44 z-10">
                    <button
                      onClick={handleCopy}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 text-sm text-gray-700"
                    >
                      {copied ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
                      {copied ? 'Đã sao chép!' : 'Sao chép link'}
                    </button>
                  </div>
                )}
              </div>
              <button
                onClick={handleScrollTop}
                className="w-12 h-12 rounded-full bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 flex items-center justify-center"
                title="Lên đầu trang"
              >
                <ChevronUp size={18} />
              </button>
            </div>
          </aside>

          {/* Content */}
          <article className="flex-1 max-w-3xl order-1 lg:order-2">
            <div className="prose prose-lg max-w-none">
              {guide.sections?.map((section, i) => (
                <motion.section
                  key={i}
                  id={`section-${i}`}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4 }}
                  className="mb-8 scroll-mt-28"
                >
                  <h2 className="text-2xl font-bold text-gray-900 mt-10 mb-4 flex items-start gap-3">
                    <span className="inline-block mt-1 w-1.5 h-7 bg-gradient-to-b from-[#003399] to-[#FF6B35] rounded-full" />
                    {section.heading}
                  </h2>
                  <p className="text-gray-700 leading-relaxed text-lg whitespace-pre-line">
                    {section.body}
                  </p>
                </motion.section>
              ))}
            </div>

            {/* Tags */}
            {guide.tags?.length > 0 && (
              <div className="mt-10 pt-6 border-t border-gray-200">
                <div className="flex items-center gap-2 mb-3 text-sm font-semibold text-gray-700">
                  <Hash size={16} />
                  Tags
                </div>
                <div className="flex flex-wrap gap-2">
                  {guide.tags.map((tag) => (
                    <Link
                      key={tag}
                      to={`/travel-guide?tag=${encodeURIComponent(tag)}`}
                      className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-sm rounded-full transition-colors"
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Author */}
            <div className="mt-10 bg-gradient-to-r from-blue-50 to-orange-50 rounded-2xl p-6 flex items-start gap-4">
              <GuideAuthorAvatar
                author={guide.author}
                className="w-16 h-16 rounded-full object-cover border-2 border-white shadow-md"
              />
              <div>
                <p className="text-xs text-gray-500 uppercase font-bold tracking-wide">Tác giả</p>
                <p className="font-bold text-gray-900 text-lg">{guide.author?.name}</p>
                <p className="text-sm text-gray-600 mt-1">
                  Chia sẻ kinh nghiệm và cảm hứng du lịch cho cộng đồng VinTravel
                </p>
              </div>
            </div>
            {gallery.length > 0 && (
              <section className="mt-8">
                <h2 className="mb-4 text-xl font-bold text-gray-900">Hình ảnh</h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {gallery.map((source) => (
                    <figure key={source}>
                      <ContentImage src={source} alt={guide.title} loading="lazy"
                        className="aspect-video w-full rounded-xl object-cover" />
                      <PhotoCredit src={source} className="mt-2" linked />
                    </figure>
                  ))}
                </div>
              </section>
            )}
            <PhotoCredit src={guide.heroImage || guideCover} className="mt-4" linked />
          </article>

          {/* TOC sidebar */}
          <aside className="lg:w-64 shrink-0 order-3 hidden lg:block">
            <div className="sticky top-24">
              <div className="flex items-center gap-2 mb-3">
                <BookOpen size={18} className="text-gray-700" />
                <h4 className="font-bold text-gray-900">Mục lục</h4>
              </div>
              <nav className="space-y-2 border-l-2 border-gray-100 pl-4">
                {guide.sections?.map((section, i) => (
                  <a
                    key={i}
                    href={`#section-${i}`}
                    onClick={(e) => {
                      e.preventDefault();
                      const target = document.getElementById(`section-${i}`);
                      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="block text-sm text-gray-600 hover:text-[#003399] transition-colors leading-snug py-1"
                  >
                    {section.heading}
                  </a>
                ))}
              </nav>
            </div>
          </aside>
        </div>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <section className="bg-gray-50 py-12">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                  <Compass size={22} className="text-[#003399]" />
                  Bài viết liên quan
                </h2>
                <p className="text-sm text-gray-500 mt-1">Khám phá thêm những hành trình khác</p>
              </div>
              <Link
                to="/travel-guide"
                className="hidden md:inline-flex items-center gap-1 text-sm text-blue-600 hover:underline"
              >
                Xem tất cả
                <ArrowRight size={14} />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {related.map((g) => (
                <Link
                  key={g.id}
                  to={`/travel-guide/${g.slug}`}
                  className="block bg-white rounded-2xl overflow-hidden border border-gray-100 hover:shadow-xl hover:-translate-y-1 transition-all group"
                >
                  <div className="relative aspect-[16/9] overflow-hidden">
                    <ContentImage
                      src={g.heroImage}
                      fallback={guideImagesFor(g.slug)[0]}
                      alt={g.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-5">
                    <h3 className="font-bold text-gray-900 line-clamp-2 group-hover:text-[#FF6B35] transition-colors">
                      {g.title}
                    </h3>
                    <div className="flex items-center gap-2 text-xs text-gray-500 mt-3">
                      <Clock size={12} />
                      {g.readTime} phút đọc
                      <span className="mx-1">·</span>
                      <Calendar size={12} />
                      {new Date(g.publishedAt).toLocaleDateString('vi-VN')}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="container mx-auto px-4 py-12">
        <div className="bg-gradient-to-r from-[#003399] to-blue-600 rounded-3xl p-10 text-center text-white relative overflow-hidden">
          <div className="absolute -top-10 -right-10 w-48 h-48 bg-white/10 rounded-full blur-2xl" />
          <div className="relative z-10">
            <Sparkles className="mx-auto mb-3 text-yellow-300" size={36} />
            <h2 className="text-2xl md:text-3xl font-bold mb-3">
              {searchLink ? 'Lên kế hoạch cho chuyến đi' : 'Đọc thêm cẩm nang du lịch'}
            </h2>
            <Link
              to={searchLink || '/travel-guide'}
              className="mt-3 inline-flex items-center gap-2 px-7 py-3 bg-[#FF6B35] hover:bg-orange-600 rounded-full font-bold transition-colors shadow-lg"
            >
              {searchLink ? 'Xem dịch vụ tại điểm đến' : 'Xem tất cả bài viết'}
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
