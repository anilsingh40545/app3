import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, Grid3X3, LayoutList, X, ChevronDown } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Checkbox } from '../components/ui/checkbox';
import { Slider } from '../components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '../components/ui/sheet';
import ProductCard from '../components/common/ProductCard';
import axios from 'axios';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const categories = ['T-Shirts', 'Hoodies', 'Joggers', 'Shorts', 'Leggings', 'Sports Bras', 'Accessories'];
const genders = ['men', 'women', 'unisex'];
const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

const ShopPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  
  // Filter states
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedGenders, setSelectedGenders] = useState([]);
  const [selectedSizes, setSelectedSizes] = useState([]);
  const [priceRange, setPriceRange] = useState([0, 5000]);
  const [inStock, setInStock] = useState(false);
  const [sortBy, setSortBy] = useState('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(24);

  // Initialize filters from URL
  useEffect(() => {
    const category = searchParams.get('category');
    const gender = searchParams.get('gender');
    const search = searchParams.get('search');
    const sort = searchParams.get('sort_by');

    if (category) setSelectedCategories([category]);
    if (gender) setSelectedGenders([gender]);
    if (sort) setSortBy(sort);
  }, []);

  // Fetch products
  useEffect(() => {
    const fetchProducts = async () => {
      setIsLoading(true);
      try {
        const params = new URLSearchParams();
        
        if (selectedCategories.length === 1) params.set('category', selectedCategories[0]);
        if (selectedGenders.length === 1) params.set('gender', selectedGenders[0]);
        if (selectedSizes.length > 0) params.set('sizes', selectedSizes.join(','));
        if (priceRange[0] > 0) params.set('min_price', priceRange[0]);
        if (priceRange[1] < 5000) params.set('max_price', priceRange[1]);
        if (inStock) params.set('in_stock', 'true');
        params.set('sort_by', sortBy);
        params.set('page', currentPage);
        params.set('limit', itemsPerPage);
        
        const searchQuery = searchParams.get('search');
        if (searchQuery) params.set('search', searchQuery);

        const [productsRes, countRes] = await Promise.all([
          axios.get(`${API}/products?${params.toString()}`),
          axios.get(`${API}/products/count?${params.toString()}`),
        ]);

        setProducts(productsRes.data);
        setTotalCount(countRes.data.count);
      } catch (error) {
        console.error('Failed to fetch products:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProducts();
  }, [selectedCategories, selectedGenders, selectedSizes, priceRange, inStock, sortBy, currentPage, itemsPerPage, searchParams]);

  const toggleCategory = (category) => {
    setSelectedCategories((prev) =>
      prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category]
    );
    setCurrentPage(1);
  };

  const toggleGender = (gender) => {
    setSelectedGenders((prev) =>
      prev.includes(gender) ? prev.filter((g) => g !== gender) : [...prev, gender]
    );
    setCurrentPage(1);
  };

  const toggleSize = (size) => {
    setSelectedSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setSelectedCategories([]);
    setSelectedGenders([]);
    setSelectedSizes([]);
    setPriceRange([0, 5000]);
    setInStock(false);
    setSearchParams({});
    setCurrentPage(1);
  };

  const hasActiveFilters = selectedCategories.length > 0 || selectedGenders.length > 0 || selectedSizes.length > 0 || priceRange[0] > 0 || priceRange[1] < 5000 || inStock;

  const totalPages = Math.ceil(totalCount / itemsPerPage);

  const FilterContent = () => (
    <div className="space-y-8">
      {/* Categories */}
      <div>
        <h3 className="font-heading font-bold uppercase text-slate-900 mb-4">Category</h3>
        <div className="space-y-3">
          {categories.map((category) => (
            <label key={category} className="flex items-center space-x-3 cursor-pointer group">
              <Checkbox
                checked={selectedCategories.includes(category)}
                onCheckedChange={() => toggleCategory(category)}
                data-testid={`filter-category-${category.toLowerCase().replace(' ', '-')}`}
              />
              <span className="text-slate-600 group-hover:text-primary transition-colors">
                {category}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Gender */}
      <div>
        <h3 className="font-heading font-bold uppercase text-slate-900 mb-4">Gender</h3>
        <div className="space-y-3">
          {genders.map((gender) => (
            <label key={gender} className="flex items-center space-x-3 cursor-pointer group">
              <Checkbox
                checked={selectedGenders.includes(gender)}
                onCheckedChange={() => toggleGender(gender)}
                data-testid={`filter-gender-${gender}`}
              />
              <span className="text-slate-600 group-hover:text-primary transition-colors capitalize">
                {gender}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Size */}
      <div>
        <h3 className="font-heading font-bold uppercase text-slate-900 mb-4">Size</h3>
        <div className="flex flex-wrap gap-2">
          {sizes.map((size) => (
            <button
              key={size}
              onClick={() => toggleSize(size)}
              className={`px-3 py-2 text-sm font-medium border transition-all ${
                selectedSizes.includes(size)
                  ? 'bg-primary text-white border-primary'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-primary hover:text-primary'
              }`}
              data-testid={`filter-size-${size.toLowerCase()}`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <h3 className="font-heading font-bold uppercase text-slate-900 mb-4">Price Range</h3>
        <div className="px-2">
          <Slider
            value={priceRange}
            min={0}
            max={5000}
            step={100}
            onValueChange={setPriceRange}
            className="mb-4"
            data-testid="filter-price-slider"
          />
          <div className="flex justify-between text-sm text-slate-600">
            <span>₹{priceRange[0]}</span>
            <span>₹{priceRange[1]}</span>
          </div>
        </div>
      </div>

      {/* In Stock */}
      <div>
        <label className="flex items-center space-x-3 cursor-pointer group">
          <Checkbox
            checked={inStock}
            onCheckedChange={setInStock}
            data-testid="filter-in-stock"
          />
          <span className="text-slate-600 group-hover:text-primary transition-colors">
            In Stock Only
          </span>
        </label>
      </div>

      {/* Clear Filters */}
      {hasActiveFilters && (
        <Button
          variant="outline"
          className="w-full"
          onClick={clearFilters}
          data-testid="clear-filters-btn"
        >
          Clear All Filters
        </Button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Page Header */}
      <div className="bg-white border-b">
        <div className="container-custom py-8">
          <h1 className="font-heading text-3xl lg:text-4xl font-bold uppercase tracking-tight text-slate-900">
            {searchParams.get('search') ? `Search: "${searchParams.get('search')}"` : 'Shop All Products'}
          </h1>
          <p className="text-slate-500 mt-2">{totalCount} products found</p>
        </div>
      </div>

      <div className="container-custom py-8">
        <div className="flex gap-8">
          {/* Desktop Filter Sidebar */}
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <div className="sticky top-32 bg-white p-6 rounded-sm border border-slate-200">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-heading text-xl font-bold uppercase">Filters</h2>
                <Filter className="w-5 h-5 text-slate-400" />
              </div>
              <FilterContent />
            </div>
          </aside>

          {/* Main Content */}
          <div className="flex-1">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6 bg-white p-4 rounded-sm border border-slate-200">
              {/* Mobile Filter Button */}
              <Sheet>
                <SheetTrigger asChild className="lg:hidden">
                  <Button variant="outline" data-testid="mobile-filter-btn">
                    <Filter className="w-4 h-4 mr-2" />
                    Filters
                    {hasActiveFilters && (
                      <span className="ml-2 w-5 h-5 bg-primary text-white text-xs rounded-full flex items-center justify-center">
                        !
                      </span>
                    )}
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-[300px]">
                  <SheetHeader>
                    <SheetTitle className="font-heading uppercase">Filters</SheetTitle>
                  </SheetHeader>
                  <div className="mt-6 overflow-y-auto max-h-[calc(100vh-120px)]">
                    <FilterContent />
                  </div>
                </SheetContent>
              </Sheet>

              {/* Sort & View Options */}
              <div className="flex items-center gap-4">
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-[180px]" data-testid="sort-select">
                    <SelectValue placeholder="Sort by" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Newest</SelectItem>
                    <SelectItem value="price_asc">Price: Low to High</SelectItem>
                    <SelectItem value="price_desc">Price: High to Low</SelectItem>
                    <SelectItem value="rating">Best Rating</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={itemsPerPage.toString()} onValueChange={(v) => setItemsPerPage(Number(v))}>
                  <SelectTrigger className="w-[100px]" data-testid="items-per-page-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="24">24</SelectItem>
                    <SelectItem value="48">48</SelectItem>
                    <SelectItem value="96">96</SelectItem>
                  </SelectContent>
                </Select>

                <div className="hidden sm:flex border rounded-sm overflow-hidden">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-2 ${viewMode === 'grid' ? 'bg-primary text-white' : 'bg-white text-slate-500 hover:bg-slate-50'}`}
                    data-testid="view-grid-btn"
                  >
                    <Grid3X3 className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-2 ${viewMode === 'list' ? 'bg-primary text-white' : 'bg-white text-slate-500 hover:bg-slate-50'}`}
                    data-testid="view-list-btn"
                  >
                    <LayoutList className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Active Filters */}
            {hasActiveFilters && (
              <div className="flex flex-wrap items-center gap-2 mb-6">
                <span className="text-sm text-slate-500">Active filters:</span>
                {selectedCategories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => toggleCategory(cat)}
                    className="flex items-center gap-1 px-3 py-1 bg-primary/10 text-primary text-sm rounded-full hover:bg-primary/20"
                  >
                    {cat}
                    <X className="w-3 h-3" />
                  </button>
                ))}
                {selectedGenders.map((gender) => (
                  <button
                    key={gender}
                    onClick={() => toggleGender(gender)}
                    className="flex items-center gap-1 px-3 py-1 bg-primary/10 text-primary text-sm rounded-full hover:bg-primary/20 capitalize"
                  >
                    {gender}
                    <X className="w-3 h-3" />
                  </button>
                ))}
                {selectedSizes.map((size) => (
                  <button
                    key={size}
                    onClick={() => toggleSize(size)}
                    className="flex items-center gap-1 px-3 py-1 bg-primary/10 text-primary text-sm rounded-full hover:bg-primary/20"
                  >
                    Size: {size}
                    <X className="w-3 h-3" />
                  </button>
                ))}
              </div>
            )}

            {/* Products Grid */}
            {isLoading ? (
              <div className={`grid gap-6 ${viewMode === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'}`}>
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="aspect-[3/4] bg-slate-200 rounded" />
                    <div className="h-4 bg-slate-200 rounded mt-4 w-3/4" />
                    <div className="h-4 bg-slate-200 rounded mt-2 w-1/2" />
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-xl text-slate-500 mb-4">No products found</p>
                <Button onClick={clearFilters} data-testid="no-results-clear-filters">
                  Clear Filters
                </Button>
              </div>
            ) : (
              <div
                className={`grid gap-6 ${
                  viewMode === 'grid' ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1'
                }`}
                data-testid="products-grid"
              >
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} showQuickView />
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-12">
                <Button
                  variant="outline"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  data-testid="pagination-prev"
                >
                  Previous
                </Button>
                {[...Array(Math.min(5, totalPages))].map((_, i) => {
                  const page = i + 1;
                  return (
                    <Button
                      key={page}
                      variant={currentPage === page ? 'default' : 'outline'}
                      onClick={() => setCurrentPage(page)}
                      className="w-10"
                      data-testid={`pagination-${page}`}
                    >
                      {page}
                    </Button>
                  );
                })}
                {totalPages > 5 && <span className="text-slate-400">...</span>}
                <Button
                  variant="outline"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  data-testid="pagination-next"
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ShopPage;
