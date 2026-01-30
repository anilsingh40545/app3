import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Search, ShoppingBag, Heart, User, Menu, X, ChevronDown } from 'lucide-react';
import { useAuthStore, useCartStore, useWishlistStore, useUIStore } from '../../store/useStore';
import { Button } from '../ui/button';
import { Sheet, SheetContent, SheetTrigger } from '../ui/sheet';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';

const LOGO_URL = "https://customer-assets.emergentagent.com/job_fffbc9ba-b504-4343-978c-e29b81663895/artifacts/4o933qov_logo.jpg";

const Header = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  
  const { isAuthenticated, user, logout } = useAuthStore();
  const { items: cartItems, getCartCount } = useCartStore();
  const { items: wishlistItems } = useWishlistStore();
  const { isAnnouncementVisible, hideAnnouncement, openCart, isSearchOpen, toggleSearch, closeSearch } = useUIStore();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
      closeSearch();
    }
  };

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Shop', path: '/shop' },
    { name: 'Customize', path: '/customize' },
    { name: 'About', path: '/about' },
    { name: 'Contact', path: '/contact' },
  ];

  const categories = [
    { name: 'T-Shirts', path: '/shop?category=T-Shirts' },
    { name: 'Hoodies', path: '/shop?category=Hoodies' },
    { name: 'Joggers', path: '/shop?category=Joggers' },
    { name: 'Shorts', path: '/shop?category=Shorts' },
    { name: 'Leggings', path: '/shop?category=Leggings' },
    { name: 'Sports Bras', path: '/shop?category=Sports Bras' },
    { name: 'Accessories', path: '/shop?category=Accessories' },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50">
      {/* Announcement Bar */}
      {isAnnouncementVisible && (
        <div className="bg-primary text-white py-2 px-4 text-center text-sm relative">
          <p className="font-medium">Free Shipping on Orders Above ₹999 | Use Code: WELCOME10 for 10% Off</p>
          <button
            onClick={hideAnnouncement}
            className="absolute right-4 top-1/2 -translate-y-1/2 hover:opacity-70 transition-opacity"
            data-testid="close-announcement-btn"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Header */}
      <div
        className={`transition-all duration-300 ${
          isScrolled
            ? 'bg-white/95 backdrop-blur-md shadow-md'
            : 'bg-white'
        }`}
      >
        <div className="container-custom">
          <div className="flex items-center justify-between h-16 lg:h-20">
            {/* Mobile Menu */}
            <Sheet>
              <SheetTrigger asChild className="lg:hidden">
                <Button variant="ghost" size="icon" data-testid="mobile-menu-btn">
                  <Menu className="w-6 h-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[300px] p-0">
                <div className="flex flex-col h-full">
                  <div className="p-6 border-b">
                    <img src={LOGO_URL} alt="YourFitWear" className="h-12 object-contain" />
                  </div>
                  <nav className="flex-1 py-4">
                    {navLinks.map((link) => (
                      <Link
                        key={link.path}
                        to={link.path}
                        className={`block px-6 py-3 text-lg font-medium transition-colors hover:bg-slate-50 hover:text-primary ${
                          location.pathname === link.path ? 'text-primary bg-primary-50' : 'text-slate-800'
                        }`}
                        data-testid={`mobile-nav-${link.name.toLowerCase()}`}
                      >
                        {link.name}
                      </Link>
                    ))}
                    <div className="px-6 py-3">
                      <p className="text-sm font-semibold text-slate-400 uppercase tracking-wide mb-2">Categories</p>
                      {categories.map((cat) => (
                        <Link
                          key={cat.path}
                          to={cat.path}
                          className="block py-2 text-slate-600 hover:text-primary transition-colors"
                          data-testid={`mobile-cat-${cat.name.toLowerCase().replace(' ', '-')}`}
                        >
                          {cat.name}
                        </Link>
                      ))}
                    </div>
                  </nav>
                  {isAuthenticated ? (
                    <div className="p-6 border-t">
                      <p className="text-sm text-slate-500 mb-2">Logged in as</p>
                      <p className="font-medium text-slate-800">{user?.name}</p>
                      <Button
                        variant="outline"
                        className="w-full mt-4"
                        onClick={logout}
                        data-testid="mobile-logout-btn"
                      >
                        Logout
                      </Button>
                    </div>
                  ) : (
                    <div className="p-6 border-t">
                      <Link to="/login">
                        <Button className="w-full mb-2" data-testid="mobile-login-btn">Login</Button>
                      </Link>
                      <Link to="/register">
                        <Button variant="outline" className="w-full" data-testid="mobile-register-btn">Register</Button>
                      </Link>
                    </div>
                  )}
                </div>
              </SheetContent>
            </Sheet>

            {/* Logo */}
            <Link to="/" className="flex-shrink-0" data-testid="logo-link">
              <img
                src={LOGO_URL}
                alt="YourFitWear"
                className="h-10 lg:h-14 object-contain"
              />
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden lg:flex items-center space-x-8">
              {navLinks.map((link) => (
                link.name === 'Shop' ? (
                  <DropdownMenu key={link.path}>
                    <DropdownMenuTrigger asChild>
                      <button
                        className={`flex items-center text-sm font-semibold uppercase tracking-wide transition-colors hover:text-primary ${
                          location.pathname.startsWith('/shop') ? 'text-primary' : 'text-slate-700'
                        }`}
                        data-testid="nav-shop-dropdown"
                      >
                        Shop <ChevronDown className="w-4 h-4 ml-1" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-48">
                      <DropdownMenuItem asChild>
                        <Link to="/shop" className="cursor-pointer" data-testid="nav-shop-all">All Products</Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      {categories.map((cat) => (
                        <DropdownMenuItem key={cat.path} asChild>
                          <Link to={cat.path} className="cursor-pointer" data-testid={`nav-cat-${cat.name.toLowerCase().replace(' ', '-')}`}>
                            {cat.name}
                          </Link>
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                ) : (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={`text-sm font-semibold uppercase tracking-wide transition-colors hover:text-primary ${
                      location.pathname === link.path ? 'text-primary' : 'text-slate-700'
                    }`}
                    data-testid={`nav-${link.name.toLowerCase()}`}
                  >
                    {link.name}
                  </Link>
                )
              ))}
            </nav>

            {/* Right Actions */}
            <div className="flex items-center space-x-2 lg:space-x-4">
              {/* Search */}
              <div className="relative">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={toggleSearch}
                  data-testid="search-toggle-btn"
                >
                  <Search className="w-5 h-5" />
                </Button>
                {isSearchOpen && (
                  <div className="absolute right-0 top-full mt-2 w-72 lg:w-96 animate-fade-in">
                    <form onSubmit={handleSearch} className="relative">
                      <input
                        type="text"
                        placeholder="Search products..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full px-4 py-3 pr-12 rounded-sm border border-slate-200 bg-white shadow-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                        autoFocus
                        data-testid="search-input"
                      />
                      <button
                        type="submit"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary"
                        data-testid="search-submit-btn"
                      >
                        <Search className="w-5 h-5" />
                      </button>
                    </form>
                  </div>
                )}
              </div>

              {/* User Account */}
              {isAuthenticated ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" data-testid="user-menu-btn">
                      <User className="w-5 h-5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <div className="px-3 py-2 border-b">
                      <p className="text-sm font-medium">{user?.name}</p>
                      <p className="text-xs text-slate-500">{user?.email}</p>
                    </div>
                    <DropdownMenuItem asChild>
                      <Link to="/account" className="cursor-pointer" data-testid="nav-account">My Account</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/account/orders" className="cursor-pointer" data-testid="nav-orders">My Orders</Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/account/wishlist" className="cursor-pointer" data-testid="nav-wishlist">Wishlist</Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={logout} className="cursor-pointer text-red-600" data-testid="logout-btn">
                      Logout
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Link to="/login">
                  <Button variant="ghost" size="icon" data-testid="login-btn">
                    <User className="w-5 h-5" />
                  </Button>
                </Link>
              )}

              {/* Wishlist */}
              <Link to={isAuthenticated ? "/account/wishlist" : "/login"} className="relative">
                <Button variant="ghost" size="icon" data-testid="wishlist-btn">
                  <Heart className="w-5 h-5" />
                  {wishlistItems.length > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-accent text-white text-xs font-bold rounded-full flex items-center justify-center">
                      {wishlistItems.length}
                    </span>
                  )}
                </Button>
              </Link>

              {/* Cart */}
              <Link to="/cart" className="relative">
                <Button variant="ghost" size="icon" data-testid="cart-btn">
                  <ShoppingBag className="w-5 h-5" />
                  {getCartCount() > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-white text-xs font-bold rounded-full flex items-center justify-center">
                      {getCartCount()}
                    </span>
                  )}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
