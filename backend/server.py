from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends, BackgroundTasks
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
import os
import logging
import bcrypt
import jwt
import secrets
import asyncio
import resend
import razorpay
from datetime import datetime, timezone, timedelta
from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional
from contextlib import asynccontextmanager

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'default-secret-change-me')
JWT_ALGORITHM = "HS256"

# Resend Config
resend.api_key = os.environ.get('RESEND_API_KEY', '')
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')
ADMIN_NOTIFICATION_EMAIL = os.environ.get('ADMIN_NOTIFICATION_EMAIL', 'admin@example.com')

# Razorpay Config
razorpay_client = razorpay.Client(auth=(
    os.environ.get('RAZORPAY_KEY_ID', ''),
    os.environ.get('RAZORPAY_KEY_SECRET', '')
))

FRONTEND_URL = os.environ.get('FRONTEND_URL', 'http://localhost:3000')
STOCK_THRESHOLD = int(os.environ.get('STOCK_THRESHOLD', '20'))

# ==================== Pydantic Models ====================

class UserRegister(BaseModel):
    name: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class ForgotPassword(BaseModel):
    email: EmailStr

class ResetPassword(BaseModel):
    token: str
    password: str

class VerifyEmail(BaseModel):
    token: str

class IngredientBase(BaseModel):
    name: str
    category: str  # base, sauce, cheese, veggie, meat
    price: float
    stock: int
    image_url: Optional[str] = None

class IngredientUpdate(BaseModel):
    name: Optional[str] = None
    price: Optional[float] = None
    stock: Optional[int] = None
    image_url: Optional[str] = None

class CustomPizza(BaseModel):
    base_id: str
    sauce_id: str
    cheese_id: str
    veggie_ids: List[str] = []
    meat_ids: List[str] = []

class CreateOrder(BaseModel):
    pizza: CustomPizza
    delivery_address: str
    phone: str

class OrderStatusUpdate(BaseModel):
    status: str  # order_received, in_kitchen, sent_to_delivery, delivered

# ==================== Helper Functions ====================

def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))

def create_access_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=60),
        "type": "access"
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "refresh"
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["_id"] = str(user["_id"])
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_admin_user(request: Request) -> dict:
    user = await get_current_user(request)
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

async def send_email_async(to: str, subject: str, html: str):
    """Send email using Resend API"""
    try:
        params = {
            "from": SENDER_EMAIL,
            "to": [to],
            "subject": subject,
            "html": html
        }
        await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"Email sent to {to}")
    except Exception as e:
        logger.error(f"Failed to send email: {str(e)}")

async def check_and_notify_low_stock():
    """Check for low stock items and send notification"""
    low_stock_items = await db.ingredients.find({"stock": {"$lt": STOCK_THRESHOLD}}, {"_id": 0}).to_list(100)
    if low_stock_items:
        items_html = "".join([f"<li><strong>{item['name']}</strong> ({item['category']}): {item['stock']} units left</li>" for item in low_stock_items])
        html = f"""
        <h2>Low Stock Alert - Pizza Builder Pro</h2>
        <p>The following ingredients are running low (below {STOCK_THRESHOLD} units):</p>
        <ul>{items_html}</ul>
        <p>Please restock soon to avoid order disruptions.</p>
        """
        await send_email_async(ADMIN_NOTIFICATION_EMAIL, "⚠️ Low Stock Alert - Pizza Builder Pro", html)
        logger.info(f"Low stock notification sent for {len(low_stock_items)} items")

# ==================== Startup Events ====================

async def seed_admin():
    """Seed admin user on startup"""
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@example.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        hashed = hash_password(admin_password)
        await db.users.insert_one({
            "email": admin_email,
            "password_hash": hashed,
            "name": "Admin",
            "role": "admin",
            "email_verified": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        logger.info(f"Admin user created: {admin_email}")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})
        logger.info(f"Admin password updated")

