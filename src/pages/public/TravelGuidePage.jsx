import { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Search, Clock, ArrowRight, BookOpen, Compass, Sparkles,
  TrendingUp, Tag, Calendar, ChevronRight, Filter, X, Hash, Loader2,
  Grid3x3, List as ListIcon, ArrowUpRight, Flame, Eye, ChevronLeft
} from 'lucide-react';
import { Button } from '../../components/common';
import { adminService, publicService } from '../../services/api';
import ContentImage from '../../components/common/ContentImage';
import { guideImagesFor } from '../../services/catalogMedia';

// Wrapper hook: lấy guides + categories + popular tags từ service
function useTravelGuideData() {
  const [guides, setGuides] = useState([]);
  const [categories, setCategories] = useState([]);
  const [popularTags, setPopularTags] = useState([]);
  const [featuredGuides, setFeaturedGuides] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setIsLoading(true);
      try {
        const [gRes, cRes, tRes] = await Promise.all([
          publicService.getGuideList({ size: 50 }),
          publicService.getGuideCategories(),
          publicService.getPopularTags(),
        ]);
        if (cancelled) return;
        const list = gRes.success ? gRes.data : [];
        setGuides(list);
        setCategories(cRes.success ? cRes.data : []);
        setPopularTags(tRes.success ? tRes.data : []);
        setFeaturedGuides(list.filter((g) => g.featured).slice(0, 6));
      } catch (e) {
        console.error('Load travel guides error:', e);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    load();

    const onFocus = () => load();
    window.addEventListener('focus', onFocus);
    return () => {
      cancelled = true;
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  return { guides, categories, popularTags, featuredGuides, isLoading };
}

// Map category code → icon/color cho hiển thị đẹp
const CAT_COLORS = {
  'kinh-nghiem': { gradient: 'from-blue-500 to-cyan-500', bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  'diem-den': { gradient: 'from-emerald-500 to-teal-500', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  'am-thuc': { gradient: 'from-orange-500 to-amber-500', bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
  'lich-trinh': { gradient: 'from-purple-500 to-pink-500', bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  'khach-san': { gradient: 'from-rose-500 to-pink-500', bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
  'mua-thu': { gradient: 'from-cyan-500 to-sky-500', bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200' },
  'tieng-viet': { gradient: 'from-red-500 to-rose-500', bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200' },
};
const getCatStyle = (code) => CAT_COLORS[code] || { gradient: 'from-gray-500 to-gray-600', bg: 'bg-gray-50', text: 'text-gray-700', border: 'border-gray-200' };

export default function TravelGuidePage() {
  const [urlParams, setUrlParams] = useSearchParams();
  const { guides, categories, popularTags, featuredGuides, isLoading } = useTravelGuideData();
  const [searchQuery, setSearchQuery] = useState(urlParams.get('q') || '');
  const [activeCategory, setActiveCategory] = useState(urlParams.get('category') || 'all');
  const [activeTag, setActiveTag] = useState(urlParams.get('tag'));
  const [showAllTags, setShowAllTags] = useState(false);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'popular' | 'reading'

  useEffect(() => {
    setSearchQuery(urlParams.get('q') || '');
    setActiveCategory(urlParams.get('category') || 'all');
    setActiveTag(urlParams.get('tag'));
  }, [urlParams]);

  const updateUrlFilter = (key, value) => {
    const next = new URLSearchParams(urlParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setUrlParams(next, { replace: true });
  };

  const toggleTag = (tag) => {
    const nextTag = tag === activeTag ? null : tag;
    setActiveTag(nextTag);
    updateUrlFilter('tag', nextTag);
  };

  const selectCategory = (category) => {
    setActiveCategory(category);
    updateUrlFilter('category', category === 'all' ? null : category);
  };

  const submitSearch = () => updateUrlFilter('q', searchQuery.trim() || null);

  const filteredGuides = useMemo(() => {
    let list = guides;
    if (activeCategory !== 'all') {
      list = list.filter((g) => (g.categoryCode || g.category) === activeCategory);
    }
    if (activeTag) {
      list = list.filter((g) =>
        (g.tags || []).some((t) => t.toLowerCase() === activeTag.toLowerCase())
      );
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (g) =>
          g.title?.toLowerCase().includes(q) ||
          g.excerpt?.toLowerCase().includes(q) ||
          (g.tags || []).some((t) => t.toLowerCase().includes(q))
      );
    }
    // sort
    if (sortBy === 'newest') {
      list = [...list].sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
    } else if (sortBy === 'reading') {
      list = [...list].sort((a, b) => (a.readTime || 0) - (b.readTime || 0));
    }
    return list;
  }, [guides, activeCategory, activeTag, searchQuery, sortBy]);

  const clearFilters = () => {
    setSearchQuery('');
    setActiveCategory('all');
    setActiveTag(null);
    setUrlParams({}, { replace: true });
  };

  const hasFilter = activeCategory !== 'all' || activeTag || searchQuery.trim() !== '';

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-10 h-10 text-[#0A68FF] animate-spin" />
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-b from-gray-50 via-white to-gray-50 min-h-screen">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#003399] via-blue-700 to-indigo-800 text-white">
        {/* Decorative elements */}
        <div className="absolute inset-0">
          <div className="absolute -top-32 -right-32 w-[500px] h-[500px] bg-orange-400/30 rounded-full blur-3xl" />
          <div className="absolute -bottom-32 -left-32 w-[500px] h-[500px] bg-cyan-400/30 rounded-full blur-3xl" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-indigo-400/20 rounded-full blur-3xl" />
          {/* grid pattern */}
          <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '30px 30px' }} />
        </div>

        <div className="container mx-auto px-4 py-10 md:py-14 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-4xl mx-auto text-center"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/15 backdrop-blur-md border border-white/20 rounded-full text-xs font-bold mb-3 shadow-lg">
              <BookOpen size={13} className="text-amber-300" />
              Cẩm Nang Du Lịch
              <span className="px-1.5 py-0.5 bg-amber-400 text-amber-900 rounded-full text-[10px] font-extrabold ml-1">NEW</span>
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold mb-3 leading-[1.1] tracking-tight">
              Khám phá thế giới cùng <span className="bg-gradient-to-r from-amber-300 to-orange-400 bg-clip-text text-transparent">VinTravel</span>
            </h1>
            <p className="text-sm md:text-base text-white/85 mb-6 max-w-2xl mx-auto">
              Hàng trăm bài viết chia sẻ kinh nghiệm, mẹo hay, lịch trình và điểm đến
              được tuyển chọn bởi những người đã đi và yêu thích du lịch.
            </p>

            {/* Search bar */}
            <div className="relative max-w-2xl mx-auto mb-4">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Tìm bài viết, điểm đến, chủ đề..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') submitSearch();
                }}
                className="w-full pl-14 pr-32 py-4 rounded-2xl bg-white text-gray-900 placeholder-gray-400 shadow-2xl focus:outline-none focus:ring-4 focus:ring-amber-300/40 text-sm font-medium"
              />
              <button type="button" onClick={submitSearch} className="absolute right-2 top-1/2 -translate-y-1/2 px-5 py-2 bg-gradient-to-r from-[#FF6B35] to-orange-500 text-white rounded-xl text-sm font-bold hover:shadow-lg hover:scale-105 transition-all">
                Tìm kiếm
              </button>
            </div>

            {popularTags.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="text-xs text-white/70 flex items-center gap-1.5 mr-1">
                  <Flame size={12} className="text-amber-300" />
                  Chủ đề hot:
                </span>
                {popularTags.slice(0, 6).map((tag) => (
                  <button
                    key={tag}
                    onClick={() => toggleTag(tag)}
                    className={`px-3 py-1 text-xs rounded-full backdrop-blur-md transition-all font-medium ${
                      activeTag === tag
                        ? 'bg-white text-blue-700 shadow-lg scale-105'
                        : 'bg-white/15 hover:bg-white/25 text-white border border-white/10'
                    }`}
                  >
                    #{tag}
                  </button>
                ))}
              </div>
            )}
          </motion.div>

        </div>

        {/* Wave divider */}
        <div className="absolute bottom-0 left-0 right-0 leading-none">
          <svg className="block w-full h-10 md:h-12" viewBox="0 0 1440 60" preserveAspectRatio="none">
            <path d="M0,30 C360,60 720,0 1080,30 C1260,45 1380,40 1440,30 L1440,60 L0,60 Z" fill="rgb(249 250 251)" />
          </svg>
        </div>
      </section>

      {/* Featured carousel */}
      {!hasFilter && featuredGuides.length > 0 && (
        <section className="container mx-auto px-4 py-10 md:py-12">
          <div className="flex items-center justify-between mb-7">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/60 rounded-full text-xs font-bold text-amber-700 mb-2">
                <Sparkles size={12} className="text-amber-500" />
                Editor's Pick
              </div>
              <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 tracking-tight">
                Bài viết nổi bật
              </h2>
              <p className="text-sm text-gray-500 mt-1">Tuyển chọn bởi biên tập viên VinTravel</p>
            </div>
            <Link
              to="/travel-guide"
              className="hidden md:inline-flex items-center gap-1.5 text-sm font-bold text-[#003399] hover:text-[#FF6B35] transition-colors"
            >
              Xem tất cả <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {featuredGuides.map((guide, i) => {
              const catStyle = getCatStyle(guide.categoryCode || guide.category);
              return (
                <motion.div
                  key={guide.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.06 }}
                >
                  <Link
                    to={`/travel-guide/${guide.slug}`}
                    className="group block"
                  >
                    <div className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-gray-100 shadow-md group-hover:shadow-2xl transition-all duration-300 group-hover:-translate-y-1">
                      <ContentImage
                        src={guide.heroImage}
                        fallback={guideImagesFor(guide.slug)[0]}
                        loading="lazy"
                        alt={guide.title}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                      />
                      {/* Gradient overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />
                      {/* Badge top */}
                      <div className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 bg-white/95 backdrop-blur rounded-full text-[10px] font-bold text-amber-700 shadow-md">
                        <Sparkles size={10} />
                        Nổi bật
                      </div>
                      {/* Top-right arrow */}
                      <div className="absolute top-3 right-3 w-7 h-7 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <ArrowUpRight size={14} className="text-white" />
                      </div>
                      {/* Bottom content */}
                      <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 bg-gradient-to-r ${catStyle.gradient} rounded-full text-[10px] font-bold mb-2`}>
                          {categories.find((c) => c.code === (guide.categoryCode || guide.category))?.icon || '📚'}
                          <span className="ml-0.5">{categories.find((c) => c.code === (guide.categoryCode || guide.category))?.label || 'Guide'}</span>
                        </span>
                        <h3 className="font-bold text-sm leading-snug line-clamp-2 group-hover:text-amber-300 transition-colors">
                          {guide.title}
                        </h3>
                        <p className="text-[10px] text-white/75 mt-1.5 flex items-center gap-2">
                          <span className="flex items-center gap-1">
                            <Clock size={10} />
                            {guide.readTime} phút
                          </span>
                        </p>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </section>
      )}

      {/* Categories + List */}
      <section className="container mx-auto px-4 pb-12">
        <div className="flex flex-col lg:flex-row gap-6">
          {/* Sidebar */}
          {categories.length > 0 && (
            <aside className="lg:w-72 shrink-0">
              <div className="bg-white rounded-2xl p-5 border border-gray-100 lg:sticky lg:top-24 shadow-sm">
                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-gray-100">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#003399] to-blue-600 flex items-center justify-center shadow-md">
                    <Filter size={14} className="text-white" />
                  </div>
                  <h3 className="font-extrabold text-gray-900">Chủ đề</h3>
                </div>

                <div className="space-y-1.5">
                  <button
                    onClick={() => selectCategory('all')}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-all ${
                      activeCategory === 'all'
                        ? 'bg-gradient-to-r from-[#003399] to-blue-600 text-white shadow-lg shadow-blue-500/30'
                        : 'text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <span className="text-base">🌍</span>
                    <span className="flex-1 text-left">Tất cả</span>
                    <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${
                      activeCategory === 'all' ? 'bg-white/20' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {guides.length}
                    </span>
                  </button>
                  {categories.map((cat) => {
                    const cs = getCatStyle(cat.code);
                    const active = activeCategory === (cat.code || cat.id);
                    const count = guides.filter((g) => (g.categoryCode || g.category) === (cat.code || cat.id)).length;
                    return (
                      <button
                        key={cat.code || cat.id}
                        onClick={() => selectCategory(cat.code || cat.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                          active
                            ? `${cs.bg} ${cs.text} ring-1 ${cs.border} font-bold`
                            : 'text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        <span className="text-base">{cat.icon}</span>
                        <span className="flex-1 text-left">{cat.label}</span>
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                          active ? 'bg-white/70' : 'bg-gray-100 text-gray-500'
                        }`}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {popularTags.length > 0 && (
                  <>
                    <hr className="my-5 border-gray-100" />
                    <div className="flex items-center gap-2 mb-3">
                      <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-md">
                        <Hash size={12} className="text-white" />
                      </div>
                      <h4 className="font-extrabold text-gray-900 text-sm">Tags phổ biến</h4>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {popularTags.slice(0, showAllTags ? popularTags.length : 12).map((tag) => (
                        <button
                          key={tag}
                          onClick={() => toggleTag(tag)}
                          className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-all ${
                            activeTag === tag
                              ? 'bg-gradient-to-r from-[#FF6B35] to-orange-500 text-white shadow-md'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          #{tag}
                        </button>
                      ))}
                      {popularTags.length > 12 && (
                        <button
                          onClick={() => setShowAllTags(!showAllTags)}
                          className="px-2.5 py-1 text-xs text-blue-600 hover:bg-blue-50 rounded-lg font-medium"
                        >
                          {showAllTags ? '↑ Thu gọn' : `+${popularTags.length - 12} Xem thêm`}
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </aside>
          )}

          {/* Main list */}
          <div className="flex-1 min-w-0">
            {/* Toolbar */}
            <div className="bg-white rounded-2xl border border-gray-100 p-4 mb-5 shadow-sm">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex-1 min-w-0">
                  <h2 className="text-xl md:text-2xl font-extrabold text-gray-900 flex items-center gap-2">
                    <Compass size={20} className="text-[#003399]" />
                    {activeCategory === 'all'
                      ? 'Tất cả bài viết'
                      : categories.find((c) => (c.code || c.id) === activeCategory)?.label || 'Bài viết'}
                  </h2>
                  <p className="text-sm text-gray-500 mt-0.5 flex items-center gap-2">
                    <span className="font-bold text-gray-900">{filteredGuides.length}</span> bài viết
                    {hasFilter && (
                      <button
                        onClick={clearFilters}
                        className="ml-1 text-blue-600 hover:bg-blue-50 px-2 py-0.5 rounded-full inline-flex items-center gap-1 text-xs font-medium"
                      >
                        <X size={11} />
                        Xóa bộ lọc
                      </button>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {/* Sort */}
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 cursor-pointer"
                  >
                    <option value="newest">Mới nhất</option>
                    <option value="reading">Đọc nhanh</option>
                  </select>
                  {/* View toggle */}
                  <div className="hidden md:flex items-center bg-gray-100 rounded-xl p-1">
                    <button
                      onClick={() => setViewMode('grid')}
                      className={`p-1.5 rounded-lg transition-all ${
                        viewMode === 'grid' ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                      }`}
                      title="Lưới"
                    >
                      <Grid3x3 size={14} />
                    </button>
                    <button
                      onClick={() => setViewMode('list')}
                      className={`p-1.5 rounded-lg transition-all ${
                        viewMode === 'list' ? 'bg-white text-blue-700 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                      }`}
                      title="Danh sách"
                    >
                      <ListIcon size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {filteredGuides.length === 0 ? (
              <div className="bg-white rounded-2xl p-12 text-center border border-gray-100">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full mb-4">
                  <Search size={32} className="text-blue-500" />
                </div>
                <h3 className="text-xl font-extrabold text-gray-900 mb-2">Không tìm thấy bài viết</h3>
                <p className="text-gray-500 mb-5 max-w-md mx-auto">Thử thay đổi từ khóa hoặc chủ đề để khám phá thêm nội dung hay</p>
                <Button onClick={clearFilters} className="bg-gradient-to-r from-[#FF6B35] to-orange-500 text-white font-bold shadow-lg shadow-orange-500/30 hover:shadow-xl">
                  Xóa tất cả bộ lọc
                </Button>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredGuides.map((guide, i) => {
                  const catStyle = getCatStyle(guide.categoryCode || guide.category);
                  return (
                    <motion.article
                      key={guide.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                    >
                      <Link
                        to={`/travel-guide/${guide.slug}`}
                        className="group block bg-white rounded-2xl overflow-hidden border border-gray-100 hover:border-transparent hover:shadow-2xl hover:shadow-blue-500/10 hover:-translate-y-1 transition-all duration-300 h-full"
                      >
                        <div className="relative aspect-[16/9] overflow-hidden bg-gray-100">
                          <ContentImage
                            src={guide.heroImage}
                            fallback={guideImagesFor(guide.slug)[0]}
                            loading="lazy"
                            alt={guide.title}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 ease-out"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                          <div className={`absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 bg-white/95 backdrop-blur rounded-full text-[10px] font-bold shadow-md ${catStyle.text}`}>
                            <span>{categories.find((c) => c.code === (guide.categoryCode || guide.category))?.icon || '📚'}</span>
                            {categories.find((c) => c.code === (guide.categoryCode || guide.category))?.label || 'Guide'}
                          </div>
                          <div className="absolute top-3 right-3 w-8 h-8 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all group-hover:rotate-45">
                            <ArrowUpRight size={14} className="text-white" />
                          </div>
                        </div>
                        <div className="p-5">
                          <h3 className="font-extrabold text-gray-900 text-base leading-snug line-clamp-2 group-hover:text-[#FF6B35] transition-colors mb-2 min-h-[2.6em]">
                            {guide.title}
                          </h3>
                          <p className="text-sm text-gray-500 line-clamp-2 mb-4">{guide.excerpt}</p>

                          <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                            <div className="flex items-center gap-2.5 min-w-0">
                              {guide.author?.avatar && (
                                <img
                                  src={guide.author.avatar}
                                  alt={guide.author?.name}
                                  className="w-8 h-8 rounded-full object-cover ring-2 ring-gray-100 shrink-0"
                                  onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                  }}
                                />
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-gray-900 truncate">{guide.author?.name}</p>
                                <p className="text-[10px] text-gray-500 flex items-center gap-1">
                                  <Calendar size={9} />
                                  {new Date(guide.publishedAt).toLocaleDateString('vi-VN')}
                                </p>
                              </div>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-500 bg-gray-50 px-2 py-1 rounded-full shrink-0">
                              <Clock size={10} />
                              {guide.readTime}p
                            </span>
                          </div>
                        </div>
                      </Link>
                    </motion.article>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredGuides.map((guide, i) => {
                  const catStyle = getCatStyle(guide.categoryCode || guide.category);
                  return (
                    <motion.article
                      key={guide.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.03 }}
                    >
                      <Link
                        to={`/travel-guide/${guide.slug}`}
                        className="group flex bg-white rounded-2xl overflow-hidden border border-gray-100 hover:border-transparent hover:shadow-2xl hover:shadow-blue-500/10 transition-all h-full"
                      >
                        <div className="relative w-48 md:w-64 shrink-0 overflow-hidden bg-gray-100">
                          <ContentImage
                            src={guide.heroImage}
                            fallback={guideImagesFor(guide.slug)[0]}
                            loading="lazy"
                            alt={guide.title}
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                          />
                          <div className={`absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 bg-white/95 backdrop-blur rounded-full text-[10px] font-bold shadow-md ${catStyle.text}`}>
                            {categories.find((c) => c.code === (guide.categoryCode || guide.category))?.icon || '📚'}
                          </div>
                        </div>
                        <div className="flex-1 p-5 flex flex-col min-w-0">
                          <h3 className="font-extrabold text-gray-900 text-lg leading-snug line-clamp-2 group-hover:text-[#FF6B35] transition-colors mb-2">
                            {guide.title}
                          </h3>
                          <p className="text-sm text-gray-500 line-clamp-2 mb-4">{guide.excerpt}</p>
                          <div className="mt-auto flex items-center justify-between gap-3 flex-wrap">
                            <div className="flex items-center gap-2 min-w-0">
                              {guide.author?.avatar && (
                                <img
                                  src={guide.author.avatar}
                                  alt={guide.author?.name}
                                  className="w-7 h-7 rounded-full object-cover ring-2 ring-gray-100 shrink-0"
                                  onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                />
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-gray-900 truncate">{guide.author?.name}</p>
                                <p className="text-[10px] text-gray-500">{new Date(guide.publishedAt).toLocaleDateString('vi-VN')}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-gray-500 bg-gray-50 px-2 py-1 rounded-full">
                                <Clock size={10} />
                                {guide.readTime}p
                              </span>
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF6B35] group-hover:gap-2 transition-all">
                                Đọc <ArrowRight size={11} />
                              </span>
                            </div>
                          </div>
                        </div>
                      </Link>
                    </motion.article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CTA - 2 column layout */}
      <section className="container mx-auto px-4 pb-12">
        <div className="relative bg-gradient-to-br from-[#003399] via-blue-700 to-indigo-800 rounded-3xl overflow-hidden">
          {/* Decorative blobs */}
          <div className="absolute -top-20 -right-20 w-72 h-72 bg-orange-400/30 rounded-full blur-3xl" />
          <div className="absolute -bottom-20 -left-20 w-72 h-72 bg-cyan-400/30 rounded-full blur-3xl" />
          <div className="absolute inset-0 opacity-[0.05]" style={{ backgroundImage: 'radial-gradient(circle, white 1px, transparent 1px)', backgroundSize: '24px 24px' }} />

          <div className="relative z-10 grid md:grid-cols-2 gap-6 md:gap-12 items-center p-8 md:p-12">
            {/* Left: Content */}
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-white/15 backdrop-blur-md border border-white/20 rounded-full text-xs font-bold mb-4 shadow-lg">
                <span className="text-base">✈️</span>
                Sẵn sàng cho chuyến đi?
                <span className="px-1.5 py-0.5 bg-amber-400 text-amber-900 rounded-full text-[10px] font-extrabold ml-1">HOT</span>
              </div>
              <h2 className="text-2xl md:text-3xl lg:text-4xl font-extrabold mb-3 leading-tight">
                Đã đọc xong? <span className="bg-gradient-to-r from-amber-300 to-orange-400 bg-clip-text text-transparent">Đặt vé ngay!</span>
              </h2>
              <p className="text-white/85 text-sm md:text-base mb-6 max-w-md">
                Áp dụng ngay kinh nghiệm đã học vào chuyến đi của bạn với ưu đãi độc quyền từ VinTravel.
              </p>

              {/* Mini stats */}
              <div className="flex flex-wrap gap-x-6 gap-y-3 mb-6">
                {[
                  { icon: '🎫', label: '500+ tour' },
                  { icon: '🏨', label: '1000+ khách sạn' },
                  { icon: '⭐', label: '4.8/5 đánh giá' },
                ].map((s, i) => (
                  <div key={i} className="flex items-center gap-1.5 text-sm text-white/90">
                    <span className="text-base">{s.icon}</span>
                    <span className="font-semibold">{s.label}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-3">
                <Link to="/search?type=tour">
                  <button className="group inline-flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-gray-900 rounded-2xl font-extrabold shadow-2xl shadow-orange-500/30 hover:shadow-orange-500/50 hover:scale-105 transition-all text-sm">
                    Khám phá tour ngay
                    <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                  </button>
                </Link>
                <Link to="/search?type=hotel">
                  <button className="group inline-flex items-center gap-2 px-5 py-3 bg-white/15 backdrop-blur-md border border-white/30 hover:bg-white/25 text-white rounded-2xl font-bold transition-all text-sm">
                    Tìm khách sạn
                    <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                  </button>
                </Link>
              </div>
            </div>

            {/* Right: Visual */}
            <div className="relative hidden md:block">
              {/* Floating cards stack */}
              <div className="relative h-72 lg:h-80">
                {/* Background card - Hotel */}
                <div className="absolute top-2 right-0 w-56 lg:w-64 bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 shadow-2xl rotate-3 hover:rotate-0 transition-transform duration-500">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center text-lg shadow-lg">
                      🏨
                    </div>
                    <div>
                      <p className="text-[10px] text-white/60 font-bold uppercase">Khách sạn</p>
                      <p className="text-sm font-bold">Vinpearl Resort</p>
                    </div>
                  </div>
                  <div className="flex items-end gap-1 mb-1">
                    <span className="text-xl font-extrabold text-amber-300">1.2tr</span>
                    <span className="text-xs text-white/60">/đêm</span>
                  </div>
                  <div className="flex items-center gap-0.5 text-amber-300 text-xs">
                    {'★★★★★'.split('').map((s, i) => <span key={i}>{s}</span>)}
                  </div>
                </div>

                {/* Middle card - Tour */}
                <div className="absolute top-16 left-0 w-60 lg:w-72 bg-white/95 rounded-2xl p-4 -rotate-2 hover:rotate-0 transition-transform duration-500 shadow-2xl">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-lg shadow-lg">
                      🏝️
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-500 font-bold uppercase">Tour hot</p>
                      <p className="text-sm font-bold text-gray-900">Phú Quốc 3N2Đ</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
                    <span>📅 3 ngày 2 đêm</span>
                    <span>👥 2 người</span>
                  </div>
                  <div className="flex items-end justify-between">
                    <div>
                      <span className="text-xs text-gray-400 line-through mr-1">5tr</span>
                      <span className="text-xl font-extrabold text-orange-600">3.9tr</span>
                    </div>
                    <span className="px-2 py-0.5 bg-red-500 text-white rounded-full text-[10px] font-extrabold">-22%</span>
                  </div>
                </div>

                {/* Floating badge */}
                <div className="absolute bottom-2 right-4 bg-white text-gray-900 rounded-2xl px-3 py-2 shadow-2xl flex items-center gap-2 animate-bounce" style={{ animationDuration: '3s' }}>
                  <span className="text-xl">🎉</span>
                  <div>
                    <p className="text-[10px] font-bold text-gray-500 leading-none">Ưu đãi hết</p>
                    <p className="text-sm font-extrabold text-orange-600 leading-tight">50% OFF</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
