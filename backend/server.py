"""
Crab Shack of Easton — Point of Sale System
FastAPI backend with MongoDB. All routes prefixed with /api.
"""
from fastapi import FastAPI, APIRouter, HTTPException, Response
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import io
import csv
import logging
import uuid
from pathlib import Path
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal
from pydantic import BaseModel, Field, ConfigDict


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

app = FastAPI(title="Crab Shack POS")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO,
                    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("crabshack")


# ---------------- Models ----------------
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class Category(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    display_order: int = 0


class CategoryCreate(BaseModel):
    name: str
    display_order: int = 0


class Product(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    category: str
    price: float
    cost: float = 0.0
    qty_on_hand: float = 0
    unit: str = "each"        # each, lb, dozen, half-dozen
    is_market_price: bool = False
    is_available: bool = True
    image_url: Optional[str] = None
    description: Optional[str] = None
    updated_at: str = Field(default_factory=now_iso)


class ProductCreate(BaseModel):
    name: str
    category: str
    price: float
    cost: float = 0.0
    qty_on_hand: float = 0
    unit: str = "each"
    is_market_price: bool = False
    is_available: bool = True
    image_url: Optional[str] = None
    description: Optional[str] = None


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    price: Optional[float] = None
    cost: Optional[float] = None
    qty_on_hand: Optional[float] = None
    unit: Optional[str] = None
    is_market_price: Optional[bool] = None
    is_available: Optional[bool] = None
    image_url: Optional[str] = None
    description: Optional[str] = None


class OrderItem(BaseModel):
    product_id: str
    name: str
    price: float           # snapshot at order time
    quantity: float
    subtotal: float


class Order(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    order_number: int
    customer_name: str = ""
    customer_phone: str = ""
    items: List[OrderItem] = []
    subtotal: float = 0.0
    tax: float = 0.0
    total: float = 0.0
    status: Literal["pending", "paid", "preparing", "ready", "completed", "cancelled"] = "pending"
    order_type: Literal["pos", "online", "kiosk"] = "pos"
    payment_method: str = ""
    payment_status: Literal["unpaid", "paid", "refunded"] = "unpaid"
    notes: str = ""
    created_at: str = Field(default_factory=now_iso)
    updated_at: str = Field(default_factory=now_iso)


class OrderItemInput(BaseModel):
    product_id: str
    quantity: float
    notes: Optional[str] = ""


class OrderCreate(BaseModel):
    customer_name: str = ""
    customer_phone: str = ""
    items: List[OrderItemInput]
    order_type: Literal["pos", "online", "kiosk"] = "pos"
    notes: str = ""


class OrderStatusUpdate(BaseModel):
    status: Literal["pending", "paid", "preparing", "ready", "completed", "cancelled"]


class PaymentRequest(BaseModel):
    order_id: str
    method: str = "card"     # card, cash, external


# ---------------- Helpers ----------------
TAX_RATE = 0.06   # Maryland sales tax on prepared foods


async def next_order_number() -> int:
    doc = await db.counters.find_one_and_update(
        {"_id": "order_number"},
        {"$inc": {"seq": 1}},
        upsert=True,
        return_document=True,
    )
    if not doc:
        # first-time race safety
        doc = await db.counters.find_one({"_id": "order_number"})
    return int(doc["seq"])


def strip_id(d: dict) -> dict:
    d.pop("_id", None)
    return d


# ---------------- Categories ----------------
@api.get("/categories", response_model=List[Category])
async def list_categories():
    docs = await db.categories.find({}, {"_id": 0}).sort("display_order", 1).to_list(200)
    return docs


@api.post("/categories", response_model=Category)
async def create_category(payload: CategoryCreate):
    cat = Category(**payload.model_dump())
    await db.categories.insert_one(cat.model_dump())
    return cat


@api.delete("/categories/{cid}")
async def delete_category(cid: str):
    await db.categories.delete_one({"id": cid})
    return {"ok": True}


# ---------------- Products ----------------
@api.get("/products", response_model=List[Product])
async def list_products(category: Optional[str] = None):
    q = {}
    if category:
        q["category"] = category
    docs = await db.products.find(q, {"_id": 0}).sort("name", 1).to_list(500)
    return docs


@api.post("/products", response_model=Product)
async def create_product(payload: ProductCreate):
    prod = Product(**payload.model_dump())
    await db.products.insert_one(prod.model_dump())
    return prod


@api.patch("/products/{pid}", response_model=Product)
async def update_product(pid: str, payload: ProductUpdate):
    existing = await db.products.find_one({"id": pid}, {"_id": 0})
    if not existing:
        raise HTTPException(404, "Product not found")

    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not updates:
        return existing

    # Price history logging
    if "price" in updates and updates["price"] != existing.get("price"):
        await db.price_history.insert_one({
            "id": str(uuid.uuid4()),
            "product_id": pid,
            "product_name": existing["name"],
            "old_price": existing.get("price", 0),
            "new_price": updates["price"],
            "changed_at": now_iso(),
        })

    updates["updated_at"] = now_iso()
    await db.products.update_one({"id": pid}, {"$set": updates})
    doc = await db.products.find_one({"id": pid}, {"_id": 0})
    return doc


@api.delete("/products/{pid}")
async def delete_product(pid: str):
    await db.products.delete_one({"id": pid})
    return {"ok": True}


@api.get("/price-history")
async def price_history(limit: int = 100):
    docs = await db.price_history.find({}, {"_id": 0}).sort("changed_at", -1).to_list(limit)
    return docs


# ---------------- Orders ----------------
@api.get("/orders", response_model=List[Order])
async def list_orders(status: Optional[str] = None, limit: int = 200):
    q = {}
    if status:
        q["status"] = status
    docs = await db.orders.find(q, {"_id": 0}).sort("created_at", -1).to_list(limit)
    return docs


@api.get("/orders/active")
async def active_orders():
    """Orders currently on the ticket board (paid/preparing/ready)."""
    q = {"status": {"$in": ["paid", "preparing", "ready"]}}
    docs = await db.orders.find(q, {"_id": 0}).sort("created_at", 1).to_list(500)
    return docs


@api.get("/orders/{oid}", response_model=Order)
async def get_order(oid: str):
    doc = await db.orders.find_one({"id": oid}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "Order not found")
    return doc


@api.post("/orders", response_model=Order)
async def create_order(payload: OrderCreate):
    # Fetch product snapshots
    items: List[OrderItem] = []
    subtotal = 0.0
    for line in payload.items:
        prod = await db.products.find_one({"id": line.product_id}, {"_id": 0})
        if not prod:
            raise HTTPException(400, f"Product {line.product_id} not found")
        line_sub = round(prod["price"] * line.quantity, 2)
        subtotal += line_sub
        items.append(OrderItem(
            product_id=prod["id"],
            name=prod["name"],
            price=prod["price"],
            quantity=line.quantity,
            subtotal=line_sub,
        ))

    subtotal = round(subtotal, 2)
    tax = round(subtotal * TAX_RATE, 2)
    total = round(subtotal + tax, 2)

    order = Order(
        order_number=await next_order_number(),
        customer_name=payload.customer_name,
        customer_phone=payload.customer_phone,
        items=items,
        subtotal=subtotal,
        tax=tax,
        total=total,
        order_type=payload.order_type,
        notes=payload.notes,
    )
    await db.orders.insert_one(order.model_dump())
    return order


@api.patch("/orders/{oid}/status", response_model=Order)
async def update_order_status(oid: str, payload: OrderStatusUpdate):
    existing = await db.orders.find_one({"id": oid}, {"_id": 0})
    if not existing:
        raise HTTPException(404, "Order not found")

    updates = {"status": payload.status, "updated_at": now_iso()}

    # If moving to paid — decrement inventory
    if payload.status == "paid" and existing["status"] in ["pending"]:
        updates["payment_status"] = "paid"
        for it in existing["items"]:
            await db.products.update_one(
                {"id": it["product_id"]},
                {"$inc": {"qty_on_hand": -it["quantity"]}},
            )

    if payload.status == "cancelled":
        # Refund inventory if already decremented
        if existing.get("payment_status") == "paid":
            for it in existing["items"]:
                await db.products.update_one(
                    {"id": it["product_id"]},
                    {"$inc": {"qty_on_hand": it["quantity"]}},
                )
            updates["payment_status"] = "refunded"

    await db.orders.update_one({"id": oid}, {"$set": updates})
    doc = await db.orders.find_one({"id": oid}, {"_id": 0})
    return doc


# ---------------- Payments (Stub) ----------------
@api.post("/payments/charge")
async def charge_payment(req: PaymentRequest):
    """Stub payment endpoint. When the customer picks a payment processor
    later, replace this with real integration. Returns success with a fake
    transaction ID and marks the order as paid."""
    order = await db.orders.find_one({"id": req.order_id}, {"_id": 0})
    if not order:
        raise HTTPException(404, "Order not found")

    txn_id = f"STUB-{uuid.uuid4().hex[:12].upper()}"
    await db.orders.update_one(
        {"id": req.order_id},
        {"$set": {
            "status": "paid",
            "payment_status": "paid",
            "payment_method": req.method,
            "payment_txn_id": txn_id,
            "updated_at": now_iso(),
        }}
    )
    # Decrement inventory
    for it in order["items"]:
        await db.products.update_one(
            {"id": it["product_id"]},
            {"$inc": {"qty_on_hand": -it["quantity"]}},
        )
    return {"success": True, "transaction_id": txn_id, "processor": "stub", "amount": order["total"]}


# ---------------- Analytics ----------------
@api.get("/analytics/summary")
async def analytics_summary():
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    today_iso = today.isoformat()
    week_ago = (today - timedelta(days=7)).isoformat()

    # Only load the past week from DB (filter at the DB, not in Python).
    week_completed = await db.orders.find(
        {"status": {"$in": ["paid", "preparing", "ready", "completed"]},
         "created_at": {"$gte": week_ago}},
        {"_id": 0, "created_at": 1, "total": 1, "items": 1}
    ).to_list(2000)

    today_orders = [o for o in week_completed if o["created_at"] >= today_iso]
    week_orders = week_completed

    def revenue(orders):
        return round(sum(o["total"] for o in orders), 2)

    # Fetch only id + cost for COGS calculation.
    prod_costs = {p["id"]: p.get("cost", 0) for p in
                  await db.products.find({}, {"_id": 0, "id": 1, "cost": 1}).to_list(1000)}

    def real_cogs(orders):
        c = 0.0
        for o in orders:
            for it in o["items"]:
                c += prod_costs.get(it["product_id"], 0) * it["quantity"]
        return round(c, 2)

    active_ct = await db.orders.count_documents({"status": {"$in": ["paid", "preparing", "ready"]}})

    return {
        "today_revenue": revenue(today_orders),
        "today_orders": len(today_orders),
        "today_cogs": real_cogs(today_orders),
        "week_revenue": revenue(week_orders),
        "week_orders": len(week_orders),
        "week_cogs": real_cogs(week_orders),
        "active_tickets": active_ct,
        "avg_ticket": round(revenue(today_orders) / len(today_orders), 2) if today_orders else 0,
    }


@api.get("/analytics/trends")
async def analytics_trends(days: int = 14):
    """Daily revenue and order count for the last N days."""
    start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(days=days-1)
    orders = await db.orders.find(
        {"status": {"$in": ["paid", "preparing", "ready", "completed"]},
         "created_at": {"$gte": start.isoformat()}},
        {"_id": 0, "created_at": 1, "total": 1}
    ).to_list(5000)

    buckets = {}
    for i in range(days):
        d = (start + timedelta(days=i)).strftime("%Y-%m-%d")
        buckets[d] = {"date": d, "revenue": 0.0, "orders": 0}
    for o in orders:
        d = o["created_at"][:10]
        if d in buckets:
            buckets[d]["revenue"] = round(buckets[d]["revenue"] + o["total"], 2)
            buckets[d]["orders"] += 1
    return list(buckets.values())


@api.get("/analytics/top-sellers")
async def top_sellers(limit: int = 8, days: int = 30):
    since = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
    orders = await db.orders.find(
        {"status": {"$in": ["paid", "preparing", "ready", "completed"]},
         "created_at": {"$gte": since}},
        {"_id": 0, "items": 1}
    ).to_list(3000)
    agg = {}
    for o in orders:
        for it in o["items"]:
            key = it["product_id"]
            if key not in agg:
                agg[key] = {"product_id": key, "name": it["name"], "quantity": 0, "revenue": 0.0}
            agg[key]["quantity"] += it["quantity"]
            agg[key]["revenue"] = round(agg[key]["revenue"] + it["subtotal"], 2)
    ranked = sorted(agg.values(), key=lambda x: x["revenue"], reverse=True)[:limit]
    return ranked


@api.get("/analytics/hourly")
async def hourly_orders():
    """Orders bucketed by hour of day for the last 30 days."""
    start = (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()
    orders = await db.orders.find(
        {"status": {"$in": ["paid", "preparing", "ready", "completed"]},
         "created_at": {"$gte": start}},
        {"_id": 0, "created_at": 1, "total": 1}
    ).to_list(5000)
    buckets = {h: {"hour": f"{h:02d}:00", "orders": 0, "revenue": 0.0} for h in range(9, 21)}
    for o in orders:
        try:
            dt = datetime.fromisoformat(o["created_at"].replace("Z", "+00:00"))
            h = dt.hour
            if h in buckets:
                buckets[h]["orders"] += 1
                buckets[h]["revenue"] = round(buckets[h]["revenue"] + o["total"], 2)
        except Exception:
            continue
    return list(buckets.values())


# ---------------- QuickBooks CSV Export ----------------
@api.get("/reports/quickbooks-csv")
async def quickbooks_csv(days: int = 30):
    start = (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()
    orders = await db.orders.find(
        {"status": {"$in": ["paid", "preparing", "ready", "completed"]},
         "created_at": {"$gte": start}},
        {"_id": 0}
    ).sort("created_at", 1).to_list(20000)

    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["Date", "Order #", "Customer", "Item", "Qty", "Unit Price",
                "Line Total", "Order Subtotal", "Tax", "Order Total",
                "Payment Method", "Order Type"])
    for o in orders:
        for it in o["items"]:
            w.writerow([
                o["created_at"][:10],
                o["order_number"],
                o.get("customer_name", ""),
                it["name"],
                it["quantity"],
                f"{it['price']:.2f}",
                f"{it['subtotal']:.2f}",
                f"{o['subtotal']:.2f}",
                f"{o['tax']:.2f}",
                f"{o['total']:.2f}",
                o.get("payment_method", ""),
                o.get("order_type", ""),
            ])
    return Response(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="crabshack_sales_{days}d.csv"'}
    )


# ---------------- Seed ----------------
SEED_CATEGORIES = [
    {"name": "Steamed Crabs", "display_order": 1},
    {"name": "Crab Cakes", "display_order": 2},
    {"name": "Fresh Meat", "display_order": 3},
    {"name": "Prepared", "display_order": 4},
    {"name": "Retail", "display_order": 5},
    {"name": "Drinks", "display_order": 6},
]

SEED_PRODUCTS = [
    # Steamed Crabs - market priced
    {"name": "Steamed Crabs — Dz Large", "category": "Steamed Crabs", "price": 95.00, "cost": 55.00, "qty_on_hand": 12, "unit": "dozen", "is_market_price": True,
     "image_url": "https://vibe.filesafe.space/1782156846227381214/attachments/137b19a7-cb9d-45eb-8d80-b9d4898d0390.jpg"},
    {"name": "Steamed Crabs — Dz Medium", "category": "Steamed Crabs", "price": 75.00, "cost": 42.00, "qty_on_hand": 18, "unit": "dozen", "is_market_price": True,
     "image_url": "https://vibe.filesafe.space/1782156846227381214/attachments/137b19a7-cb9d-45eb-8d80-b9d4898d0390.jpg"},
    {"name": "Steamed Crabs — ½ Dz Lg", "category": "Steamed Crabs", "price": 50.00, "cost": 28.00, "qty_on_hand": 20, "unit": "half-dozen", "is_market_price": True,
     "image_url": "https://vibe.filesafe.space/1782156846227381214/attachments/137b19a7-cb9d-45eb-8d80-b9d4898d0390.jpg"},
    {"name": "Snow Crab Legs (lb)", "category": "Steamed Crabs", "price": 28.00, "cost": 16.00, "qty_on_hand": 40, "unit": "lb", "is_market_price": True,
     "image_url": "https://vibe.filesafe.space/1782156846227381214/attachments/64aa4b93-4283-486e-b3c9-bc5e06f0b6af.jpg"},
    {"name": "Soft Shell Crab (ea)", "category": "Steamed Crabs", "price": 9.00, "cost": 5.00, "qty_on_hand": 24, "unit": "each", "is_market_price": True,
     "image_url": "https://vibe.filesafe.space/1782156846227381214/attachments/16138305-74ed-4f21-80d3-9cff20404b91.jpg"},

    # Crab Cakes
    {"name": "Jumbo Lump Crab Cake", "category": "Crab Cakes", "price": 16.00, "cost": 8.00, "qty_on_hand": 30, "unit": "each",
     "image_url": "https://vibe.filesafe.space/1782156846227381214/attachments/0324e29b-4999-4f1c-bc8d-593474d5c6d8.jpg"},
    {"name": "Crab Cake Sandwich", "category": "Crab Cakes", "price": 19.00, "cost": 9.00, "qty_on_hand": 25, "unit": "each",
     "image_url": "https://vibe.filesafe.space/1782156846227381214/attachments/0324e29b-4999-4f1c-bc8d-593474d5c6d8.jpg"},

    # Fresh Meat
    {"name": "Jumbo Lump Meat (lb)", "category": "Fresh Meat", "price": 65.00, "cost": 38.00, "qty_on_hand": 8, "unit": "lb", "is_market_price": True,
     "image_url": "https://vibe.filesafe.space/1782156846227381214/attachments/8fcac2d3-d879-4588-84f1-3055a984e23c.jpg"},
    {"name": "Lump Crab Meat (lb)", "category": "Fresh Meat", "price": 50.00, "cost": 28.00, "qty_on_hand": 10, "unit": "lb", "is_market_price": True,
     "image_url": "https://vibe.filesafe.space/1782156846227381214/attachments/8fcac2d3-d879-4588-84f1-3055a984e23c.jpg"},
    {"name": "Claw Crab Meat (lb)", "category": "Fresh Meat", "price": 28.00, "cost": 15.00, "qty_on_hand": 12, "unit": "lb", "is_market_price": True,
     "image_url": "https://vibe.filesafe.space/1782156846227381214/attachments/8fcac2d3-d879-4588-84f1-3055a984e23c.jpg"},

    # Prepared
    {"name": "Crab Deviled Eggs (6)", "category": "Prepared", "price": 9.00, "cost": 3.50, "qty_on_hand": 20, "unit": "each",
     "image_url": "https://vibe.filesafe.space/1782156846227381214/attachments/808fd461-a7e0-428c-91fb-366ef4d71e7c.jpg"},
    {"name": "Crab Dip (½ pt)", "category": "Prepared", "price": 14.00, "cost": 6.00, "qty_on_hand": 15, "unit": "each"},
    {"name": "Cole Slaw (pt)", "category": "Prepared", "price": 6.00, "cost": 2.00, "qty_on_hand": 18, "unit": "pint"},

    # Retail
    {"name": "Old Bay Butter Cup", "category": "Retail", "price": 2.00, "cost": 0.50, "qty_on_hand": 60, "unit": "each"},
    {"name": "Crab Mallet", "category": "Retail", "price": 3.00, "cost": 1.20, "qty_on_hand": 40, "unit": "each"},
    {"name": "Old Bay Seasoning 6oz", "category": "Retail", "price": 8.00, "cost": 3.50, "qty_on_hand": 24, "unit": "each"},
    {"name": "Herr's Old Bay Chips", "category": "Retail", "price": 3.50, "cost": 1.50, "qty_on_hand": 30, "unit": "each"},

    # Drinks
    {"name": "Pepsi (can)", "category": "Drinks", "price": 2.50, "cost": 0.75, "qty_on_hand": 80, "unit": "each"},
    {"name": "Diet Pepsi (can)", "category": "Drinks", "price": 2.50, "cost": 0.75, "qty_on_hand": 60, "unit": "each"},
    {"name": "Bottled Water", "category": "Drinks", "price": 1.50, "cost": 0.40, "qty_on_hand": 100, "unit": "each"},
    {"name": "Sweet Tea (32oz)", "category": "Drinks", "price": 4.00, "cost": 1.00, "qty_on_hand": 30, "unit": "each"},
]


async def seed_if_empty():
    cat_ct = await db.categories.count_documents({})
    if cat_ct == 0:
        for c in SEED_CATEGORIES:
            await db.categories.insert_one(Category(**c).model_dump())
        logger.info("Seeded %d categories", len(SEED_CATEGORIES))

    prod_ct = await db.products.count_documents({})
    if prod_ct == 0:
        for p in SEED_PRODUCTS:
            await db.products.insert_one(Product(**p).model_dump())
        logger.info("Seeded %d products", len(SEED_PRODUCTS))


@app.on_event("startup")
async def on_startup():
    await seed_if_empty()


@app.on_event("shutdown")
async def on_shutdown():
    client.close()


@api.get("/")
async def health():
    return {"status": "ok", "service": "Crab Shack POS"}


app.include_router(api)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)