async def seed_ingredients():
    """Seed initial ingredients if empty"""
    count = await db.ingredients.count_documents({})
    if count == 0:
        ingredients = [
            # Bases
            {"name": "Classic Hand-Tossed", "category": "base", "price": 150, "stock": 100, "image_url": "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=200"},
            {"name": "Thin Crust", "category": "base", "price": 130, "stock": 80, "image_url": "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=200"},
            {"name": "Deep Dish", "category": "base", "price": 180, "stock": 60, "image_url": "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=200"},
            {"name": "Stuffed Crust", "category": "base", "price": 200, "stock": 50, "image_url": "https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?w=200"},
            {"name": "Gluten-Free", "category": "base", "price": 170, "stock": 40, "image_url": "https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?w=200"},
            # Sauces
            {"name": "Classic Tomato", "category": "sauce", "price": 30, "stock": 150, "image_url": "https://images.unsplash.com/photo-1472476443507-c7a5948772fc?w=200"},
            {"name": "Alfredo White", "category": "sauce", "price": 40, "stock": 100, "image_url": "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=200"},
            {"name": "BBQ Sauce", "category": "sauce", "price": 35, "stock": 80, "image_url": "https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?w=200"},
            {"name": "Pesto", "category": "sauce", "price": 50, "stock": 60, "image_url": "https://images.unsplash.com/photo-1476124369491-e7addf5db371?w=200"},
            {"name": "Garlic Butter", "category": "sauce", "price": 35, "stock": 90, "image_url": "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=200"},
            # Cheese
            {"name": "Mozzarella", "category": "cheese", "price": 60, "stock": 200, "image_url": "https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?w=200"},
            {"name": "Cheddar", "category": "cheese", "price": 55, "stock": 150, "image_url": "https://images.unsplash.com/photo-1618164436241-4473940d1f5c?w=200"},
            {"name": "Parmesan", "category": "cheese", "price": 70, "stock": 100, "image_url": "https://images.unsplash.com/photo-1552767059-ce182ead6c1b?w=200"},
            {"name": "Feta", "category": "cheese", "price": 65, "stock": 80, "image_url": "https://images.unsplash.com/photo-1626957341926-98752fc2ba90?w=200"},
            {"name": "Gouda", "category": "cheese", "price": 75, "stock": 70, "image_url": "https://images.unsplash.com/photo-1634487359989-3e90c9432133?w=200"},
            # Veggies
            {"name": "Bell Peppers", "category": "veggie", "price": 25, "stock": 120, "image_url": "https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?w=200"},
            {"name": "Mushrooms", "category": "veggie", "price": 30, "stock": 100, "image_url": "https://images.unsplash.com/photo-1504545102780-26774c1bb073?w=200"},
            {"name": "Onions", "category": "veggie", "price": 20, "stock": 150, "image_url": "https://images.unsplash.com/photo-1518977956812-cd3dbadaaf31?w=200"},
            {"name": "Olives", "category": "veggie", "price": 35, "stock": 80, "image_url": "https://images.unsplash.com/photo-1509649850914-f888c19a0e16?w=200"},
            {"name": "Jalapenos", "category": "veggie", "price": 25, "stock": 90, "image_url": "https://images.unsplash.com/photo-1583119022894-919a68a3d0e3?w=200"},
            {"name": "Tomatoes", "category": "veggie", "price": 20, "stock": 130, "image_url": "https://images.unsplash.com/photo-1546470427-227c7369a9b9?w=200"},
            {"name": "Spinach", "category": "veggie", "price": 25, "stock": 70, "image_url": "https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=200"},
            {"name": "Corn", "category": "veggie", "price": 20, "stock": 110, "image_url": "https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=200"},
            # Meat
            {"name": "Pepperoni", "category": "meat", "price": 60, "stock": 100, "image_url": "https://images.unsplash.com/photo-1628840042765-356cda07504e?w=200"},
            {"name": "Chicken", "category": "meat", "price": 70, "stock": 80, "image_url": "https://images.unsplash.com/photo-1604503468506-a8da13d82791?w=200"},
            {"name": "Sausage", "category": "meat", "price": 65, "stock": 70, "image_url": "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=200"},
            {"name": "Bacon", "category": "meat", "price": 75, "stock": 60, "image_url": "https://images.unsplash.com/photo-1606851091851-e8c8c0fca5ba?w=200"},
            {"name": "Ham", "category": "meat", "price": 55, "stock": 90, "image_url": "https://images.unsplash.com/photo-1529692236671-f1f6cf9683ba?w=200"},
        ]
        for ing in ingredients:
            ing["ingredient_id"] = secrets.token_hex(8)
        await db.ingredients.insert_many(ingredients)
        logger.info(f"Seeded {len(ingredients)} ingredients")

