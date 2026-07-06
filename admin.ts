import { eq, desc, and } from "drizzle-orm";
import { z } from "zod";
import { protectedProcedure, router } from "./_core/trpc";
import { getDb } from "./db";
import {
  projects,
  products,
  orders,
  payments,
  projectComments,
  productReviews,
  consultations,
  supportTickets,
  testimonials,
  heroSlides,
  journalArticles,
} from "../drizzle/schema";
import { TRPCError } from "@trpc/server";

// Admin-only procedure wrapper
const adminProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (ctx.user.role !== "admin" && ctx.user.role !== "super_admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required" });
  }
  return next({ ctx });
});

export const adminRouter = router({
  // Projects Management
  projects: router({
    list: adminProcedure
      .input(
        z.object({
          status: z.enum(["draft", "published", "archived"]).optional(),
          limit: z.number().default(20),
          offset: z.number().default(0),
        })
      )
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db
          .select()
          .from(projects)
          .where(input.status ? eq(projects.status, input.status) : undefined)
          .orderBy(desc(projects.createdAt))
          .limit(input.limit)
          .offset(input.offset);

        return result;
      }),

    create: adminProcedure
      .input(
        z.object({
          title: z.string().min(3),
          slug: z.string().min(3),
          description: z.string().optional(),
          category: z.enum(["residential", "commercial", "hospitality", "office", "renovation", "new_build"]),
          location: z.string().optional(),
          completionYear: z.number().optional(),
          featured: z.boolean().default(false),
        })
      )
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db.insert(projects).values({
          ...input,
          status: "draft",
        });

        return result;
      }),

    update: adminProcedure
      .input(
        z.object({
          id: z.number(),
          title: z.string().optional(),
          description: z.string().optional(),
          category: z.enum(["residential", "commercial", "hospitality", "office", "renovation", "new_build"]).optional(),
          location: z.string().optional(),
          completionYear: z.number().optional(),
          featured: z.boolean().optional(),
          status: z.enum(["draft", "published", "archived"]).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const { id, ...updates } = input;

        const result = await db.update(projects).set(updates).where(eq(projects.id, id));

        return result;
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db.delete(projects).where(eq(projects.id, input.id));

        return result;
      }),

    getById: adminProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) return null;

        const result = await db.select().from(projects).where(eq(projects.id, input.id)).limit(1);

        return result.length > 0 ? result[0] : null;
      }),
  }),

  // Products Management
  products: router({
    list: adminProcedure
      .input(
        z.object({
          status: z.enum(["draft", "published", "archived"]).optional(),
          limit: z.number().default(20),
          offset: z.number().default(0),
        })
      )
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db
          .select()
          .from(products)
          .where(input.status ? eq(products.status, input.status) : undefined)
          .orderBy(desc(products.createdAt))
          .limit(input.limit)
          .offset(input.offset);

        return result;
      }),

    create: adminProcedure
      .input(
        z.object({
          categoryId: z.number(),
          name: z.string().min(3),
          slug: z.string().min(3),
          sku: z.string().min(2),
          description: z.string().optional(),
          price: z.number().positive(),
          salePrice: z.number().positive().optional(),
          featured: z.boolean().default(false),
          newArrival: z.boolean().default(false),
        })
      )
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db.insert(products).values({
          categoryId: input.categoryId,
          name: input.name,
          slug: input.slug,
          sku: input.sku,
          description: input.description,
          price: input.price.toString(),
          salePrice: input.salePrice?.toString() || null,
          featured: input.featured,
          newArrival: input.newArrival,
          status: "draft",
        });

        return result;
      }),

    update: adminProcedure
      .input(
        z.object({
          id: z.number(),
          name: z.string().optional(),
          description: z.string().optional(),
          price: z.number().positive().optional(),
          salePrice: z.number().positive().optional(),
          featured: z.boolean().optional(),
          newArrival: z.boolean().optional(),
          status: z.enum(["draft", "published", "archived"]).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const { id, ...rawUpdates } = input;
        const updates: Record<string, any> = {};

        if (rawUpdates.name !== undefined) updates.name = rawUpdates.name;
        if (rawUpdates.description !== undefined) updates.description = rawUpdates.description;
        if (rawUpdates.price !== undefined) updates.price = rawUpdates.price.toString();
        if (rawUpdates.salePrice !== undefined) updates.salePrice = rawUpdates.salePrice.toString();
        if (rawUpdates.featured !== undefined) updates.featured = rawUpdates.featured;
        if (rawUpdates.newArrival !== undefined) updates.newArrival = rawUpdates.newArrival;
        if (rawUpdates.status !== undefined) updates.status = rawUpdates.status;

        const result = await db.update(products).set(updates).where(eq(products.id, id));

        return result;
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db.delete(products).where(eq(products.id, input.id));

        return result;
      }),

    getById: adminProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) return null;

        const result = await db.select().from(products).where(eq(products.id, input.id)).limit(1);

        return result.length > 0 ? result[0] : null;
      }),
  }),

  // Orders Management
  orders: router({
    list: adminProcedure
      .input(
        z.object({
          status: z.enum(["pending", "paid", "processing", "completed", "cancelled"]).optional(),
          limit: z.number().default(20),
          offset: z.number().default(0),
        })
      )
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db
          .select()
          .from(orders)
          .where(input.status ? eq(orders.status, input.status) : undefined)
          .orderBy(desc(orders.createdAt))
          .limit(input.limit)
          .offset(input.offset);

        return result;
      }),

    getById: adminProcedure
      .input(z.object({ id: z.number() }))
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) return null;

        const result = await db.select().from(orders).where(eq(orders.id, input.id)).limit(1);

        return result.length > 0 ? result[0] : null;
      }),

    updateStatus: adminProcedure
      .input(
        z.object({
          id: z.number(),
          status: z.enum(["pending", "paid", "processing", "completed", "cancelled"]),
        })
      )
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db.update(orders).set({ status: input.status }).where(eq(orders.id, input.id));

        return result;
      }),

    getStats: adminProcedure.query(async () => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const allOrders = await db.select().from(orders);

      const stats = {
        total: allOrders.length,
        pending: allOrders.filter((o) => o.status === "pending").length,
        paid: allOrders.filter((o) => o.status === "paid").length,
        processing: allOrders.filter((o) => o.status === "processing").length,
        completed: allOrders.filter((o) => o.status === "completed").length,
        cancelled: allOrders.filter((o) => o.status === "cancelled").length,
        totalRevenue: allOrders
          .filter((o) => o.status === "completed")
          .reduce((sum, o) => sum + parseFloat(o.total.toString()), 0),
      };

      return stats;
    }),
  }),

  // Comments Moderation
  comments: router({
    projectComments: adminProcedure
      .input(
        z.object({
          approved: z.boolean().optional(),
          limit: z.number().default(20),
        })
      )
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db
          .select()
          .from(projectComments)
          .where(input.approved !== undefined ? eq(projectComments.approved, input.approved) : undefined)
          .orderBy(desc(projectComments.createdAt))
          .limit(input.limit);

        return result;
      }),

    approveProjectComment: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db.update(projectComments).set({ approved: true }).where(eq(projectComments.id, input.id));

        return result;
      }),

    rejectProjectComment: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db.delete(projectComments).where(eq(projectComments.id, input.id));

        return result;
      }),

    productReviews: adminProcedure
      .input(
        z.object({
          approved: z.boolean().optional(),
          limit: z.number().default(20),
        })
      )
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db
          .select()
          .from(productReviews)
          .where(input.approved !== undefined ? eq(productReviews.approved, input.approved) : undefined)
          .orderBy(desc(productReviews.createdAt))
          .limit(input.limit);

        return result;
      }),

    approveProductReview: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db.update(productReviews).set({ approved: true }).where(eq(productReviews.id, input.id));

        return result;
      }),

    rejectProductReview: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db.delete(productReviews).where(eq(productReviews.id, input.id));

        return result;
      }),
  }),

  // Consultations
  consultations: router({
    list: adminProcedure
      .input(
        z.object({
          status: z.enum(["new", "contacted", "scheduled", "completed", "cancelled"]).optional(),
          limit: z.number().default(20),
        })
      )
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db
          .select()
          .from(consultations)
          .where(input.status ? eq(consultations.status, input.status) : undefined)
          .orderBy(desc(consultations.createdAt))
          .limit(input.limit);

        return result;
      }),

    updateStatus: adminProcedure
      .input(
        z.object({
          id: z.number(),
          status: z.enum(["new", "contacted", "scheduled", "completed", "cancelled"]),
        })
      )
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db
          .update(consultations)
          .set({ status: input.status })
          .where(eq(consultations.id, input.id));

        return result;
      }),
  }),

  // Support Tickets
  tickets: router({
    list: adminProcedure
      .input(
        z.object({
          status: z.enum(["open", "in_progress", "resolved", "closed"]).optional(),
          limit: z.number().default(20),
        })
      )
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db
          .select()
          .from(supportTickets)
          .where(input.status ? eq(supportTickets.status, input.status) : undefined)
          .orderBy(desc(supportTickets.createdAt))
          .limit(input.limit);

        return result;
      }),

    updateStatus: adminProcedure
      .input(
        z.object({
          id: z.number(),
          status: z.enum(["open", "in_progress", "resolved", "closed"]),
        })
      )
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db
          .update(supportTickets)
          .set({ status: input.status })
          .where(eq(supportTickets.id, input.id));

        return result;
      }),
  }),

  // Testimonials
  testimonials: router({
    list: adminProcedure
      .input(
        z.object({
          approved: z.boolean().optional(),
          limit: z.number().default(20),
        })
      )
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db
          .select()
          .from(testimonials)
          .where(input.approved !== undefined ? eq(testimonials.approved, input.approved) : undefined)
          .orderBy(desc(testimonials.createdAt))
          .limit(input.limit);

        return result;
      }),

    approve: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db.update(testimonials).set({ approved: true }).where(eq(testimonials.id, input.id));

        return result;
      }),

    reject: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db.delete(testimonials).where(eq(testimonials.id, input.id));

        return result;
      }),
  }),

  // Hero Slides
  heroSlides: router({
    list: adminProcedure.query(async () => {
      const db = await getDb();
      if (!db) throw new Error("Database not available");

      const result = await db.select().from(heroSlides).orderBy(heroSlides.displayOrder);

      return result;
    }),

    create: adminProcedure
      .input(
        z.object({
          heading: z.string().min(3),
          subheading: z.string().optional(),
          mediaUrl: z.string().optional(),
          mediaType: z.enum(["image", "video"]).default("image"),
          ctaText: z.string().optional(),
          ctaLink: z.string().optional(),
          displayOrder: z.number().default(0),
        })
      )
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db.insert(heroSlides).values({
          ...input,
          active: true,
        });

        return result;
      }),

    update: adminProcedure
      .input(
        z.object({
          id: z.number(),
          heading: z.string().optional(),
          subheading: z.string().optional(),
          mediaUrl: z.string().optional(),
          ctaText: z.string().optional(),
          ctaLink: z.string().optional(),
          active: z.boolean().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const { id, ...updates } = input;

        const result = await db.update(heroSlides).set(updates).where(eq(heroSlides.id, id));

        return result;
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db.delete(heroSlides).where(eq(heroSlides.id, input.id));

        return result;
      }),
  }),

  // Journal Articles
  articles: router({
    list: adminProcedure
      .input(
        z.object({
          status: z.enum(["draft", "published", "archived"]).optional(),
          limit: z.number().default(20),
        })
      )
      .query(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db
          .select()
          .from(journalArticles)
          .where(input.status ? eq(journalArticles.status, input.status) : undefined)
          .orderBy(desc(journalArticles.createdAt))
          .limit(input.limit);

        return result;
      }),

    create: adminProcedure
      .input(
        z.object({
          title: z.string().min(3),
          slug: z.string().min(3),
          category: z.string(),
          content: z.string().optional(),
          featuredImage: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db.insert(journalArticles).values({
          ...input,
          status: "draft",
        });

        return result;
      }),

    update: adminProcedure
      .input(
        z.object({
          id: z.number(),
          title: z.string().optional(),
          content: z.string().optional(),
          status: z.enum(["draft", "published", "archived"]).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const { id, ...updates } = input;

        const result = await db.update(journalArticles).set(updates).where(eq(journalArticles.id, id));

        return result;
      }),

    delete: adminProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db.delete(journalArticles).where(eq(journalArticles.id, input.id));

        return result;
      }),
  }),
});
