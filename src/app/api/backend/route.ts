import { NextRequest } from "next/server";
import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  currentUser,
  hashPassword,
  verifyPassword,
  loginSession,
  logoutSession,
} from "@/lib/auth";
import { catalog } from "@/lib/catalog";

function text(value: unknown, max = 120) {
  if (typeof value !== "string" || !value.trim() || value.length > max)
    throw new Error("Invalid customer input");
  return value.trim();
}
const statuses = [
  "AWAITING_PAYMENT",
  "CONFIRMED",
  "PROCESSING",
  "DELIVERED",
  "CANCELLED",
];
const loginAttempts = new Map<string, { count: number; until: number }>();
export async function GET(request: NextRequest) {
  if (request.nextUrl.searchParams.get("catalog"))
    return Response.json(await catalog());
  const user = await currentUser();
  if (!user) return Response.json({ error: "Please log in" }, { status: 401 });
  const admin = request.nextUrl.searchParams.has("admin");
  if (admin && user.role !== "ADMIN")
    return Response.json({ error: "Admin access required" }, { status: 403 });
  return Response.json({
    user: { name: user.name, email: user.email, role: user.role },
    orders: await prisma.order.findMany({
      where: admin ? {} : { userId: user.id },
      include: {
        variant: { include: { vehicle: true } },
        color: true,
        payment: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    testDrives: await prisma.testDrive.findMany({
      where: admin ? {} : { userId: user.id },
      include: { vehicle: true, user: { select: { name: true, email: true } } },
    }),
    inquiries: await prisma.inquiry.findMany({
      where: admin ? {} : { userId: user.id },
    }),
    ...(admin
      ? {
          customers: await prisma.user.findMany({
            select: { id: true, name: true, email: true, role: true },
          }),
          vehicles: await prisma.vehicle.findMany({
            include: {
              variants: { include: { inventory: true } },
              colors: true,
              specifications: true,
            },
          }),
        }
      : {}),
  });
}
export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== request.nextUrl.origin)
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  try {
    const b = await request.json();
    const action = text(b.action, 40);
    if (action === "register" || action === "login") {
      const bucket = String(b.email).toLowerCase().slice(0, 120);
      const attempts = loginAttempts.get(bucket);
      if (attempts && attempts.until > Date.now() && attempts.count >= 8)
        return Response.json(
          { error: "Too many attempts. Try again in 15 minutes." },
          { status: 429 },
        );
      loginAttempts.set(bucket, {
        count: attempts && attempts.until > Date.now() ? attempts.count + 1 : 1,
        until: Date.now() + 900000,
      });
      const email = text(b.email).toLowerCase(),
        password = text(b.password, 128);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 10)
        throw new Error(
          "Use a valid email and a password of at least 10 characters",
        );
      let user = await prisma.user.findUnique({ where: { email } });
      if (action === "register") {
        if (email === "admin@muntazirmotors.pk")
          throw new Error("This email is reserved for the showroom admin");
        if (user) throw new Error("Account already exists");
        user = await prisma.user.create({
          data: {
            email,
            name: text(b.name, 80),
            passwordHash: hashPassword(password),
          },
        });
      } else if (!user || !verifyPassword(password, user.passwordHash))
        throw new Error("Invalid credentials");
      await loginSession(user!.id);
      loginAttempts.delete(bucket);
      return Response.json({ ok: true });
    }
    const user = await currentUser();
    if (!user)
      return Response.json(
        { error: "Please log in to continue" },
        { status: 401 },
      );
    if (action === "logout") {
      await logoutSession();
      return Response.json({ ok: true });
    }
    if (action === "book") {
      const requestKey = user.id + ":" + text(b.id, 80);
      const previous = await prisma.order.findUnique({ where: { requestKey } });
      if (previous) return Response.json(previous);
      const name = text(b.name, 80),
        phone = text(b.phone, 20),
        city = text(b.city, 60);
      if (!/^[+0-9 ()-]{7,20}$/.test(phone)) throw new Error("Invalid phone");
      const result = await prisma.$transaction(async (tx) => {
        const variant = await tx.variant.findFirst({
          where: {
            name: text(b.variant),
            vehicle: { slug: text(b.vehicle), archived: false },
          },
        });
        if (!variant) throw new Error("Variant unavailable");
        const color = await tx.color.findFirst({
          where: { vehicleId: variant.vehicleId, name: text(b.color) },
        });
        if (!color) throw new Error("Color unavailable");
        const activeKey = user.id + ":" + variant.id;
        if (await tx.order.findUnique({ where: { activeKey } }))
          throw new Error("An active booking already exists for this variant");
        const stock = await tx.inventory.updateMany({
          where: { variantId: variant.id, available: { gt: 0 } },
          data: { available: { decrement: 1 } },
        });
        if (!stock.count) throw new Error("This variant is out of stock");
        return tx.order.create({
          data: {
            reference: "MM-" + randomUUID().slice(0, 12).toUpperCase(),
            userId: user.id,
            variantId: variant.id,
            colorId: color.id,
            requestKey,
            activeKey,
            customerName: name,
            phone,
            city,
            total: variant.price,
            deposit: Math.round(variant.price * 0.05),
          },
        });
      });
      return Response.json(result);
    }
    if (action === "pay") {
      const order = await prisma.$transaction(async (tx) => {
        const order = await tx.order.findFirst({
          where: { id: text(b.id), userId: user.id },
        });
        if (!order) throw new Error("Order not found");
        if (order.status === "CANCELLED")
          throw new Error("Cancelled orders cannot be paid");
        if (order.status !== "AWAITING_PAYMENT") {
          if (await tx.payment.findUnique({ where: { orderId: order.id } }))
            return order;
          throw new Error("Order cannot be paid");
        }
        await tx.order.update({
          where: { id: order.id, status: "AWAITING_PAYMENT" },
          data: { status: "CONFIRMED" },
        });
        await tx.payment.create({
          data: { orderId: order.id, amount: order.deposit },
        });
        return order;
      });
      return Response.json(order);
    }
    if (action === "test-drive") {
      const date = text(b.date, 10);
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date ||
        date < new Date().toISOString().slice(0, 10)
      )
        throw new Error("Choose a future date");
      const vehicle = await prisma.vehicle.findFirst({
        where: { slug: text(b.vehicle), archived: false },
      });
      if (!vehicle) throw new Error("Vehicle unavailable");
      return Response.json(
        await prisma.testDrive.create({
          data: {
            userId: user.id,
            vehicleId: vehicle.id,
            date,
            city: text(b.city, 60),
            phone: text(b.phone, 20),
          },
        }),
      );
    }
    if (action === "inquiry")
      return Response.json(
        await prisma.inquiry.create({
          data: { userId: user.id, message: text(b.message, 2000) },
        }),
      );
    if (action === "order-status") {
      const status = text(b.status, 30);
      if (!statuses.includes(status)) throw new Error("Invalid status");
      return Response.json(
        await prisma.$transaction(async (tx) => {
          const order = await tx.order.findFirst({
            where: {
              id: text(b.id),
              ...(user.role === "ADMIN" ? {} : { userId: user.id }),
            },
            include: { payment: true },
          });
          if (!order) throw new Error("Order not found");
          if (
            user.role !== "ADMIN" &&
            (status !== "CANCELLED" || order.status !== "AWAITING_PAYMENT")
          )
            throw new Error("Contact admin to change this order");
          if (order.status === status) return order;
          if (order.status === "CANCELLED" || order.status === "DELIVERED")
            throw new Error("Finalized order cannot change");
          const transitions: Record<string, string[]> = {
            AWAITING_PAYMENT: ["CANCELLED"],
            CONFIRMED: ["PROCESSING", "DELIVERED", "CANCELLED"],
            PROCESSING: ["DELIVERED", "CANCELLED"],
          };
          if (!transitions[order.status]?.includes(status))
            throw new Error("Invalid order transition");
          if (status !== "CANCELLED" && !order.payment)
            throw new Error("Deposit required first");
          const updated = await tx.order.update({
            where: { id: order.id, status: order.status },
            data: {
              status,
              ...(["CANCELLED", "DELIVERED"].includes(status)
                ? { activeKey: null }
                : {}),
            },
          });
          if (status === "CANCELLED") {
            await tx.inventory.update({
              where: { variantId: order.variantId },
              data: { available: { increment: 1 } },
            });
            await tx.payment.updateMany({
              where: { orderId: order.id },
              data: { status: "SIMULATED_REFUNDED" },
            });
          }
          return updated;
        }),
      );
    }
    if (user.role !== "ADMIN")
      return Response.json({ error: "Admin access required" }, { status: 403 });
    if (action === "customer")
      return Response.json(
        await prisma.user.update({
          where: { id: text(b.id) },
          data: { name: text(b.name, 80) },
          select: { id: true, name: true, email: true },
        }),
      );
    if (action === "appointment") {
      if (
        !["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED"].includes(b.status)
      )
        throw new Error("Invalid status");
      return Response.json(
        await prisma.testDrive.update({
          where: { id: text(b.id) },
          data: { status: b.status },
        }),
      );
    }
    if (action === "inquiry-status")
      return Response.json(
        await prisma.inquiry.update({
          where: { id: text(b.id) },
          data: { status: "RESOLVED" },
        }),
      );
    if (action === "delete-vehicle")
      return Response.json(
        await prisma.vehicle.update({
          where: { id: Number(b.id) },
          data: { archived: true },
        }),
      );
    if (action === "vehicle") {
      const name = text(b.name, 80),
        slug = text(b.slug, 80);
      if (!/^[a-z0-9-]+$/.test(slug)) throw new Error("Invalid slug");
      const variantName = text(b.variant);
      const price = Number(b.price),
        stock = Number(b.stock);
      if (
        !Number.isSafeInteger(price) ||
        price < 1 ||
        price > 1000000000 ||
        !Number.isSafeInteger(stock) ||
        stock < 0 ||
        stock > 10000
      )
        throw new Error("Invalid price or stock");
      return Response.json(
        await prisma.$transaction(async (tx) => {
          const vehicle = await tx.vehicle.upsert({
            where: { slug },
            create: {
              slug,
              name,
              category: text(b.category, 40),
              powertrain: "Demo",
              description: text(b.description, 500),
              silhouette: "suv",
              position: 10,
            },
            update: {
              name,
              category: text(b.category, 40),
              description: text(b.description, 500),
              archived: false,
            },
          });
          const existingVariant = b.variantId
            ? await tx.variant.findFirst({
                where: { id: text(b.variantId), vehicleId: vehicle.id },
              })
            : null;
          if (b.variantId && !existingVariant)
            throw new Error("Variant does not belong to this vehicle");
          const variant = existingVariant
            ? await tx.variant.update({
                where: { id: existingVariant.id },
                data: { name: variantName, price },
              })
            : await tx.variant.upsert({
                where: {
                  vehicleId_name: { vehicleId: vehicle.id, name: variantName },
                },
                create: { vehicleId: vehicle.id, name: variantName, price },
                update: { price },
              });
          await tx.inventory.upsert({
            where: { variantId: variant.id },
            create: { variantId: variant.id, available: stock },
            update: { available: stock },
          });
          for (const color of ["Platinum Pearl", "Graphite", "Bronze"])
            await tx.color.upsert({
              where: { vehicleId_name: { vehicleId: vehicle.id, name: color } },
              create: { vehicleId: vehicle.id, name: color, hex: "#b58b60" },
              update: {},
            });
          return vehicle;
        }),
      );
    }
    throw new Error("Unknown action");
  } catch (error) {
    const message =
      error instanceof Prisma.PrismaClientKnownRequestError
        ? error.code === "P2002"
          ? "This request already exists"
          : "Operation could not complete. Refresh and retry."
        : error instanceof Error
          ? error.message
          : "Request failed";
    return Response.json({ error: message }, { status: 400 });
  }
}