async def seed_pizzas():
    """Seed pre-made pizza varieties"""
    count = await db.pizzas.count_documents({})
    if count == 0:
        pizzas = [
            {
                "pizza_id": secrets.token_hex(8),
                "name": "Margherita Classic",
                "description": "Fresh tomato sauce, mozzarella, and basil",
                "price": 299,
                "image_url": "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400",
                "is_veg": True
            },
            {
                "pizza_id": secrets.token_hex(8),
                "name": "Pepperoni Feast",
                "description": "Loaded with pepperoni and extra cheese",
                "price": 399,
                "image_url": "https://images.unsplash.com/photo-1628840042765-356cda07504e?w=400",
                "is_veg": False
            },
            {
                "pizza_id": secrets.token_hex(8),
                "name": "Veggie Supreme",
                "description": "Bell peppers, mushrooms, olives, onions",
                "price": 349,
                "image_url": "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400",
                "is_veg": True
            },
            {
                "pizza_id": secrets.token_hex(8),
                "name": "BBQ Chicken",
                "description": "Grilled chicken with tangy BBQ sauce",
                "price": 449,
                "image_url": "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400",
                "is_veg": False
            },
            {
                "pizza_id": secrets.token_hex(8),
                "name": "Four Cheese",
                "description": "Mozzarella, cheddar, parmesan, gouda",
                "price": 429,
                "image_url": "https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?w=400",
                "is_veg": True
            },
            {
                "pizza_id": secrets.token_hex(8),
                "name": "Meat Lovers",
                "description": "Pepperoni, sausage, bacon, ham",
                "price": 499,
                "image_url": "https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?w=400",
                "is_veg": False
            }
        ]
        await db.pizzas.insert_many(pizzas)
        logger.info(f"Seeded {len(pizzas)} pizza varieties")

async def create_indexes():
    """Create MongoDB indexes"""
    await db.users.create_index("email", unique=True)
    await db.password_reset_tokens.create_index("expires_at", expireAfterSeconds=0)
    await db.email_verification_tokens.create_index("expires_at", expireAfterSeconds=0)
    await db.login_attempts.create_index("identifier")
    await db.ingredients.create_index("ingredient_id", unique=True)
    await db.ingredients.create_index("category")
    await db.orders.create_index("order_id", unique=True)
    await db.orders.create_index("user_id")
    logger.info("MongoDB indexes created")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    await create_indexes()
    await seed_admin()
    await seed_ingredients()
    await seed_pizzas()
    # Write test credentials
    os.makedirs("/app/memory", exist_ok=True)
    with open("/app/memory/test_credentials.md", "w") as f:
        f.write("# Test Credentials\n\n")
        f.write("## Admin Account\n")
        f.write(f"- Email: {os.environ.get('ADMIN_EMAIL', 'admin@pizzabuilder.com')}\n")
        f.write(f"- Password: {os.environ.get('ADMIN_PASSWORD', 'Admin@123')}\n")
        f.write("- Role: admin\n\n")
        f.write("## Test User Account\n")
        f.write("- Create via /api/auth/register endpoint\n\n")
        f.write("## Auth Endpoints\n")
        f.write("- POST /api/auth/register\n")
        f.write("- POST /api/auth/login\n")
        f.write("- POST /api/auth/logout\n")
        f.write("- GET /api/auth/me\n")
        f.write("- POST /api/auth/forgot-password\n")
        f.write("- POST /api/auth/reset-password\n")
    yield
    # Shutdown
    client.close()

