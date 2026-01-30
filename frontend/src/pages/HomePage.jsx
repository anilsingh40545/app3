import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '../ui/button';
import ProductCard from '../common/ProductCard';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Hero Images
const heroSlides = [
  {
    id: 1,
    image: 'https://images.unsplash.com/photo-1645973523719-8c0309cab700?w=1920&q=85',
    title: 'TRENDING FITWEAR 2026',
    subtitle: 'Elevate your performance with our latest collection',
    cta: 'Shop Collection',
    link: '/shop',
  },
  {
    id: 2,
    image: 'https://images.pexels.com/photos/6456127/pexels-photo-6456127.jpeg?w=1920',
    title: 'CUSTOMIZE YOUR STYLE',
    subtitle: 'Design your own unique athletic wear',
    cta: 'Start Designing',
    link: '/customize',
  },
  {
    id: 3,
    image: 'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=1920&q=85',
    title: 'NEW ARRIVALS',
    subtitle: 'Fresh styles for your fitness journey',
    cta: 'Explore Now',
    link: '/shop?sort_by=newest',
  },
];

// Category Images
const categories = [
  {
    name: "Men's Activewear",
    image: 'https://images.unsplash.com/photo-1581009146145-b5ef050c149a?w=800&q=85',
    link: '/shop?gender=men',
  },
  {
    name: "Women's Activewear",
    image: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=800&q=85',
    link: '/shop?gender=women',
  },
  {
    name: 'Custom Apparel',
    image: 'https://images.pexels.com/photos/12025472/pexels-photo-12025472.jpeg?w=800',
    link: '/customize',
  },
];

const features = [
  {
    icon: '✓',
    title: 'Quality Fabrics',
    description: 'Premium materials that last through every workout',
  },
  {
    icon: '⚡',
    title: 'Fast Delivery',
    description: 'Quick shipping across India in 3-7 days',
  },
  {
    icon: '🎨',
    title: 'Custom Designs',
    description: 'Create your own unique athletic wear',
  },
  {
    icon: '💰',
    title: 'Affordable Pricing',
    description: 'Premium quality at competitive prices',
  },
];

