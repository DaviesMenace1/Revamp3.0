import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { adminRouter } from "./admin";
import { z } from "zod";
import {
  getFeaturedProjects,
  getProjectBySlug,
  getProjectsByCategory,
  getFeaturedProducts,
  getNewArrivalProducts,
  getProductBySlug,
  searchProducts,
  getFeaturedCollections,
  getCollectionBySlug,
  getFeaturedArticles,
  getArticlesByCategory,
  getArticleBySlug,
  getFeaturedTestimonials,
  getActiveHeroSlides,
  createConsultation,
  getUserOrders,
  getUserCart,
  getUserWishlist,
  getUserMembership,
  getUserLoyaltyAccount,
  getUserSupportTickets,
  getUserTradeApplication,
} from "./db";
import { getDb } from "./db";
import { consultations, orders, supportTickets, tradeApplications } from "../drizzle/schema";

export const appRouter = router({
  system: systemRouter,
  admin: adminRouter,
  
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Homepage
  homepage: router({
    getHeroSlides: publicProcedure.query(async () => {
      return getActiveHeroSlides();
    }),

    getFeaturedProjects: publicProcedure.query(async () => {
      return getFeaturedProjects(6);
    }),

    getFeaturedCollections: publicProcedure.query(async () => {
      return getFeaturedCollections(6);
    }),

    getNewArrivals: publicProcedure.query(async () => {
      return getNewArrivalProducts(8);
    }),

    getFeaturedArticles: publicProcedure.query(async () => {
      return getFeaturedArticles(6);
    }),

    getTestimonials: publicProcedure.query(async () => {
      return getFeaturedTestimonials(6);
    }),
  }),

  // Projects
  projects: router({
    list: publicProcedure
      .input(
        z.object({
          category: z.string().optional(),
          limit: z.number().default(12),
        })
      )
      .query(async ({ input }) => {
        if (input.category) {
          return getProjectsByCategory(input.category, input.limit);
        }
        return getFeaturedProjects(input.limit);
      }),

    getBySlug: publicProcedure
      .input(z.object({ slug: z.string() }))
      .query(async ({ input }) => {
        return getProjectBySlug(input.slug);
      }),
  }),

  // Products
  products: router({
    list: publicProcedure
      .input(
        z.object({
          search: z.string().optional(),
          limit: z.number().default(20),
        })
      )
      .query(async ({ input }) => {
        if (input.search) {
          return searchProducts(input.search, input.limit);
        }
        return getFeaturedProducts(input.limit);
      }),

    getBySlug: publicProcedure
      .input(z.object({ slug: z.string() }))
      .query(async ({ input }) => {
        return getProductBySlug(input.slug);
      }),

    featured: publicProcedure.query(async () => {
      return getFeaturedProducts(8);
    }),

    newArrivals: publicProcedure.query(async () => {
      return getNewArrivalProducts(8);
    }),
  }),

  // Collections
  collections: router({
    list: publicProcedure.query(async () => {
      return getFeaturedCollections(12);
    }),

    getBySlug: publicProcedure
      .input(z.object({ slug: z.string() }))
      .query(async ({ input }) => {
        return getCollectionBySlug(input.slug);
      }),
  }),

  // Journal/Articles
  journal: router({
    list: publicProcedure
      .input(
        z.object({
          category: z.string().optional(),
          limit: z.number().default(12),
        })
      )
      .query(async ({ input }) => {
        if (input.category) {
          return getArticlesByCategory(input.category, input.limit);
        }
        return getFeaturedArticles(input.limit);
      }),

    getBySlug: publicProcedure
      .input(z.object({ slug: z.string() }))
      .query(async ({ input }) => {
        return getArticleBySlug(input.slug);
      }),
  }),

  // Consultations
  consultations: router({
    create: publicProcedure
      .input(
        z.object({
          name: z.string().min(2),
          email: z.string().email(),
          phone: z.string().optional(),
          serviceType: z.string(),
          message: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        return createConsultation({
          name: input.name,
          email: input.email,
          phone: input.phone,
          serviceType: input.serviceType,
          message: input.message,
          status: "new",
        });
      }),
  }),

  // User Account
  account: router({
    orders: protectedProcedure.query(async ({ ctx }) => {
      return getUserOrders(ctx.user.id);
    }),

    wishlist: protectedProcedure.query(async ({ ctx }) => {
      return getUserWishlist(ctx.user.id);
    }),

    membership: protectedProcedure.query(async ({ ctx }) => {
      return getUserMembership(ctx.user.id);
    }),

    loyalty: protectedProcedure.query(async ({ ctx }) => {
      return getUserLoyaltyAccount(ctx.user.id);
    }),

    supportTickets: protectedProcedure.query(async ({ ctx }) => {
      return getUserSupportTickets(ctx.user.id);
    }),

    tradeApplication: protectedProcedure.query(async ({ ctx }) => {
      return getUserTradeApplication(ctx.user.id);
    }),

    createSupportTicket: protectedProcedure
      .input(
        z.object({
          subject: z.string().min(5),
          description: z.string().min(10),
          priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db.insert(supportTickets).values({
          userId: ctx.user.id,
          subject: input.subject,
          description: input.description,
          priority: input.priority,
          status: "open",
        });

        return result;
      }),

    applyForTrade: protectedProcedure
      .input(
        z.object({
          companyName: z.string().min(2),
          businessType: z.string(),
          description: z.string().optional(),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const db = await getDb();
        if (!db) throw new Error("Database not available");

        const result = await db.insert(tradeApplications).values({
          userId: ctx.user.id,
          companyName: input.companyName,
          businessType: input.businessType,
          description: input.description,
          status: "pending",
        });

        return result;
      }),
  }),

  // Cart
  cart: router({
    get: protectedProcedure.query(async ({ ctx }) => {
      return getUserCart(ctx.user.id);
    }),
  }),
});

export type AppRouter = typeof appRouter;