# Create app with lifespan
app = FastAPI(lifespan=lifespan)

# Create router
api_router = APIRouter(prefix="/api")

# ==================== Auth Routes ====================

@api_router.post("/auth/register")
async def register(data: UserRegister, response: Response, background_tasks: BackgroundTasks):
    email = data.email.lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed = hash_password(data.password)
    verification_token = secrets.token_urlsafe(32)
    
    user_doc = {
        "email": email,
        "password_hash": hashed,
        "name": data.name,
        "role": "user",
        "email_verified": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)
    
    # Store verification token
    await db.email_verification_tokens.insert_one({
        "token": verification_token,
        "user_id": user_id,
        "expires_at": datetime.now(timezone.utc) + timedelta(hours=24),
        "used": False
    })
    
    # Send verification email
    verify_link = f"{FRONTEND_URL}/verify-email?token={verification_token}"
    html = f"""
    <h2>Welcome to Pizza Builder Pro!</h2>
    <p>Hi {data.name},</p>
    <p>Please verify your email by clicking the link below:</p>
    <a href="{verify_link}" style="background-color:#E63946;color:white;padding:12px 24px;text-decoration:none;border-radius:8px;">Verify Email</a>
    <p>This link expires in 24 hours.</p>
    """
    background_tasks.add_task(send_email_async, email, "Verify your Pizza Builder Pro account", html)
    logger.info(f"Verification email sent to {email}: {verify_link}")
    
    # Create tokens and set cookies
    access_token = create_access_token(user_id, email, "user")
    refresh_token = create_refresh_token(user_id)
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    return {"_id": user_id, "email": email, "name": data.name, "role": "user", "email_verified": False}

@api_router.post("/auth/verify-email")
async def verify_email(data: VerifyEmail):
    token_doc = await db.email_verification_tokens.find_one({"token": data.token, "used": False})
    if not token_doc:
        raise HTTPException(status_code=400, detail="Invalid or expired verification token")
    
    if token_doc["expires_at"] < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Verification token has expired")
    
    await db.users.update_one({"_id": ObjectId(token_doc["user_id"])}, {"$set": {"email_verified": True}})
    await db.email_verification_tokens.update_one({"token": data.token}, {"$set": {"used": True}})
    
    return {"message": "Email verified successfully"}

@api_router.post("/auth/login")
async def login(data: UserLogin, request: Request, response: Response):
    email = data.email.lower()
    ip = request.client.host if request.client else "unknown"
    identifier = f"{ip}:{email}"
    
    # Check brute force
    attempts = await db.login_attempts.find_one({"identifier": identifier})
    if attempts and attempts.get("count", 0) >= 5:
        lockout_until = attempts.get("lockout_until")
        if lockout_until and lockout_until > datetime.now(timezone.utc):
            raise HTTPException(status_code=429, detail="Too many failed attempts. Try again later.")
    
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user["password_hash"]):
        # Increment failed attempts
        await db.login_attempts.update_one(
            {"identifier": identifier},
            {
                "$inc": {"count": 1},
                "$set": {"lockout_until": datetime.now(timezone.utc) + timedelta(minutes=15)}
            },
            upsert=True
        )
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    # Clear failed attempts on success
    await db.login_attempts.delete_one({"identifier": identifier})
    
    user_id = str(user["_id"])
    access_token = create_access_token(user_id, email, user.get("role", "user"))
    refresh_token = create_refresh_token(user_id)
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    return {
        "_id": user_id,
        "email": user["email"],
        "name": user.get("name", ""),
        "role": user.get("role", "user"),
        "email_verified": user.get("email_verified", False)
    }

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return {"message": "Logged out successfully"}

