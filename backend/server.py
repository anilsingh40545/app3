from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
from jose import jwt, JWTError
import razorpay
import hmac
import hashlib

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'yourfitwear-super-secret-key-2026')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24 * 7  # 7 days

# Razorpay Configuration (optional - will be set later)
RAZORPAY_KEY_ID = os.environ.get('RAZORPAY_KEY_ID', '')
RAZORPAY_KEY_SECRET = os.environ.get('RAZORPAY_KEY_SECRET', '')

razorpay_client = None
if RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET:
    razorpay_client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))

# Create the main app
app = FastAPI(title="YourFitWear API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer(auto_error=False)

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ==================== MODELS ====================

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    phone: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    email: str
    name: str
    phone: Optional[str] = None
    created_at: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class AddressCreate(BaseModel):
    full_name: str
    phone: str
    address_line1: str
    address_line2: Optional[str] = None
    city: str
    state: str
    pincode: str
    country: str = "India"
    is_default: bool = False

class AddressResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    full_name: str
    phone: str
    address_line1: str
    address_line2: Optional[str] = None
    city: str
    state: str
    pincode: str
    country: str
    is_default: bool

class ProductCreate(BaseModel):
    name: str
    description: str
    short_description: Optional[str] = None
    price: float
    compare_price: Optional[float] = None
    category: str
    subcategory: Optional[str] = None
    gender: str  # men, women, unisex
    sizes: List[str]
    colors: List[dict]  # [{name: "Black", hex: "#000000"}]
    images: List[str]
    stock: int = 100
    sku: Optional[str] = None
    material: Optional[str] = None
    care_instructions: Optional[str] = None
    is_featured: bool = False
    is_trending: bool = False
    is_customizable: bool = False
    tags: List[str] = []

class ProductResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    name: str
    description: str
    short_description: Optional[str] = None
    price: float
    compare_price: Optional[float] = None
    category: str
    subcategory: Optional[str] = None
    gender: str
    sizes: List[str]
    colors: List[dict]
    images: List[str]
    stock: int
    sku: Optional[str] = None
    material: Optional[str] = None
    care_instructions: Optional[str] = None
    is_featured: bool
    is_trending: bool
    is_customizable: bool
    tags: List[str]
    average_rating: float = 0
    review_count: int = 0
    created_at: str

class CartItemCreate(BaseModel):
    product_id: str
    quantity: int = 1
    size: str
    color: str
    customization: Optional[dict] = None

class CartItemResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    product_id: str
    product: Optional[ProductResponse] = None
    quantity: int
    size: str
    color: str
    customization: Optional[dict] = None

class WishlistItemCreate(BaseModel):
    product_id: str

class ReviewCreate(BaseModel):
    product_id: str
    rating: int  # 1-5
    title: Optional[str] = None
    comment: str
    images: List[str] = []

class ReviewResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    product_id: str
    user_id: str
    user_name: str
    rating: int
    title: Optional[str] = None
    comment: str
    images: List[str]
    is_verified: bool = False
    helpful_count: int = 0
    created_at: str

class OrderCreate(BaseModel):
    address_id: str
    shipping_method: str  # standard, express
    payment_method: str  # razorpay, cod
    coupon_code: Optional[str] = None

class OrderItemResponse(BaseModel):
    product_id: str
    product_name: str
    product_image: str
    quantity: int
    size: str
    color: str
    price: float
    customization: Optional[dict] = None

class OrderResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    user_id: str
    order_number: str
    items: List[OrderItemResponse]
    subtotal: float
    shipping_cost: float
    discount: float
    tax: float
    total: float
    address: dict
    shipping_method: str
    payment_method: str
    payment_status: str  # pending, paid, failed
    order_status: str  # processing, confirmed, shipped, delivered, cancelled
    razorpay_order_id: Optional[str] = None
    tracking_number: Optional[str] = None
    created_at: str
    updated_at: str

class CouponCreate(BaseModel):
    code: str
    discount_type: str  # percentage, fixed
    discount_value: float
    min_order_amount: float = 0
    max_discount: Optional[float] = None
    expires_at: Optional[str] = None
    usage_limit: Optional[int] = None
    is_active: bool = True

class CouponResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str
    code: str
    discount_type: str
    discount_value: float
    min_order_amount: float
    max_discount: Optional[float] = None
    expires_at: Optional[str] = None
    usage_limit: Optional[int] = None
    usage_count: int = 0
    is_active: bool

class ContactFormCreate(BaseModel):
    name: str
    email: EmailStr
    phone: Optional[str] = None
    subject: str
    message: str

class NewsletterSubscribe(BaseModel):
    email: EmailStr

# ==================== HELPER FUNCTIONS ====================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_optional_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        return None
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("sub")
        if user_id:
            user = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
            return user
    except:
        pass
    return None

def generate_order_number():
    import random
    import string
    return 'YFW' + ''.join(random.choices(string.ascii_uppercase + string.digits, k=8))

# ==================== AUTH ROUTES ====================

@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    hashed_pw = hash_password(user_data.password)
    now = datetime.now(timezone.utc).isoformat()
    
    user_doc = {
        "id": user_id,
        "email": user_data.email,
        "password": hashed_pw,
        "name": user_data.name,
        "phone": user_data.phone,
        "created_at": now
    }
    await db.users.insert_one(user_doc)
    
    # Create empty cart for user
    await db.carts.insert_one({"user_id": user_id, "items": []})
    
    access_token = create_access_token({"sub": user_id, "email": user_data.email})
    
    return TokenResponse(
        access_token=access_token,
        user=UserResponse(
            id=user_id,
            email=user_data.email,
            name=user_data.name,
            phone=user_data.phone,
            created_at=now
        )
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    access_token = create_access_token({"sub": user["id"], "email": user["email"]})
    
    return TokenResponse(
        access_token=access_token,
        user=UserResponse(
            id=user["id"],
            email=user["email"],
            name=user["name"],
            phone=user.get("phone"),
            created_at=user["created_at"]
        )
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    return UserResponse(**current_user)

@api_router.put("/auth/me", response_model=UserResponse)
async def update_me(name: str = None, phone: str = None, current_user: dict = Depends(get_current_user)):
    updates = {}
    if name:
        updates["name"] = name
    if phone:
        updates["phone"] = phone
    if updates:
        await db.users.update_one({"id": current_user["id"]}, {"$set": updates})
        current_user.update(updates)
    return UserResponse(**current_user)

# ==================== ADDRESS ROUTES ====================

@api_router.post("/addresses", response_model=AddressResponse)
async def create_address(address: AddressCreate, current_user: dict = Depends(get_current_user)):
    address_id = str(uuid.uuid4())
    
    # If this is set as default, unset other defaults
    if address.is_default:
        await db.addresses.update_many(
            {"user_id": current_user["id"]},
            {"$set": {"is_default": False}}
        )
    
    address_doc = {
        "id": address_id,
        "user_id": current_user["id"],
        **address.model_dump()
    }
    await db.addresses.insert_one(address_doc)
    
    return AddressResponse(**address_doc)

@api_router.get("/addresses", response_model=List[AddressResponse])
async def get_addresses(current_user: dict = Depends(get_current_user)):
    addresses = await db.addresses.find({"user_id": current_user["id"]}, {"_id": 0}).to_list(100)
    return [AddressResponse(**addr) for addr in addresses]

@api_router.put("/addresses/{address_id}", response_model=AddressResponse)
async def update_address(address_id: str, address: AddressCreate, current_user: dict = Depends(get_current_user)):
    existing = await db.addresses.find_one({"id": address_id, "user_id": current_user["id"]})
    if not existing:
        raise HTTPException(status_code=404, detail="Address not found")
    
    if address.is_default:
        await db.addresses.update_many(
            {"user_id": current_user["id"]},
            {"$set": {"is_default": False}}
        )
    
    await db.addresses.update_one({"id": address_id}, {"$set": address.model_dump()})
    updated = await db.addresses.find_one({"id": address_id}, {"_id": 0})
    return AddressResponse(**updated)

@api_router.delete("/addresses/{address_id}")
async def delete_address(address_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.addresses.delete_one({"id": address_id, "user_id": current_user["id"]})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Address not found")
    return {"message": "Address deleted"}

# ==================== PRODUCT ROUTES ====================

@api_router.post("/products", response_model=ProductResponse)
async def create_product(product: ProductCreate):
    product_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    product_doc = {
        "id": product_id,
        **product.model_dump(),
        "sku": product.sku or f"YFW-{product_id[:8].upper()}",
        "average_rating": 0,
        "review_count": 0,
        "created_at": now
    }
    await db.products.insert_one(product_doc)
    
    return ProductResponse(**product_doc)

@api_router.get("/products", response_model=List[ProductResponse])
async def get_products(
    category: Optional[str] = None,
    gender: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    sizes: Optional[str] = None,  # comma-separated
    colors: Optional[str] = None,  # comma-separated
    in_stock: Optional[bool] = None,
    is_featured: Optional[bool] = None,
    is_trending: Optional[bool] = None,
    search: Optional[str] = None,
    sort_by: Optional[str] = "newest",  # newest, price_asc, price_desc, rating
    page: int = 1,
    limit: int = 24
):
    query = {}
    
    if category:
        query["category"] = category
    if gender:
        query["gender"] = gender
    if min_price is not None:
        query["price"] = {"$gte": min_price}
    if max_price is not None:
        query.setdefault("price", {})["$lte"] = max_price
    if sizes:
        size_list = sizes.split(",")
        query["sizes"] = {"$in": size_list}
    if colors:
        color_list = colors.split(",")
        query["colors.name"] = {"$in": color_list}
    if in_stock:
        query["stock"] = {"$gt": 0}
    if is_featured:
        query["is_featured"] = True
    if is_trending:
        query["is_trending"] = True
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}},
            {"tags": {"$in": [search.lower()]}}
        ]
    
    # Sorting
    sort_options = {
        "newest": [("created_at", -1)],
        "price_asc": [("price", 1)],
        "price_desc": [("price", -1)],
        "rating": [("average_rating", -1)]
    }
    sort = sort_options.get(sort_by, [("created_at", -1)])
    
    skip = (page - 1) * limit
    
    products = await db.products.find(query, {"_id": 0}).sort(sort).skip(skip).limit(limit).to_list(limit)
    return [ProductResponse(**p) for p in products]

@api_router.get("/products/count")
async def get_products_count(
    category: Optional[str] = None,
    gender: Optional[str] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    search: Optional[str] = None
):
    query = {}
    if category:
        query["category"] = category
    if gender:
        query["gender"] = gender
    if min_price is not None:
        query["price"] = {"$gte": min_price}
    if max_price is not None:
        query.setdefault("price", {})["$lte"] = max_price
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}}
        ]
    
    count = await db.products.count_documents(query)
    return {"count": count}

