import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Youtube, MessageCircle, Send, Phone, Mail, MapPin } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { toast } from 'sonner';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const LOGO_URL = "https://customer-assets.emergentagent.com/job_fffbc9ba-b504-4343-978c-e29b81663895/artifacts/4o933qov_logo.jpg";

const Footer = () => {
  const [email, setEmail] = useState('');
  const [isSubscribing, setIsSubscribing] = useState(false);

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error('Please enter your email address');
      return;
    }

    setIsSubscribing(true);
    try {
      const response = await axios.post(`${API}/newsletter/subscribe`, { email });
      toast.success(response.data.message);
      setEmail('');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Subscription failed');
    } finally {
      setIsSubscribing(false);
    }
  };

  const quickLinks = [
    { name: 'Shop All', path: '/shop' },
    { name: 'Customize', path: '/customize' },
    { name: 'About Us', path: '/about' },
    { name: 'Contact', path: '/contact' },
    { name: 'Track Order', path: '/account/orders' },
    { name: 'Size Guide', path: '/size-guide' },
  ];

  const customerService = [
    { name: 'Shipping & Returns', path: '/shipping-returns' },
    { name: 'Privacy Policy', path: '/privacy-policy' },
    { name: 'Terms & Conditions', path: '/terms' },
    { name: 'FAQ', path: '/contact#faq' },
    { name: 'Refund Policy', path: '/refund-policy' },
  ];

  const socialLinks = [
    { name: 'Instagram', icon: Instagram, url: 'https://www.instagram.com/yourfitwear_official', color: 'hover:text-pink-500' },
    { name: 'YouTube', icon: Youtube, url: 'https://www.youtube.com/@yourfitwear_official', color: 'hover:text-red-500' },
    { name: 'WhatsApp', icon: MessageCircle, url: 'https://wa.me/919876543210', color: 'hover:text-green-500' },
  ];

  return (
    <footer className="bg-slate-900 text-white">
      {/* Newsletter Section */}
      <div className="bg-primary py-12">
        <div className="container-custom">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="text-center md:text-left">
              <h3 className="font-heading text-2xl lg:text-3xl font-bold uppercase tracking-tight">
                Get 10% Off Your First Order
              </h3>
              <p className="text-white/80 mt-2">Subscribe to our newsletter for exclusive deals and updates</p>
            </div>
            <form onSubmit={handleSubscribe} className="flex w-full md:w-auto gap-2">
              <Input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder:text-white/60 min-w-[250px] focus:bg-white/20"
                data-testid="newsletter-email-input"
              />
              <Button
                type="submit"
                variant="secondary"
                className="bg-white text-primary hover:bg-white/90 whitespace-nowrap"
                disabled={isSubscribing}
                data-testid="newsletter-subscribe-btn"
              >
                {isSubscribing ? 'Subscribing...' : 'Subscribe'}
                <Send className="w-4 h-4 ml-2" />
              </Button>
            </form>
          </div>
        </div>
      </div>

      {/* Main Footer */}
      <div className="py-16">
        <div className="container-custom">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
            {/* Brand Column */}
            <div>
              <img src={LOGO_URL} alt="YourFitWear" className="h-16 object-contain mb-6 brightness-0 invert" />
              <p className="text-slate-400 mb-6 leading-relaxed">
                Your destination for trending and customized athletic wear. Elevate your fitness journey with premium quality activewear.
              </p>
              <div className="flex space-x-4">
                {socialLinks.map((social) => (
                  <a
                    key={social.name}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`p-2 bg-slate-800 rounded-sm text-slate-400 transition-colors ${social.color}`}
                    data-testid={`social-${social.name.toLowerCase()}`}
                  >
                    <social.icon className="w-5 h-5" />
                  </a>
                ))}
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="font-heading text-lg font-bold uppercase tracking-wide mb-6">Quick Links</h4>
              <ul className="space-y-3">
                {quickLinks.map((link) => (
                  <li key={link.path}>
                    <Link
                      to={link.path}
                      className="text-slate-400 hover:text-white transition-colors"
                      data-testid={`footer-${link.name.toLowerCase().replace(' ', '-')}`}
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Customer Service */}
            <div>
              <h4 className="font-heading text-lg font-bold uppercase tracking-wide mb-6">Customer Service</h4>
              <ul className="space-y-3">
                {customerService.map((link) => (
                  <li key={link.path}>
                    <Link
                      to={link.path}
                      className="text-slate-400 hover:text-white transition-colors"
                      data-testid={`footer-${link.name.toLowerCase().replace(/[& ]/g, '-')}`}
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact Info */}
            <div>
              <h4 className="font-heading text-lg font-bold uppercase tracking-wide mb-6">Contact Us</h4>
              <ul className="space-y-4">
                <li className="flex items-start space-x-3">
                  <Mail className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                  <span className="text-slate-400">support@yourfitwear.com</span>
                </li>
                <li className="flex items-start space-x-3">
                  <Phone className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                  <span className="text-slate-400">+91 98765 43210</span>
                </li>
                <li className="flex items-start space-x-3">
                  <MapPin className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                  <span className="text-slate-400">Mumbai, Maharashtra, India</span>
                </li>
              </ul>

              {/* Payment Methods */}
              <div className="mt-8">
                <p className="text-sm text-slate-500 mb-3">Secure Payment Options</p>
                <div className="flex items-center space-x-3 text-slate-400">
                  <div className="px-3 py-1 bg-slate-800 rounded text-xs font-medium">VISA</div>
                  <div className="px-3 py-1 bg-slate-800 rounded text-xs font-medium">MC</div>
                  <div className="px-3 py-1 bg-slate-800 rounded text-xs font-medium">UPI</div>
                  <div className="px-3 py-1 bg-slate-800 rounded text-xs font-medium">COD</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-slate-800 py-6">
        <div className="container-custom">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-slate-500 text-sm">
              © 2026 YourFitWear. All Rights Reserved.
            </p>
            <div className="flex items-center space-x-6 text-sm text-slate-500">
              <Link to="/privacy-policy" className="hover:text-white transition-colors">Privacy</Link>
              <Link to="/terms" className="hover:text-white transition-colors">Terms</Link>
              <Link to="/sitemap" className="hover:text-white transition-colors">Sitemap</Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