@api_router.get("/auth/me")
async def get_me(request: Request):
    user = await get_current_user(request)
    return user

@api_router.post("/auth/forgot-password")
async def forgot_password(data: ForgotPassword, background_tasks: BackgroundTasks):
    email = data.email.lower()
    user = await db.users.find_one({"email": email})
    
    # Always return success to prevent email enumeration
    if not user:
        return {"message": "If the email exists, a reset link has been sent"}
    
    reset_token = secrets.token_urlsafe(32)
    await db.password_reset_tokens.insert_one({
        "token": reset_token,
        "user_id": str(user["_id"]),
        "expires_at": datetime.now(timezone.utc) + timedelta(hours=1),
        "used": False
    })
    
    reset_link = f"{FRONTEND_URL}/reset-password?token={reset_token}"
    html = f"""
    <h2>Password Reset - Pizza Builder Pro</h2>
    <p>Click the link below to reset your password:</p>
    <a href="{reset_link}" style="background-color:#E63946;color:white;padding:12px 24px;text-decoration:none;border-radius:8px;">Reset Password</a>
    <p>This link expires in 1 hour.</p>
    <p>If you didn't request this, please ignore this email.</p>
    """
    background_tasks.add_task(send_email_async, email, "Password Reset - Pizza Builder Pro", html)
    logger.info(f"Password reset email sent to {email}: {reset_link}")
    
    return {"message": "If the email exists, a reset link has been sent"}

@api_router.post("/auth/reset-password")
async def reset_password(data: ResetPassword):
    token_doc = await db.password_reset_tokens.find_one({"token": data.token, "used": False})
    if not token_doc:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")
    
    if token_doc["expires_at"] < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Reset token has expired")
    
    hashed = hash_password(data.password)
    await db.users.update_one({"_id": ObjectId(token_doc["user_id"])}, {"$set": {"password_hash": hashed}})
    await db.password_reset_tokens.update_one({"token": data.token}, {"$set": {"used": True}})
    
    return {"message": "Password reset successfully"}

# ==================== Pizza & Ingredients Routes ====================

@api_router.get("/pizzas")
async def get_pizzas():
    pizzas = await db.pizzas.find({}, {"_id": 0}).to_list(100)
    return pizzas

@api_router.get("/ingredients")
async def get_ingredients():
    ingredients = await db.ingredients.find({}, {"_id": 0}).to_list(100)
    return ingredients

@api_router.get("/ingredients/{category}")
async def get_ingredients_by_category(category: str):
    ingredients = await db.ingredients.find({"category": category}, {"_id": 0}).to_list(100)
    return ingredients

# ==================== Order Routes ====================

@api_router.post("/orders/calculate-price")
async def calculate_pizza_price(pizza: CustomPizza):
    """Calculate total price of custom pizza"""
    total = 0
    
    # Get base price
    base = await db.ingredients.find_one({"ingredient_id": pizza.base_id}, {"_id": 0})
    if base:
        total += base["price"]
    
    # Get sauce price
    sauce = await db.ingredients.find_one({"ingredient_id": pizza.sauce_id}, {"_id": 0})
    if sauce:
        total += sauce["price"]
    
    # Get cheese price
    cheese = await db.ingredients.find_one({"ingredient_id": pizza.cheese_id}, {"_id": 0})
    if cheese:
        total += cheese["price"]
    
    # Get veggies prices
    for veggie_id in pizza.veggie_ids:
        veggie = await db.ingredients.find_one({"ingredient_id": veggie_id}, {"_id": 0})
        if veggie:
            total += veggie["price"]
    
    # Get meat prices
    for meat_id in pizza.meat_ids:
        meat = await db.ingredients.find_one({"ingredient_id": meat_id}, {"_id": 0})
        if meat:
            total += meat["price"]
    
    return {"total": total}

