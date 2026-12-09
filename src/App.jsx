import { useState, useEffect, useRef } from 'react';
import { Leaf, Sun, Droplets, Sprout, BookOpen, Mail, Menu, X } from 'lucide-react';
import './App.css';

async function fetchJson(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('The API returned a non-JSON response');
  }
  return response.json();
}

function getCategoryIcon(name) {
  const normalized = name.toLowerCase();
  if (normalized.includes('grow')) return <Sprout />;
  if (normalized.includes('season')) return <Sun />;
  if (normalized.includes('wildlife')) return <Leaf />;
  if (normalized.includes('sustain')) return <Droplets />;
  return <BookOpen />;
}

function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [articles, setArticles] = useState([]);
  const [articlesError, setArticlesError] = useState(false);
  const [articlesLoading, setArticlesLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [categoriesError, setCategoriesError] = useState(false);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [categoryArticles, setCategoryArticles] = useState([]);
  const [categoryArticlesError, setCategoryArticlesError] = useState(false);
  const [categoryArticlesLoading, setCategoryArticlesLoading] = useState(false);
  const categoryRequest = useRef(null);
  const [articleDetail, setArticleDetail] = useState(null);
  const [articleDetailError, setArticleDetailError] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const articleSlug = window.location.pathname.match(/^\/articles\/([^/]+)\/?$/)?.[1];

  useEffect(() => {
    if (!articleSlug) return undefined;
    const controller = new AbortController();

    async function loadArticle() {
      try {
        const article = await fetchJson(`/api/article/${encodeURIComponent(articleSlug)}`, {
          signal: controller.signal,
        });
        setArticleDetail(article);
      } catch (error) {
        if (error.name !== 'AbortError') setArticleDetailError(true);
      }
    }

    loadArticle();
    return () => controller.abort();
  }, [articleSlug]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadArticles() {
      try {
        setArticles(await fetchJson('/api/featured-articles', { signal: controller.signal }));
      } catch (error) {
        if (error.name !== 'AbortError') setArticlesError(true);
      } finally {
        if (!controller.signal.aborted) setArticlesLoading(false);
      }
    }

    loadArticles();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        setCategories(await fetchJson('/api/categories', { signal: controller.signal }));
      } catch (error) {
        if (error.name !== 'AbortError') setCategoriesError(true);
      } finally {
        if (!controller.signal.aborted) setCategoriesLoading(false);
      }
    }

    loadCategories();
    return () => controller.abort();
  }, []);

  async function selectCategory(category) {
    categoryRequest.current?.abort();
    const controller = new AbortController();
    categoryRequest.current = controller;
    setSelectedCategory(category);
    setCategoryArticlesLoading(true);
    setCategoryArticlesError(false);
    setCategoryArticles([]);
    document.getElementById('articles')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

    try {
      const query = new URLSearchParams({ category });
      const results = await fetchJson(`/api/articles?${query}`, { signal: controller.signal });
      if (!controller.signal.aborted) setCategoryArticles(results);
    } catch (error) {
      if (error.name !== 'AbortError') setCategoryArticlesError(true);
    } finally {
      if (!controller.signal.aborted) setCategoryArticlesLoading(false);
    }
  }

  const visibleArticles = selectedCategory ? categoryArticles : articles;
  const visibleArticlesError = selectedCategory ? categoryArticlesError : articlesError;
  const visibleArticlesLoading = selectedCategory ? categoryArticlesLoading : articlesLoading;

  function showFeaturedArticles() {
    categoryRequest.current?.abort();
    setSelectedCategory(null);
    setCategoryArticlesError(false);
    document.getElementById('articles')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  if (articleSlug) {
    return (
      <main className="container" style={{ maxWidth: 800, margin: '0 auto', padding: '4rem 1.5rem' }}>
        <a href="/">← Back to Greywood Gardens</a>
        {articleDetail ? (
          <article>
            <p>{articleDetail.category} · {articleDetail.readTime}</p>
            <h1>{articleDetail.title}</h1>
            <p>{articleDetail.excerpt}</p>
            {articleDetail.content.split('\\n\\n').map((section, index) => {
              const [firstLine, ...rest] = section.split('\\n');
              const isHeading = firstLine.startsWith('## ');
              return (
                <section key={index}>
                  {isHeading && <h2>{firstLine.slice(3)}</h2>}
                  {rest.length > 0 || !isHeading
                    ? <p>{(isHeading ? rest : [firstLine, ...rest]).join(' ')}</p>
                    : null}
                </section>
              );
            })}
          </article>
        ) : (
          <p>{articleDetailError ? 'This article could not be found or is unavailable right now.' : 'Loading article…'}</p>
        )}
      </main>
    );
  }

  return (
    <div className="app">
      {/* Navigation */}
      <nav className={`nav ${scrolled ? 'scrolled' : ''}`}>
        <div className="nav-container">
          <div className="nav-logo">
            <Leaf className="logo-icon" />
            <span className="logo-text">Greywood Gardens</span>
          </div>

          <button
            className="mobile-menu-btn"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>

          <div className={`nav-links ${mobileMenuOpen ? 'open' : ''}`}>
            <a href="#home">Home</a>
            <a href="#articles">Articles</a>
            <a href="#categories">Categories</a>
            <a href="#about">About</a>
            <a href="#contact">Contact</a>
            <a href="#privacy">Privacy</a>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="hero" id="home">
        <div className="hero-background">
          <div className="floating-leaf leaf-1">🍃</div>
          <div className="floating-leaf leaf-2">🌿</div>
          <div className="floating-leaf leaf-3">🍂</div>
        </div>
        <div className="hero-content">
          <div className="hero-badge">Growing Knowledge, One Seed at a Time</div>
          <h1 className="hero-title">
            Practical Gardening
            <br />
            <span className="hero-accent">for Every Season</span>
          </h1>
          <p className="hero-subtitle">
            Expert advice, beginner-friendly guides, and seasonal tips for UK gardeners.
            <br />
            Grow your dream garden with Greywood Gardens.
          </p>
          <div className="hero-cta">
            <a href="#articles" className="btn btn-primary">
              <BookOpen size={20} />
              Explore Articles
            </a>
            <a href="#about" className="btn btn-secondary">
              Learn More
            </a>
          </div>
        </div>
      </header>

      {/* Featured Articles */}
      <section className="articles" id="articles">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">{selectedCategory || 'Featured Articles'}</h2>
            <p className="section-subtitle">
              {selectedCategory ? `Articles in ${selectedCategory}` : 'Latest guides and tips for your garden'}
            </p>
            {selectedCategory && (
              <button className="article-filter-reset" onClick={showFeaturedArticles} type="button">
                Show featured articles
              </button>
            )}
          </div>

          <div className="articles-grid">
            {visibleArticles.map((article, index) => (
              <article
                key={article.id}
                className="article-card"
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="article-image">{article.image}</div>
                <div className="article-content">
                  <div className="article-meta">
                    <span className="article-category">{article.category}</span>
                    <span className="article-read-time">{article.readTime}</span>
                  </div>
                  <h3 className="article-title">{article.title}</h3>
                  <p className="article-excerpt">{article.excerpt}</p>
                  <a href={`/articles/${article.slug}`} className="article-link">
                    Read article
                  </a>
                </div>
              </article>
            ))}
          </div>
          {visibleArticlesLoading && <p className="section-subtitle" role="status">Loading articles…</p>}
          {visibleArticlesError && (
            <p className="section-subtitle" role="alert">
              Articles could not be loaded. Please try again later.
            </p>
          )}
          {!visibleArticlesLoading && !visibleArticlesError && visibleArticles.length === 0 && (
            <p className="section-subtitle">There are no articles in this category yet.</p>
          )}
        </div>
      </section>

      {/* Categories */}
      <section className="categories" id="categories">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Browse by Category</h2>
            <p className="section-subtitle">Find exactly what you need for your garden</p>
          </div>

          <div className="categories-grid">
            {categories.map((category, index) => (
              <button
                key={category.category}
                type="button"
                className="category-card"
                aria-pressed={selectedCategory === category.category}
                onClick={() => selectCategory(category.category)}
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <span className="category-icon">{getCategoryIcon(category.category)}</span>
                <span className="category-name">{category.category}</span>
                <span className="category-count">{category.count} {category.count === 1 ? 'article' : 'articles'}</span>
              </button>
            ))}
          </div>
          {categoriesLoading && <p className="section-subtitle" role="status">Loading categories…</p>}
          {categoriesError && (
            <p className="section-subtitle" role="alert">Categories could not be loaded right now.</p>
          )}
          {!categoriesLoading && !categoriesError && categories.length === 0 && (
            <p className="section-subtitle">No categories are available yet.</p>
          )}
        </div>
      </section>

      {/* About Section */}
      <section className="about" id="about">
        <div className="container">
          <div className="about-content">
            <div className="about-text">
              <h2 className="section-title">About Greywood Gardens</h2>
              <p>
                Welcome to Greywood Gardens, your trusted companion for practical gardening advice.
                Whether you&apos;re tending to a sprawling backyard or nurturing plants on a windowsill,
                we&apos;re here to help you grow with confidence.
              </p>
              <p>
                Our mission is simple: make gardening accessible, enjoyable, and rewarding for everyone.
                From seasonal planting guides to troubleshooting common problems, we share knowledge
                that works in real UK gardens.
              </p>
              <div className="about-stats">
                <div className="stat">
                  <div className="stat-number">100+</div>
                  <div className="stat-label">Articles</div>
                </div>
                <div className="stat">
                  <div className="stat-number">4</div>
                  <div className="stat-label">Categories</div>
                </div>
                <div className="stat">
                  <div className="stat-number">Weekly</div>
                  <div className="stat-label">Updates</div>
                </div>
              </div>
            </div>
            <div className="about-visual">
              <div className="plant-illustration">🌱</div>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section className="contact" id="contact">
        <div className="container">
          <div className="contact-content">
            <div className="contact-info">
              <h2 className="section-title">Get in Touch</h2>
              <p>
                Have a gardening question? Want to share your success story?
                We&apos;d love to hear from you!
              </p>
              <div className="contact-methods">
                <div className="contact-method">
                  <Mail size={24} />
                  <div>
                    <div className="contact-method-label">Email us</div>
                    <a href="mailto:hello@greywoodgardens.uk">hello@greywoodgardens.uk</a>
                  </div>
                </div>
              </div>
            </div>
            <form
              className="contact-form"
              action="mailto:hello@greywoodgardens.uk"
              method="post"
              encType="text/plain"
            >
              <div className="form-group">
                <label htmlFor="name">Your Name</label>
                <input type="text" id="name" name="name" required />
              </div>
              <div className="form-group">
                <label htmlFor="email">Your Email</label>
                <input type="email" id="email" name="email" required />
              </div>
              <div className="form-group">
                <label htmlFor="message">Message</label>
                <textarea id="message" name="message" rows="5" required></textarea>
              </div>
              <button type="submit" className="btn btn-primary">
                Send Message
              </button>
            </form>
          </div>
        </div>
      </section>

      <section className="legal" id="privacy">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Privacy Policy</h2>
            <p className="section-subtitle">How Greywood Gardens handles visitor information.</p>
          </div>
          <div className="legal-content">
            <p>
              Greywood Gardens is an informational gardening website. We only collect personal
              information when you choose to contact us, such as your name, email address, and message.
            </p>
            <p>
              <strong>Cookies and Advertising:</strong> We use Google AdSense to show ads on our site. Google, as a third-party vendor, uses cookies to serve ads based on your prior visits to our website or other websites on the Internet.
            </p>
            <p>
              Google&apos;s use of advertising cookies enables it and its partners to serve ads to our users based on their visit to our site and/or other sites on the Internet. You may opt out of personalized advertising by visiting <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Google Ads Settings</a>. Alternatively, you can opt out of a third-party vendor&apos;s use of cookies for personalized advertising by visiting <a href="https://www.aboutads.info" target="_blank" rel="noopener noreferrer">www.aboutads.info</a>.
            </p>
            <p>
              We use submitted contact information to reply to enquiries and do not sell personal information.
            </p>
          </div>
        </div>
      </section>

      <section className="legal legal-alt" id="terms">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Terms of Service</h2>
            <p className="section-subtitle">Basic terms for using this website.</p>
          </div>
          <div className="legal-content">
            <p>
              Content on Greywood Gardens is provided for general information and education. You may
              browse and share links to the site, but you may not copy or republish full articles
              without permission.
            </p>
            <p>
              We aim to keep information accurate and useful, but gardening results vary by location,
              weather, soil, and plant variety. Use your own judgement before acting on any advice.
            </p>
          </div>
        </div>
      </section>

      <section className="legal" id="disclaimer">
        <div className="container">
          <div className="section-header">
            <h2 className="section-title">Disclaimer</h2>
            <p className="section-subtitle">Important context for gardening guidance.</p>
          </div>
          <div className="legal-content">
            <p>
              Greywood Gardens shares practical gardening guidance for UK gardeners. The information is
              not professional agricultural, pest-control, legal, or financial advice.
            </p>
            <p>
              Always check product labels, local regulations, and safety guidance before using tools,
              treatments, fertilisers, or pesticides in your garden.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="footer">
        <div className="container">
          <div className="footer-content">
            <div className="footer-brand">
              <div className="footer-logo">
                <Leaf />
                <span>Greywood Gardens</span>
              </div>
              <p className="footer-tagline">
                Growing together, one season at a time.
              </p>
            </div>
            <div className="footer-links">
              <div className="footer-column">
                <h4>Explore</h4>
                <a href="#articles">Articles</a>
                <a href="#categories">Categories</a>
                <a href="#about">About Us</a>
              </div>
              <div className="footer-column">
                <h4>Legal</h4>
                <a href="#privacy">Privacy Policy</a>
                <a href="#terms">Terms of Service</a>
                <a href="#disclaimer">Disclaimer</a>
                <a href="#contact">Contact</a>
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <p>&copy; 2026 Greywood Gardens. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default App;
