import { eq, desc, and, like } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  projects,
  products,
  collections,
  journalArticles,
  testimonials,
  heroSlides,
  consultations,
  orders,
  payments,
  projectComments,
  productReviews,
  carts,
  cartItems,
  wishlists,
  memberships,
  loyaltyAccounts,
  supportTickets,
  tradeApplications,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod", "phone", "country"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Projects
export async function getFeaturedProjects(limit = 6) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(projects)
    .where(and(eq(projects.featured, true), eq(projects.status, "published")))
    .orderBy(desc(projects.createdAt))
    .limit(limit);
}

export async function getProjectBySlug(slug: string) {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select()
    .from(projects)
    .where(and(eq(projects.slug, slug), eq(projects.status, "published")))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

export async function getProjectsByCategory(category: string, limit = 12) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(projects)
    .where(and(eq(projects.category, category as any), eq(projects.status, "published")))
    .orderBy(desc(projects.createdAt))
    .limit(limit);
}

// Products
export async function getFeaturedProducts(limit = 8) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(products)
    .where(and(eq(products.featured, true), eq(products.status, "published")))
    .orderBy(desc(products.createdAt))
    .limit(limit);
}

export async function getNewArrivalProducts(limit = 8) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(products)
    .where(and(eq(products.newArrival, true), eq(products.status, "published")))
    .orderBy(desc(products.createdAt))
    .limit(limit);
}

export async function getProductBySlug(slug: string) {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select()
    .from(products)
    .where(and(eq(products.slug, slug), eq(products.status, "published")))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

export async function searchProducts(query: string, limit = 20) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(products)
    .where(
      and(
        eq(products.status, "published"),
        like(products.name, `%${query}%`)
      )
    )
    .limit(limit);
}

// Collections
export async function getFeaturedCollections(limit = 6) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(collections)
    .where(eq(collections.featured, true))
    .orderBy(desc(collections.createdAt))
    .limit(limit);
}

export async function getCollectionBySlug(slug: string) {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select()
    .from(collections)
    .where(eq(collections.slug, slug))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

// Journal Articles
export async function getFeaturedArticles(limit = 6) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(journalArticles)
    .where(eq(journalArticles.status, "published"))
    .orderBy(desc(journalArticles.publishedAt))
    .limit(limit);
}

export async function getArticlesByCategory(category: string, limit = 12) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(journalArticles)
    .where(
      and(
        eq(journalArticles.category, category),
        eq(journalArticles.status, "published")
      )
    )
    .orderBy(desc(journalArticles.publishedAt))
    .limit(limit);
}

export async function getArticleBySlug(slug: string) {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select()
    .from(journalArticles)
    .where(
      and(
        eq(journalArticles.slug, slug),
        eq(journalArticles.status, "published")
      )
    )
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

// Testimonials
export async function getFeaturedTestimonials(limit = 6) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(testimonials)
    .where(
      and(
        eq(testimonials.featured, true),
        eq(testimonials.approved, true)
      )
    )
    .orderBy(desc(testimonials.createdAt))
    .limit(limit);
}

// Hero Slides
export async function getActiveHeroSlides() {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(heroSlides)
    .where(eq(heroSlides.active, true))
    .orderBy(heroSlides.displayOrder);
}

// Consultations
export async function createConsultation(data: typeof consultations.$inferInsert) {
  const db = await getDb();
  if (!db) return null;

  const result = await db.insert(consultations).values(data);
  return result;
}

export async function getConsultationById(id: number) {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select()
    .from(consultations)
    .where(eq(consultations.id, id))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

// Orders
export async function getUserOrders(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(orders)
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.createdAt));
}

export async function getOrderByNumber(orderNumber: string) {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, orderNumber))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

// Payments
export async function getPaymentByTransactionId(transactionId: string) {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select()
    .from(payments)
    .where(eq(payments.transactionId, transactionId))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

// Cart
export async function getUserCart(userId: number) {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select()
    .from(carts)
    .where(and(eq(carts.userId, userId), eq(carts.status, "active")))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

// Wishlist
export async function getUserWishlist(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(wishlists)
    .where(eq(wishlists.userId, userId));
}

// Memberships
export async function getUserMembership(userId: number) {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select()
    .from(memberships)
    .where(
      and(
        eq(memberships.userId, userId),
        eq(memberships.status, "active")
      )
    )
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

// Loyalty
export async function getUserLoyaltyAccount(userId: number) {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select()
    .from(loyaltyAccounts)
    .where(eq(loyaltyAccounts.userId, userId))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}

// Support Tickets
export async function getUserSupportTickets(userId: number) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(supportTickets)
    .where(eq(supportTickets.userId, userId))
    .orderBy(desc(supportTickets.createdAt));
}

// Trade Applications
export async function getUserTradeApplication(userId: number) {
  const db = await getDb();
  if (!db) return null;

  const result = await db
    .select()
    .from(tradeApplications)
    .where(eq(tradeApplications.userId, userId))
    .limit(1);

  return result.length > 0 ? result[0] : null;
}