@api_router.get("/products/featured", response_model=List[ProductResponse])
async def get_featured_products(limit: int = 8):
    products = await db.products.find({"is_featured": True}, {"_id": 0}).limit(limit).to_list(limit)
    return [ProductResponse(**p) for p in products]

@api_router.get("/products/trending", response_model=List[ProductResponse])
async def get_trending_products(limit: int = 12):
    products = await db.products.find({"is_trending": True}, {"_id": 0}).limit(limit).to_list(limit)
    return [ProductResponse(**p) for p in products]

@api_router.get("/products/categories")
async def get_categories():
    categories = await db.products.distinct("category")
    return {"categories": categories}

@api_router.get("/products/{product_id}", response_model=ProductResponse)
async def get_product(product_id: str):
    product = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return ProductResponse(**product)

@api_router.put("/products/{product_id}", response_model=ProductResponse)
async def update_product(product_id: str, product: ProductCreate):
    existing = await db.products.find_one({"id": product_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Product not found")
    
    await db.products.update_one({"id": product_id}, {"$set": product.model_dump()})
    updated = await db.products.find_one({"id": product_id}, {"_id": 0})
    return ProductResponse(**updated)

@api_router.delete("/products/{product_id}")
async def delete_product(product_id: str):
    result = await db.products.delete_one({"id": product_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    return {"message": "Product deleted"}

# ==================== CART ROUTES ====================

@api_router.get("/cart")
async def get_cart(current_user: dict = Depends(get_current_user)):
    cart = await db.carts.find_one({"user_id": current_user["id"]}, {"_id": 0})
    if not cart:
        cart = {"user_id": current_user["id"], "items": []}
        await db.carts.insert_one(cart)
    
    # Populate product details
    populated_items = []
    for item in cart.get("items", []):
        product = await db.products.find_one({"id": item["product_id"]}, {"_id": 0})
        if product:
            item["product"] = product
            populated_items.append(item)
    
    return {"items": populated_items}

@api_router.post("/cart/add")
async def add_to_cart(item: CartItemCreate, current_user: dict = Depends(get_current_user)):
    cart = await db.carts.find_one({"user_id": current_user["id"]})
    if not cart:
        cart = {"user_id": current_user["id"], "items": []}
        await db.carts.insert_one(cart)
    
    # Check if product exists
    product = await db.products.find_one({"id": item.product_id})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Check if item already in cart with same size/color
    items = cart.get("items", [])
    existing_idx = None
    for idx, cart_item in enumerate(items):
        if (cart_item["product_id"] == item.product_id and 
            cart_item["size"] == item.size and 
            cart_item["color"] == item.color):
            existing_idx = idx
            break
    
    if existing_idx is not None:
        items[existing_idx]["quantity"] += item.quantity
    else:
        cart_item_doc = {
            "id": str(uuid.uuid4()),
            **item.model_dump()
        }
        items.append(cart_item_doc)
    
    await db.carts.update_one(
        {"user_id": current_user["id"]},
        {"$set": {"items": items}}
    )
    
    return {"message": "Item added to cart", "item_count": len(items)}

@api_router.put("/cart/update/{item_id}")
async def update_cart_item(item_id: str, quantity: int, current_user: dict = Depends(get_current_user)):
    cart = await db.carts.find_one({"user_id": current_user["id"]})
    if not cart:
        raise HTTPException(status_code=404, detail="Cart not found")
    
    items = cart.get("items", [])
    for item in items:
        if item["id"] == item_id:
            if quantity <= 0:
                items.remove(item)
            else:
                item["quantity"] = quantity
            break
    
    await db.carts.update_one(
        {"user_id": current_user["id"]},
        {"$set": {"items": items}}
    )
    
    return {"message": "Cart updated"}

@api_router.delete("/cart/remove/{item_id}")
async def remove_from_cart(item_id: str, current_user: dict = Depends(get_current_user)):
    cart = await db.carts.find_one({"user_id": current_user["id"]})
    if not cart:
        raise HTTPException(status_code=404, detail="Cart not found")
    
    items = [item for item in cart.get("items", []) if item["id"] != item_id]
    
    await db.carts.update_one(
        {"user_id": current_user["id"]},
        {"$set": {"items": items}}
    )
    
    return {"message": "Item removed from cart"}

@api_router.delete("/cart/clear")
async def clear_cart(current_user: dict = Depends(get_current_user)):
    await db.carts.update_one(
        {"user_id": current_user["id"]},
        {"$set": {"items": []}}
    )
    return {"message": "Cart cleared"}

# ==================== WISHLIST ROUTES ====================

@api_router.get("/wishlist")
async def get_wishlist(current_user: dict = Depends(get_current_user)):
    wishlist = await db.wishlists.find_one({"user_id": current_user["id"]}, {"_id": 0})
    if not wishlist:
        wishlist = {"user_id": current_user["id"], "items": []}
        await db.wishlists.insert_one(wishlist)
    
    # Populate product details
    populated_items = []
    for product_id in wishlist.get("items", []):
        product = await db.products.find_one({"id": product_id}, {"_id": 0})
        if product:
            populated_items.append(ProductResponse(**product))
    
    return {"items": populated_items}

@api_router.post("/wishlist/add/{product_id}")
async def add_to_wishlist(product_id: str, current_user: dict = Depends(get_current_user)):
    product = await db.products.find_one({"id": product_id})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    await db.wishlists.update_one(
        {"user_id": current_user["id"]},
        {"$addToSet": {"items": product_id}},
        upsert=True
    )
    
    return {"message": "Added to wishlist"}

@api_router.delete("/wishlist/remove/{product_id}")
async def remove_from_wishlist(product_id: str, current_user: dict = Depends(get_current_user)):
    await db.wishlists.update_one(
        {"user_id": current_user["id"]},
        {"$pull": {"items": product_id}}
    )
    return {"message": "Removed from wishlist"}

# ==================== REVIEW ROUTES ====================

@api_router.post("/reviews", response_model=ReviewResponse)
async def create_review(review: ReviewCreate, current_user: dict = Depends(get_current_user)):
    # Check if user already reviewed this product
    existing = await db.reviews.find_one({
        "product_id": review.product_id,
        "user_id": current_user["id"]
    })
    if existing:
        raise HTTPException(status_code=400, detail="You have already reviewed this product")
    
    review_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    # Check if user purchased this product
    user_orders = await db.orders.find({
        "user_id": current_user["id"],
        "items.product_id": review.product_id,
        "order_status": "delivered"
    }).to_list(1)
    is_verified = len(user_orders) > 0
    
    review_doc = {
        "id": review_id,
        "user_id": current_user["id"],
        "user_name": current_user["name"],
        **review.model_dump(),
        "is_verified": is_verified,
        "helpful_count": 0,
        "created_at": now
    }
    await db.reviews.insert_one(review_doc)
    
    # Update product average rating
    reviews = await db.reviews.find({"product_id": review.product_id}, {"rating": 1}).to_list(1000)
    if reviews:
        avg_rating = sum(r["rating"] for r in reviews) / len(reviews)
        await db.products.update_one(
            {"id": review.product_id},
            {"$set": {"average_rating": round(avg_rating, 1), "review_count": len(reviews)}}
        )
    
    return ReviewResponse(**review_doc)

@api_router.get("/reviews/{product_id}", response_model=List[ReviewResponse])
async def get_product_reviews(product_id: str, page: int = 1, limit: int = 10):
    skip = (page - 1) * limit
    reviews = await db.reviews.find(
        {"product_id": product_id},
        {"_id": 0}
    ).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    
    return [ReviewResponse(**r) for r in reviews]

@api_router.post("/reviews/{review_id}/helpful")
async def mark_review_helpful(review_id: str):
    await db.reviews.update_one({"id": review_id}, {"$inc": {"helpful_count": 1}})
    return {"message": "Marked as helpful"}

# ==================== COUPON ROUTES ====================

@api_router.post("/coupons", response_model=CouponResponse)
async def create_coupon(coupon: CouponCreate):
    coupon_id = str(uuid.uuid4())
    coupon_doc = {
        "id": coupon_id,
        **coupon.model_dump(),
        "code": coupon.code.upper(),
        "usage_count": 0
    }
    await db.coupons.insert_one(coupon_doc)
    return CouponResponse(**coupon_doc)

@api_router.get("/coupons/validate/{code}")
async def validate_coupon(code: str, subtotal: float = 0):
    coupon = await db.coupons.find_one({"code": code.upper(), "is_active": True}, {"_id": 0})
    if not coupon:
        raise HTTPException(status_code=404, detail="Invalid coupon code")
    
    # Check expiration
    if coupon.get("expires_at"):
        expires = datetime.fromisoformat(coupon["expires_at"])
        if datetime.now(timezone.utc) > expires:
            raise HTTPException(status_code=400, detail="Coupon has expired")
    
    # Check usage limit
    if coupon.get("usage_limit") and coupon["usage_count"] >= coupon["usage_limit"]:
        raise HTTPException(status_code=400, detail="Coupon usage limit reached")
    
    # Check minimum order
    if subtotal < coupon["min_order_amount"]:
        raise HTTPException(
            status_code=400, 
            detail=f"Minimum order amount is ₹{coupon['min_order_amount']}"
        )
    
    # Calculate discount
    if coupon["discount_type"] == "percentage":
        discount = (subtotal * coupon["discount_value"]) / 100
        if coupon.get("max_discount"):
            discount = min(discount, coupon["max_discount"])
    else:
        discount = coupon["discount_value"]
    
    return {
        "valid": True,
        "discount": round(discount, 2),
        "coupon": CouponResponse(**coupon)
    }

# ==================== ORDER ROUTES ====================

@api_router.post("/orders/create")
async def create_order(order_data: OrderCreate, current_user: dict = Depends(get_current_user)):
    # Get cart
    cart = await db.carts.find_one({"user_id": current_user["id"]})
    if not cart or not cart.get("items"):
        raise HTTPException(status_code=400, detail="Cart is empty")
    
    # Get address
    address = await db.addresses.find_one({"id": order_data.address_id, "user_id": current_user["id"]})
    if not address:
        raise HTTPException(status_code=404, detail="Address not found")
    
    # Calculate totals
    items = []
    subtotal = 0
    for cart_item in cart["items"]:
        product = await db.products.find_one({"id": cart_item["product_id"]}, {"_id": 0})
        if product:
            item_total = product["price"] * cart_item["quantity"]
            subtotal += item_total
            items.append({
                "product_id": product["id"],
                "product_name": product["name"],
                "product_image": product["images"][0] if product["images"] else "",
                "quantity": cart_item["quantity"],
                "size": cart_item["size"],
                "color": cart_item["color"],
                "price": product["price"],
                "customization": cart_item.get("customization")
            })
    
    # Calculate shipping
    shipping_cost = 0 if subtotal >= 999 else (149 if order_data.shipping_method == "express" else 49)
    if order_data.payment_method == "cod":
        shipping_cost += 50  # COD charge
    
    # Apply coupon if provided
    discount = 0
    if order_data.coupon_code:
        try:
            coupon_result = await validate_coupon(order_data.coupon_code, subtotal)
            discount = coupon_result["discount"]
            # Increment coupon usage
            await db.coupons.update_one({"code": order_data.coupon_code.upper()}, {"$inc": {"usage_count": 1}})
        except:
            pass
    
    # Calculate tax (18% GST)
    tax = round((subtotal - discount) * 0.18, 2)
    total = round(subtotal + shipping_cost + tax - discount, 2)
    
    order_id = str(uuid.uuid4())
    order_number = generate_order_number()
    now = datetime.now(timezone.utc).isoformat()
    
    # Create Razorpay order if payment method is razorpay
    razorpay_order_id = None
    if order_data.payment_method == "razorpay" and razorpay_client:
        try:
            rp_order = razorpay_client.order.create({
                "amount": int(total * 100),  # Convert to paise
                "currency": "INR",
                "receipt": order_number,
                "payment_capture": 1
            })
            razorpay_order_id = rp_order["id"]
        except Exception as e:
            logger.error(f"Razorpay order creation failed: {e}")
            raise HTTPException(status_code=500, detail="Payment gateway error")
    
    # Remove _id from address before storing
    address_data = {k: v for k, v in address.items() if k != "_id"}
    
    order_doc = {
        "id": order_id,
        "user_id": current_user["id"],
        "order_number": order_number,
        "items": items,
        "subtotal": subtotal,
        "shipping_cost": shipping_cost,
        "discount": discount,
        "tax": tax,
        "total": total,
        "address": address_data,
        "shipping_method": order_data.shipping_method,
        "payment_method": order_data.payment_method,
        "payment_status": "pending",
        "order_status": "processing",
        "razorpay_order_id": razorpay_order_id,
        "tracking_number": None,
        "created_at": now,
        "updated_at": now
    }
    await db.orders.insert_one(order_doc)
    
    # For COD, clear cart immediately
    if order_data.payment_method == "cod":
        await db.carts.update_one({"user_id": current_user["id"]}, {"$set": {"items": []}})
        order_doc["payment_status"] = "pending"
        order_doc["order_status"] = "confirmed"
        await db.orders.update_one(
            {"id": order_id},
            {"$set": {"payment_status": "pending", "order_status": "confirmed"}}
        )
    
    return {
        "order": OrderResponse(**order_doc),
        "razorpay_order_id": razorpay_order_id,
        "razorpay_key": RAZORPAY_KEY_ID if razorpay_order_id else None
    }

@api_router.post("/orders/verify-payment")
async def verify_payment(
    razorpay_order_id: str,
    razorpay_payment_id: str,
    razorpay_signature: str,
    current_user: dict = Depends(get_current_user)
):
    # Verify signature
    if razorpay_client:
        try:
            msg = f"{razorpay_order_id}|{razorpay_payment_id}"
            generated_signature = hmac.new(
                RAZORPAY_KEY_SECRET.encode(),
                msg.encode(),
                hashlib.sha256
            ).hexdigest()
            
            if generated_signature != razorpay_signature:
                raise HTTPException(status_code=400, detail="Invalid payment signature")
        except Exception as e:
            logger.error(f"Signature verification failed: {e}")
            raise HTTPException(status_code=400, detail="Payment verification failed")
    
    # Update order
    now = datetime.now(timezone.utc).isoformat()
    await db.orders.update_one(
        {"razorpay_order_id": razorpay_order_id},
        {"$set": {
            "payment_status": "paid",
            "order_status": "confirmed",
            "razorpay_payment_id": razorpay_payment_id,
            "updated_at": now
        }}
    )
    
    # Clear cart
    await db.carts.update_one({"user_id": current_user["id"]}, {"$set": {"items": []}})
    
    order = await db.orders.find_one({"razorpay_order_id": razorpay_order_id}, {"_id": 0})
    return {"message": "Payment verified", "order": OrderResponse(**order)}

@api_router.get("/orders", response_model=List[OrderResponse])
async def get_orders(
    status: Optional[str] = None,
    page: int = 1,
    limit: int = 10,
    current_user: dict = Depends(get_current_user)
):
    query = {"user_id": current_user["id"]}
    if status:
        query["order_status"] = status
    
    skip = (page - 1) * limit
    orders = await db.orders.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    return [OrderResponse(**o) for o in orders]

@api_router.get("/orders/{order_id}", response_model=OrderResponse)
async def get_order(order_id: str, current_user: dict = Depends(get_current_user)):
    order = await db.orders.find_one({"id": order_id, "user_id": current_user["id"]}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return OrderResponse(**order)

@api_router.put("/orders/{order_id}/cancel")
async def cancel_order(order_id: str, current_user: dict = Depends(get_current_user)):
    order = await db.orders.find_one({"id": order_id, "user_id": current_user["id"]})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order["order_status"] not in ["processing", "confirmed"]:
        raise HTTPException(status_code=400, detail="Order cannot be cancelled")
    
    now = datetime.now(timezone.utc).isoformat()
    await db.orders.update_one(
        {"id": order_id},
        {"$set": {"order_status": "cancelled", "updated_at": now}}
    )
    
    return {"message": "Order cancelled"}

# ==================== CONTACT & NEWSLETTER ROUTES ====================

@api_router.post("/contact")
async def submit_contact_form(form: ContactFormCreate):
    contact_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    
    contact_doc = {
        "id": contact_id,
        **form.model_dump(),
        "status": "pending",
        "created_at": now
    }
    await db.contacts.insert_one(contact_doc)
    
    return {"message": "Thank you for contacting us! We'll get back to you soon."}

@api_router.post("/newsletter/subscribe")
async def subscribe_newsletter(data: NewsletterSubscribe):
    existing = await db.newsletter.find_one({"email": data.email})
    if existing:
        return {"message": "You're already subscribed!"}
    
    now = datetime.now(timezone.utc).isoformat()
    await db.newsletter.insert_one({
        "email": data.email,
        "subscribed_at": now,
        "is_active": True
    })
    
    return {"message": "Successfully subscribed! Enjoy 10% off your first order."}

# ==================== SEED DATA ROUTE ====================

@api_router.post("/seed")
async def seed_database():
    """Seed the database with sample products"""
    
    # Check if products already exist
    existing = await db.products.count_documents({})
    if existing > 0:
        return {"message": f"Database already has {existing} products"}
    
    sample_products = [
        # Men's T-Shirts
        {
            "name": "Performance Pro Tee",
            "description": "Engineered for peak performance, this moisture-wicking t-shirt keeps you cool and dry during intense workouts. Made with premium breathable fabric that moves with your body.",
            "short_description": "High-performance moisture-wicking t-shirt",
            "price": 799,
            "compare_price": 999,
            "category": "T-Shirts",
            "subcategory": "Performance",
            "gender": "men",
            "sizes": ["S", "M", "L", "XL", "XXL"],
            "colors": [
                {"name": "Black", "hex": "#000000"},
                {"name": "Navy", "hex": "#1E3A5F"},
                {"name": "White", "hex": "#FFFFFF"}
            ],
            "images": [
                "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800",
                "https://images.unsplash.com/photo-1503341504253-dff4815485f1?w=800"
            ],
            "stock": 150,
            "material": "92% Polyester, 8% Elastane",
            "care_instructions": "Machine wash cold, tumble dry low",
            "is_featured": True,
            "is_trending": True,
            "is_customizable": True,
            "tags": ["performance", "gym", "training", "breathable"]
        },
        {
            "name": "Urban Flex Hoodie",
            "description": "The perfect blend of style and comfort. This premium hoodie features a soft fleece interior and modern fit that takes you from gym to street effortlessly.",
            "short_description": "Premium fleece hoodie for everyday wear",
            "price": 1499,
            "compare_price": 1999,
            "category": "Hoodies",
            "subcategory": "Casual",
            "gender": "men",
            "sizes": ["S", "M", "L", "XL", "XXL"],
            "colors": [
                {"name": "Charcoal", "hex": "#36454F"},
                {"name": "Royal Blue", "hex": "#2563EB"},
                {"name": "Forest Green", "hex": "#228B22"}
            ],
            "images": [
                "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800",
                "https://images.unsplash.com/photo-1509942774463-acf339cf87d5?w=800"
            ],
            "stock": 100,
            "material": "80% Cotton, 20% Polyester",
            "care_instructions": "Machine wash cold, hang dry",
            "is_featured": True,
            "is_trending": True,
            "is_customizable": True,
            "tags": ["hoodie", "casual", "streetwear", "warm"]
        },
        {
            "name": "Sprint Elite Shorts",
            "description": "Designed for runners and athletes, these lightweight shorts feature a built-in liner, zippered pocket, and 360° reflective details for visibility.",
            "short_description": "Lightweight running shorts with liner",
            "price": 699,
            "compare_price": 899,
            "category": "Shorts",
            "subcategory": "Running",
            "gender": "men",
            "sizes": ["S", "M", "L", "XL"],
            "colors": [
                {"name": "Black", "hex": "#000000"},
                {"name": "Navy", "hex": "#1E3A5F"},
                {"name": "Grey", "hex": "#808080"}
            ],
            "images": [
                "https://images.unsplash.com/photo-1591195853828-11db59a44f6b?w=800",
                "https://images.unsplash.com/photo-1562183241-b937e95585b6?w=800"
            ],
            "stock": 200,
            "material": "100% Recycled Polyester",
            "care_instructions": "Machine wash cold",
            "is_featured": False,
            "is_trending": True,
            "is_customizable": False,
            "tags": ["running", "shorts", "athletic", "lightweight"]
        },
        {
            "name": "Power Fit Joggers",
            "description": "Tapered joggers with a modern silhouette. Features deep pockets, adjustable waistband, and ribbed cuffs for a secure fit during any activity.",
            "short_description": "Tapered fit joggers for training",
            "price": 1199,
            "compare_price": 1499,
            "category": "Joggers",
            "subcategory": "Training",
            "gender": "men",
            "sizes": ["S", "M", "L", "XL", "XXL"],
            "colors": [
                {"name": "Black", "hex": "#000000"},
                {"name": "Olive", "hex": "#808000"},
                {"name": "Burgundy", "hex": "#800020"}
            ],
            "images": [
                "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=800",
                "https://images.unsplash.com/photo-1552902865-b72c031ac5ea?w=800"
            ],
            "stock": 120,
            "material": "70% Cotton, 30% Polyester",
            "care_instructions": "Machine wash cold, tumble dry low",
            "is_featured": True,
            "is_trending": False,
            "is_customizable": True,
            "tags": ["joggers", "training", "comfortable", "casual"]
        },
        # Women's Products
        {
            "name": "Sculpt High-Rise Leggings",
            "description": "Our best-selling leggings with sculpting compression technology. Features a high-rise waist, hidden pocket, and buttery-soft fabric that feels like second skin.",
            "short_description": "High-rise sculpting leggings",
            "price": 1299,
            "compare_price": 1599,
            "category": "Leggings",
            "subcategory": "Training",
            "gender": "women",
            "sizes": ["XS", "S", "M", "L", "XL"],
            "colors": [
                {"name": "Black", "hex": "#000000"},
                {"name": "Deep Purple", "hex": "#301934"},
                {"name": "Coral", "hex": "#FB923C"}
            ],
            "images": [
                "https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=800",
                "https://images.unsplash.com/photo-1538805060514-97d9cc17730c?w=800"
            ],
            "stock": 180,
            "material": "78% Nylon, 22% Elastane",
            "care_instructions": "Machine wash cold, lay flat to dry",
            "is_featured": True,
            "is_trending": True,
            "is_customizable": False,
            "tags": ["leggings", "high-waist", "sculpting", "yoga"]
        },
        {
            "name": "Energy Sports Bra",
            "description": "Medium-support sports bra with removable padding. Features moisture-wicking fabric, wide straps for comfort, and a stylish strappy back design.",
            "short_description": "Medium-support stylish sports bra",
            "price": 799,
            "compare_price": 999,
            "category": "Sports Bras",
            "subcategory": "Medium Support",
            "gender": "women",
            "sizes": ["XS", "S", "M", "L", "XL"],
            "colors": [
                {"name": "Black", "hex": "#000000"},
                {"name": "Blush Pink", "hex": "#FFB6C1"},
                {"name": "Teal", "hex": "#06B6D4"}
            ],
            "images": [
                "https://images.unsplash.com/photo-1571945153237-4929e783af4a?w=800",
                "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800"
            ],
            "stock": 200,
            "material": "88% Nylon, 12% Elastane",
            "care_instructions": "Hand wash recommended, lay flat to dry",
            "is_featured": True,
            "is_trending": True,
            "is_customizable": False,
            "tags": ["sports bra", "medium support", "gym", "yoga"]
        },
        {
            "name": "Flow Crop Top",
            "description": "Versatile crop top perfect for yoga, pilates, or casual wear. Features a relaxed fit, breathable fabric, and flattering cropped length.",
            "short_description": "Breathable crop top for workouts",
            "price": 599,
            "compare_price": 799,
            "category": "T-Shirts",
            "subcategory": "Crop Tops",
            "gender": "women",
            "sizes": ["XS", "S", "M", "L"],
            "colors": [
                {"name": "White", "hex": "#FFFFFF"},
                {"name": "Sage", "hex": "#9DC183"},
                {"name": "Lavender", "hex": "#E6E6FA"}
            ],
            "images": [
                "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800",
                "https://images.unsplash.com/photo-1485968579169-a6e9dc7fc3e5?w=800"
            ],
            "stock": 150,
            "material": "95% Cotton, 5% Elastane",
            "care_instructions": "Machine wash cold",
            "is_featured": False,
            "is_trending": True,
            "is_customizable": True,
            "tags": ["crop top", "yoga", "casual", "breathable"]
        },
        {
            "name": "Zen Yoga Pants",
            "description": "Wide-leg yoga pants with a flowy silhouette. Features a fold-over waistband, soft organic cotton blend, and relaxed fit for ultimate comfort.",
            "short_description": "Wide-leg flowy yoga pants",
            "price": 999,
            "compare_price": 1299,
            "category": "Joggers",
            "subcategory": "Yoga",
            "gender": "women",
            "sizes": ["XS", "S", "M", "L", "XL"],
            "colors": [
                {"name": "Black", "hex": "#000000"},
                {"name": "Heather Grey", "hex": "#9CA3AF"},
                {"name": "Navy", "hex": "#1E3A5F"}
            ],
            "images": [
                "https://images.unsplash.com/photo-1518611012118-696072aa579a?w=800",
                "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800"
            ],
            "stock": 100,
            "material": "60% Organic Cotton, 35% Modal, 5% Elastane",
            "care_instructions": "Machine wash cold, tumble dry low",
            "is_featured": True,
            "is_trending": False,
            "is_customizable": False,
            "tags": ["yoga", "wide-leg", "comfortable", "organic"]
        },
        # Unisex Products
        {
            "name": "Classic Logo Tee",
            "description": "A wardrobe essential featuring the YourFitWear logo. Made from premium cotton with a relaxed fit that works for everyone.",
            "short_description": "Classic logo t-shirt",
            "price": 599,
            "compare_price": None,
            "category": "T-Shirts",
            "subcategory": "Casual",
            "gender": "unisex",
            "sizes": ["XS", "S", "M", "L", "XL", "XXL"],
            "colors": [
                {"name": "White", "hex": "#FFFFFF"},
                {"name": "Black", "hex": "#000000"},
                {"name": "Grey", "hex": "#808080"}
            ],
            "images": [
                "https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800",
                "https://images.unsplash.com/photo-1562157873-818bc0726f68?w=800"
            ],
            "stock": 300,
            "material": "100% Combed Cotton",
            "care_instructions": "Machine wash cold",
            "is_featured": False,
            "is_trending": True,
            "is_customizable": True,
            "tags": ["logo", "classic", "casual", "essential"]
        },
        {
            "name": "Oversized Gym Tank",
            "description": "Relaxed fit tank top with dropped armholes. Perfect for lifting, HIIT, or any high-intensity workout. Breathable mesh back panel.",
            "short_description": "Oversized breathable gym tank",
            "price": 499,
            "compare_price": 699,
            "category": "T-Shirts",
            "subcategory": "Tank Tops",
            "gender": "unisex",
            "sizes": ["S", "M", "L", "XL"],
            "colors": [
                {"name": "Black", "hex": "#000000"},
                {"name": "White", "hex": "#FFFFFF"},
                {"name": "Neon Yellow", "hex": "#FFFF00"}
            ],
            "images": [
                "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800",
                "https://images.unsplash.com/photo-1581009146145-b5ef050c149a?w=800"
            ],
            "stock": 180,
            "material": "100% Polyester",
            "care_instructions": "Machine wash cold",
            "is_featured": False,
            "is_trending": False,
            "is_customizable": True,
            "tags": ["tank", "gym", "oversized", "breathable"]
        },
        {
            "name": "Tech Zip Jacket",
            "description": "Lightweight technical jacket with full zip. Features thumb holes, reflective details, and packable design. Perfect for outdoor training.",
            "short_description": "Lightweight packable training jacket",
            "price": 1799,
            "compare_price": 2299,
            "category": "Hoodies",
            "subcategory": "Jackets",
            "gender": "unisex",
            "sizes": ["S", "M", "L", "XL", "XXL"],
            "colors": [
                {"name": "Black", "hex": "#000000"},
                {"name": "Royal Blue", "hex": "#2563EB"},
                {"name": "Coral", "hex": "#FB923C"}
            ],
            "images": [
                "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800",
                "https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800"
            ],
            "stock": 80,
            "material": "100% Recycled Polyester",
            "care_instructions": "Machine wash cold, hang dry",
            "is_featured": True,
            "is_trending": True,
            "is_customizable": False,
            "tags": ["jacket", "lightweight", "outdoor", "reflective"]
        },
        {
            "name": "Compression Arm Sleeves",
            "description": "Athletic compression arm sleeves for enhanced performance. UV protection, moisture-wicking, and muscle support for intense activities.",
            "short_description": "Performance compression arm sleeves",
            "price": 399,
            "compare_price": 499,
            "category": "Accessories",
            "subcategory": "Compression",
            "gender": "unisex",
            "sizes": ["S", "M", "L"],
            "colors": [
                {"name": "Black", "hex": "#000000"},
                {"name": "White", "hex": "#FFFFFF"}
            ],
            "images": [
                "https://images.unsplash.com/photo-1517836477839-2bd1c9a09ac0?w=800"
            ],
            "stock": 250,
            "material": "85% Nylon, 15% Elastane",
            "care_instructions": "Hand wash, air dry",
            "is_featured": False,
            "is_trending": False,
            "is_customizable": False,
            "tags": ["compression", "accessories", "performance", "uv protection"]
        }
    ]
    
    now = datetime.now(timezone.utc).isoformat()
    for product in sample_products:
        product["id"] = str(uuid.uuid4())
        product["sku"] = f"YFW-{product['id'][:8].upper()}"
        product["average_rating"] = round(4 + (hash(product["name"]) % 10) / 10, 1)
        product["review_count"] = hash(product["name"]) % 50 + 5
        product["created_at"] = now
    
    await db.products.insert_many(sample_products)
    
    # Create sample coupons
    coupons = [
        {
            "id": str(uuid.uuid4()),
            "code": "WELCOME10",
            "discount_type": "percentage",
            "discount_value": 10,
            "min_order_amount": 500,
            "max_discount": 200,
            "expires_at": None,
            "usage_limit": None,
            "usage_count": 0,
            "is_active": True
        },
        {
            "id": str(uuid.uuid4()),
            "code": "FLAT200",
            "discount_type": "fixed",
            "discount_value": 200,
            "min_order_amount": 1500,
            "max_discount": None,
            "expires_at": None,
            "usage_limit": 100,
            "usage_count": 0,
            "is_active": True
        }
    ]
    await db.coupons.insert_many(coupons)
    
    return {"message": f"Successfully seeded {len(sample_products)} products and {len(coupons)} coupons"}

# ==================== ROOT ROUTE ====================

@api_router.get("/")
async def root():
    return {"message": "Welcome to YourFitWear API", "version": "1.0.0"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
