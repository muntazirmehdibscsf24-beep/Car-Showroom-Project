"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client-api";
import { pkr } from "@/lib/demo";
type Order = {
  id: string;
  reference: string;
  customerName: string;
  city: string;
  phone: string;
  total: number;
  deposit: number;
  status: string;
  variant: { name: string; vehicle: { name: string } };
  color: { name: string };
  payment: { status: string } | null;
};
export function Checkout({ id }: { id: string }) {
  const [order, setOrder] = useState<Order | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    fetch("/api/backend")
      .then((r) => r.json())
      .then(async (d) => {
        if (d.user?.role === "ADMIN") {
          const response = await fetch("/api/backend?admin=1");
          if (response.ok) d = await response.json();
        }
        const row = d.orders?.find((o: Order) => o.id === id);
        if (!row) throw new Error(d.error ?? "Order unavailable");
        setOrder(row);
      })
      .catch((e) => setError(e.message));
  }, [id]);
  async function pay() {
    setBusy(true);
    try {
      await api("pay", { id });
      setOrder(
        order
          ? {
              ...order,
              status: "CONFIRMED",
              payment: { status: "SIMULATED_PAID" },
            }
          : null,
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="success-panel">
      <p className="eyebrow">Secure account checkout · Simulated deposit</p>
      <h2>
        {order?.payment?.status === "SIMULATED_REFUNDED"
          ? "Deposit refunded · Simulation"
          : order?.payment
            ? "Payment confirmed"
            : "Review your reservation"}
      </h2>
      <p role="alert">{error}</p>
      {order && (
        <>
          <h3>{order.variant.vehicle.name}</h3>
          <p>
            {order.variant.name} · {order.color.name}
          </p>
          <p>
            {order.customerName} · {order.phone} · {order.city}
          </p>
          <p>Reference {order.reference}</p>
          <dl className="spec-list">
            <div>
              <dt>Demo vehicle price</dt>
              <dd>{pkr(order.total)}</dd>
            </div>
            <div>
              <dt>Booking deposit · 5%</dt>
              <dd>{pkr(order.deposit)}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{order.status}</dd>
            </div>
          </dl>
          <p>
            This simulation records a payment in the database. No money is
            collected.
          </p>
          {order.status === "AWAITING_PAYMENT" && !order.payment && (
            <button
              className="button button-primary"
              disabled={busy}
              onClick={pay}
            >
              Confirm simulated deposit
            </button>
          )}
          <Link className="button button-outline" href="/dashboard">
            Track your order
          </Link>
        </>
      )}
      <Link className="text-link" href="/login">
        Account login
      </Link>
    </div>
  );
}