const HomePage = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [trendingProducts, setTrendingProducts] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        // First seed the database
        await axios.post(`${API}/seed`);
        
        const [trendingRes, featuredRes] = await Promise.all([
          axios.get(`${API}/products/trending?limit=8`),
          axios.get(`${API}/products/featured?limit=4`),
        ]);
        setTrendingProducts(trendingRes.data);
        setFeaturedProducts(featuredRes.data);
      } catch (error) {
        console.error('Failed to fetch products:', error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchProducts();
  }, []);

  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
  const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length);

  return (
    <div className="min-h-screen">
      {/* Hero Carousel */}
      <section className="relative h-[70vh] lg:h-[85vh] overflow-hidden" data-testid="hero-section">
        {heroSlides.map((slide, index) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-1000 ${
              index === currentSlide ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <img
              src={slide.image}
              alt={slide.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-900/80 via-slate-900/40 to-transparent" />
            <div className="absolute inset-0 flex items-center">
              <div className="container-custom">
                <div className="max-w-xl animate-fade-up">
                  <h1 className="font-heading text-4xl sm:text-5xl lg:text-7xl font-extrabold text-white uppercase tracking-tight leading-none">
                    {slide.title}
                  </h1>
                  <p className="text-lg lg:text-xl text-white/80 mt-4 mb-8">
                    {slide.subtitle}
                  </p>
                  <Link to={slide.link}>
                    <Button
                      size="lg"
                      className="btn-primary text-lg px-10 py-6"
                      data-testid={`hero-cta-${index}`}
                    >
                      {slide.cta}
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        ))}

        {/* Carousel Controls */}
        <button
          onClick={prevSlide}
          className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/20 hover:bg-white/40 backdrop-blur-sm rounded-full flex items-center justify-center text-white transition-all"
          data-testid="hero-prev-btn"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <button
          onClick={nextSlide}
          className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/20 hover:bg-white/40 backdrop-blur-sm rounded-full flex items-center justify-center text-white transition-all"
          data-testid="hero-next-btn"
        >
          <ChevronRight className="w-6 h-6" />
        </button>

        {/* Dots */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex space-x-3">
          {heroSlides.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`w-3 h-3 rounded-full transition-all ${
                index === currentSlide ? 'bg-white w-8' : 'bg-white/50'
              }`}
              data-testid={`hero-dot-${index}`}
            />
          ))}
        </div>
      </section>

      {/* Featured Collections */}
      <section className="section-padding bg-white" data-testid="featured-collections">
        <div className="container-custom">
          <div className="text-center mb-12">
            <h2 className="font-heading text-3xl lg:text-4xl font-bold uppercase tracking-tight text-slate-900">
              Shop by Category
            </h2>
            <p className="text-slate-500 mt-3">Find the perfect activewear for your lifestyle</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
            {categories.map((category, index) => (
              <Link
                key={category.name}
                to={category.link}
                className="group relative h-[400px] lg:h-[500px] overflow-hidden"
                data-testid={`category-${index}`}
              >
                <img
                  src={category.image}
                  alt={category.name}
                  className="w-full h-full object-cover object-center transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                <div className="absolute inset-0 flex flex-col items-center justify-end p-8">
                  <h3 className="font-heading text-2xl lg:text-3xl font-bold text-white uppercase tracking-tight text-center">
                    {category.name}
                  </h3>
                  <Button
                    variant="secondary"
                    className="mt-4 bg-white text-slate-900 hover:bg-primary hover:text-white opacity-0 translate-y-4 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-300"
                  >
                    Shop Now
                  </Button>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Trending Products */}
      <section className="section-padding bg-slate-50" data-testid="trending-products">
        <div className="container-custom">
          <div className="flex items-center justify-between mb-12">
            <div>
              <h2 className="font-heading text-3xl lg:text-4xl font-bold uppercase tracking-tight text-slate-900">
                Trending Now
              </h2>
              <p className="text-slate-500 mt-2">Hot picks loved by our customers</p>
            </div>
            <Link to="/shop?is_trending=true">
              <Button variant="outline" data-testid="view-all-trending-btn">
                View All
              </Button>
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="animate-pulse">
                  <div className="aspect-[3/4] bg-slate-200 rounded" />
                  <div className="h-4 bg-slate-200 rounded mt-4 w-3/4" />
                  <div className="h-4 bg-slate-200 rounded mt-2 w-1/2" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
              {trendingProducts.slice(0, 8).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Customization CTA */}
      <section className="section-padding bg-slate-900" data-testid="customization-cta">
        <div className="container-custom">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="relative">
              <img
                src="https://images.pexels.com/photos/12025472/pexels-photo-12025472.jpeg?w=800"
                alt="Custom Design"
                className="w-full h-[400px] lg:h-[500px] object-cover rounded-sm"
              />
              <div className="absolute inset-0 bg-secondary/20 rounded-sm" />
            </div>
            <div className="text-center lg:text-left">
              <span className="text-secondary font-semibold uppercase tracking-widest text-sm">
                Express Yourself
              </span>
              <h2 className="font-heading text-3xl lg:text-5xl font-bold uppercase tracking-tight text-white mt-4">
                Design Your Own FitWear
              </h2>
              <p className="text-slate-300 mt-6 text-lg leading-relaxed">
                Unleash your creativity with our easy-to-use customization tool. Add your own designs, 
                logos, and text to create unique athletic wear that stands out. Perfect for teams, 
                events, or just expressing your personal style.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 mt-8 justify-center lg:justify-start">
                <Link to="/customize">
                  <Button
                    size="lg"
                    className="btn-accent text-lg px-10"
                    data-testid="start-customizing-btn"
                  >
                    Start Customizing
                  </Button>
                </Link>
                <Link to="/about">
                  <Button
                    size="lg"
                    variant="outline"
                    className="border-white text-white hover:bg-white hover:text-slate-900 text-lg px-10"
                  >
                    Learn More
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Products */}
      {featuredProducts.length > 0 && (
        <section className="section-padding bg-white" data-testid="featured-products">
          <div className="container-custom">
            <div className="flex items-center justify-between mb-12">
              <div>
                <h2 className="font-heading text-3xl lg:text-4xl font-bold uppercase tracking-tight text-slate-900">
                  Featured Products
                </h2>
                <p className="text-slate-500 mt-2">Hand-picked favorites for you</p>
              </div>
              <Link to="/shop?is_featured=true">
                <Button variant="outline" data-testid="view-all-featured-btn">
                  View All
                </Button>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-10">
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Why Choose Us */}
      <section className="section-padding bg-slate-50" data-testid="why-choose-us">
        <div className="container-custom">
          <div className="text-center mb-12">
            <h2 className="font-heading text-3xl lg:text-4xl font-bold uppercase tracking-tight text-slate-900">
              Why Choose YourFitWear
            </h2>
            <p className="text-slate-500 mt-3">What makes us different</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div
                key={feature.title}
                className="text-center p-6 bg-white rounded-sm border border-slate-100 hover:border-primary/20 hover:shadow-card-hover transition-all duration-300"
                data-testid={`feature-${index}`}
              >
                <div className="w-16 h-16 mx-auto bg-primary/10 rounded-full flex items-center justify-center text-3xl mb-4">
                  {feature.icon}
                </div>
                <h3 className="font-heading text-xl font-bold uppercase text-slate-900">
                  {feature.title}
                </h3>
                <p className="text-slate-500 mt-2">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Instagram Feed Placeholder */}
      <section className="section-padding bg-white" data-testid="instagram-section">
        <div className="container-custom">
          <div className="text-center mb-12">
            <h2 className="font-heading text-3xl lg:text-4xl font-bold uppercase tracking-tight text-slate-900">
              Follow Us @yourfitwear_official
            </h2>
            <p className="text-slate-500 mt-3">Join our community and share your fitness journey</p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[
              'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=400',
              'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=400',
              'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=400',
              'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=400',
              'https://images.unsplash.com/photo-1581009146145-b5ef050c149a?w=400',
              'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=400',
            ].map((image, index) => (
              <a
                key={index}
                href="https://www.instagram.com/yourfitwear_official"
                target="_blank"
                rel="noopener noreferrer"
                className="group relative aspect-square overflow-hidden"
                data-testid={`instagram-${index}`}
              >
                <img
                  src={image}
                  alt={`Instagram post ${index + 1}`}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/30 transition-colors duration-300 flex items-center justify-center">
                  <span className="text-white opacity-0 group-hover:opacity-100 transition-opacity font-bold">
                    View
                  </span>
                </div>
              </a>
            ))}
          </div>

          <div className="text-center mt-8">
            <a
              href="https://www.instagram.com/yourfitwear_official"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="outline" data-testid="follow-instagram-btn">
                Follow Us on Instagram
              </Button>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