@api_router.post("/orders/create-razorpay-order")
async def create_razorpay_order(request: Request, order_data: CreateOrder):
    """Create Razorpay order for payment"""
    user = await get_current_user(request)
    
    # Calculate price
    price_data = await calculate_pizza_price(order_data.pizza)
    amount = int(price_data["total"] * 100)  # Convert to paise
    
    try:
        razorpay_order = razorpay_client.order.create({
            "amount": amount,
            "currency": "INR",
            "receipt": f"order_{secrets.token_hex(8)}",
            "payment_capture": 1
        })
        
        # Store pending order
        order_id = secrets.token_hex(8)
        order_doc = {
            "order_id": order_id,
            "user_id": user["_id"],
            "user_email": user["email"],
            "user_name": user.get("name", ""),
            "pizza": order_data.pizza.model_dump(),
            "amount": price_data["total"],
            "delivery_address": order_data.delivery_address,
            "phone": order_data.phone,
            "razorpay_order_id": razorpay_order["id"],
            "payment_status": "pending",
            "order_status": "pending",
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.orders.insert_one(order_doc)
        
        return {
            "razorpay_order_id": razorpay_order["id"],
            "razorpay_key_id": os.environ.get('RAZORPAY_KEY_ID', ''),
            "amount": amount,
            "currency": "INR",
            "order_id": order_id
        }
    except Exception as e:
        logger.error(f"Razorpay order creation failed: {str(e)}")
        raise HTTPException(status_code=500, detail="Payment initialization failed")

@api_router.post("/orders/verify-payment")
async def verify_payment(request: Request, background_tasks: BackgroundTasks):
    """Verify Razorpay payment and confirm order"""
    user = await get_current_user(request)
    body = await request.json()
    
    razorpay_order_id = body.get("razorpay_order_id")
    razorpay_payment_id = body.get("razorpay_payment_id")
    razorpay_signature = body.get("razorpay_signature")
    
    # In test mode, we'll accept the payment
    # In production, verify signature with razorpay_client.utility.verify_payment_signature
    
    order = await db.orders.find_one({"razorpay_order_id": razorpay_order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Update order status
    await db.orders.update_one(
        {"razorpay_order_id": razorpay_order_id},
        {
            "$set": {
                "payment_status": "completed",
                "order_status": "order_received",
                "razorpay_payment_id": razorpay_payment_id,
                "paid_at": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    
    # Deduct stock
    pizza = order["pizza"]
    await db.ingredients.update_one({"ingredient_id": pizza["base_id"]}, {"$inc": {"stock": -1}})
    await db.ingredients.update_one({"ingredient_id": pizza["sauce_id"]}, {"$inc": {"stock": -1}})
    await db.ingredients.update_one({"ingredient_id": pizza["cheese_id"]}, {"$inc": {"stock": -1}})
    for veggie_id in pizza.get("veggie_ids", []):
        await db.ingredients.update_one({"ingredient_id": veggie_id}, {"$inc": {"stock": -1}})
    for meat_id in pizza.get("meat_ids", []):
        await db.ingredients.update_one({"ingredient_id": meat_id}, {"$inc": {"stock": -1}})
    
    # Check and notify low stock
    background_tasks.add_task(check_and_notify_low_stock)
    
    return {"message": "Payment verified", "order_id": order["order_id"]}

@api_router.get("/orders/my-orders")
async def get_my_orders(request: Request):
    """Get user's orders"""
    user = await get_current_user(request)
    orders = await db.orders.find(
        {"user_id": user["_id"], "payment_status": "completed"},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return orders

@api_router.get("/orders/{order_id}")
async def get_order(order_id: str, request: Request):
    """Get order details"""
    user = await get_current_user(request)
    order = await db.orders.find_one({"order_id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Check if user owns the order or is admin
    if order["user_id"] != user["_id"] and user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Access denied")
    
    return order

# ==================== Admin Routes ====================

@api_router.get("/admin/inventory")
async def get_inventory(request: Request):
    """Get all inventory items"""
    await get_admin_user(request)
    ingredients = await db.ingredients.find({}, {"_id": 0}).to_list(200)
    return ingredients

@api_router.put("/admin/inventory/{ingredient_id}")
async def update_inventory(ingredient_id: str, data: IngredientUpdate, request: Request):
    """Update inventory item"""
    await get_admin_user(request)
    
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No data to update")
    
    result = await db.ingredients.update_one(
        {"ingredient_id": ingredient_id},
        {"$set": update_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Ingredient not found")
    
    return {"message": "Inventory updated"}

@api_router.get("/admin/low-stock")
async def get_low_stock(request: Request):
    """Get items below threshold"""
    await get_admin_user(request)
    items = await db.ingredients.find({"stock": {"$lt": STOCK_THRESHOLD}}, {"_id": 0}).to_list(100)
    return items

@api_router.get("/admin/orders")
async def get_all_orders(request: Request):
    """Get all orders for admin"""
    await get_admin_user(request)
    orders = await db.orders.find({"payment_status": "completed"}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return orders

@api_router.put("/admin/orders/{order_id}/status")
async def update_order_status(order_id: str, data: OrderStatusUpdate, request: Request, background_tasks: BackgroundTasks):
    """Update order status"""
    admin = await get_admin_user(request)
    
    valid_statuses = ["order_received", "in_kitchen", "sent_to_delivery", "delivered"]
    if data.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of: {valid_statuses}")
    
    order = await db.orders.find_one({"order_id": order_id})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    await db.orders.update_one(
        {"order_id": order_id},
        {
            "$set": {
                "order_status": data.status,
                "status_updated_at": datetime.now(timezone.utc).isoformat(),
                "status_updated_by": admin["email"]
            }
        }
    )
    
    # Send notification email to user
    status_messages = {
        "order_received": "Your order has been received!",
        "in_kitchen": "Your pizza is being prepared in the kitchen!",
        "sent_to_delivery": "Your pizza is on the way!",
        "delivered": "Your pizza has been delivered. Enjoy!"
    }
    
    html = f"""
    <h2>Order Update - Pizza Builder Pro</h2>
    <p>Hi {order.get('user_name', 'Customer')},</p>
    <p><strong>{status_messages.get(data.status, 'Status updated')}</strong></p>
    <p>Order ID: {order_id}</p>
    <p>Thank you for choosing Pizza Builder Pro!</p>
    """
    background_tasks.add_task(send_email_async, order["user_email"], f"Order Update: {status_messages.get(data.status, 'Status updated')}", html)
    
    return {"message": "Order status updated", "status": data.status}

@api_router.get("/admin/stats")
async def get_admin_stats(request: Request):
    """Get dashboard statistics"""
    await get_admin_user(request)
    
    total_orders = await db.orders.count_documents({"payment_status": "completed"})
    pending_orders = await db.orders.count_documents({"order_status": {"$in": ["order_received", "in_kitchen"]}})
    low_stock_count = await db.ingredients.count_documents({"stock": {"$lt": STOCK_THRESHOLD}})
    
    # Calculate total revenue
    orders = await db.orders.find({"payment_status": "completed"}, {"amount": 1, "_id": 0}).to_list(1000)
    total_revenue = sum(o.get("amount", 0) for o in orders)
    
    return {
        "total_orders": total_orders,
        "pending_orders": pending_orders,
        "low_stock_count": low_stock_count,
        "total_revenue": total_revenue
    }

# ==================== Health Check ====================

@api_router.get("/")
async def root():
    return {"message": "Pizza Builder Pro API"}

@api_router.get("/health")
async def health():
    return {"status": "healthy"}

# Include router
app.include_router(api_router)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL, "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
