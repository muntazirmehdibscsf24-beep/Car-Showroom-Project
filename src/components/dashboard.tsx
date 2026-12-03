"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { api } from "@/lib/client-api";
import { pkr } from "@/lib/demo";
type Vehicle = {
  id: number;
  slug: string;
  name: string;
  category: string;
  description: string;
  archived: boolean;
  variants: {
    id: string;
    name: string;
    price: number;
    inventory: { available: number } | null;
  }[];
};
type Order = {
  id: string;
  reference: string;
  customerName: string;
  total: number;
  deposit: number;
  status: string;
  variant: { name: string; vehicle: { name: string } };
  color: { name: string };
  payment: { amount: number; status: string } | null;
};
type Appointment = {
  id: string;
  date: string;
  city: string;
  status: string;
  vehicle: { name: string };
  user: { name: string };
};
type Data = {
  user: { name: string; role: string };
  orders: Order[];
  testDrives: Appointment[];
  customers?: { id: string; name: string; email: string; role: string }[];
  vehicles?: Vehicle[];
  inquiries: { id: string; message: string; status: string }[];
};
export function Dashboard({ admin = false }: { admin?: boolean }) {
  const router = useRouter();
  const [data, setData] = useState<Data | null>(null),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  async function refresh() {
    const r = await fetch("/api/backend" + (admin ? "?admin=1" : ""));
    const d = await r.json();
    if (!r.ok) throw new Error(d.error);
    setData(d);
  }
  useEffect(() => {
    fetch("/api/backend" + (admin ? "?admin=1" : ""))
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error);
        setData(d);
      })
      .catch((e) => setError(e.message));
  }, [admin]);
  async function act(action: string, body: Record<string, unknown>) {
    try {
      await api(action, body);
      await refresh();
      router.refresh();
      setNotice("Saved successfully.");
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function inquiry(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await act("inquiry", Object.fromEntries(new FormData(e.currentTarget)));
  }
  return (
    <>
      <div className="dashboard-nav">
        <Link href="/dashboard">My garage</Link>
        {data?.user.role === "ADMIN" && (
          <Link href="/admin">Administration</Link>
        )}
        <Link href="/login">Log in / register</Link>
        {data && (
          <button
            className="text-link"
            onClick={async () => {
              await api("logout");
              router.push("/login");
              router.refresh();
            }}
          >
            Log out
          </button>
        )}
      </div>
      <p role="alert" className="form-error">
        {error}
      </p>
      <p role="status">{notice}</p>
      {data && (
        <>
          <p className="eyebrow">
            {data.user.name} · {admin ? "Administration" : "Your account"}
          </p>
          <div className="metric-grid">
            <div>
              <span>Orders</span>
              <strong>{data.orders.length}</strong>
            </div>
            <div>
              <span>Test drives</span>
              <strong>{data.testDrives.length}</strong>
            </div>
            <div>
              <span>Simulated deposits</span>
              <strong>
                {pkr(
                  data.orders.reduce(
                    (sum, o) =>
                      sum +
                      (o.payment?.status === "SIMULATED_PAID"
                        ? o.payment.amount
                        : 0),
                    0,
                  ),
                )}
              </strong>
            </div>
          </div>
          <h2>Order tracking</h2>
          <div className="table-scroll">
            <table className="requests-table">
              <thead>
                <tr>
                  <th>Reference / customer</th>
                  <th>Vehicle</th>
                  <th>Price / deposit</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {data.orders.map((o) => (
                  <tr key={o.id}>
                    <td>
                      {o.reference}
                      <small>{o.customerName}</small>
                    </td>
                    <td>
                      {o.variant.vehicle.name}
                      <small>
                        {o.variant.name} · {o.color.name}
                      </small>
                    </td>
                    <td>
                      {pkr(o.total)}
                      <small>
                        {pkr(o.deposit)} · {o.payment?.status ?? "Unpaid"}
                      </small>
                    </td>
                    <td>{o.status}</td>
                    <td>
                      <Link className="text-link" href={"/checkout/" + o.id}>
                        View order
                      </Link>
                      {admin ? (
                        <select
                          aria-label={"Status " + o.reference}
                          value={o.status}
                          onChange={(e) =>
                            act("order-status", {
                              id: o.id,
                              status: e.target.value,
                            })
                          }
                        >
                          {[
                            "AWAITING_PAYMENT",
                            "CONFIRMED",
                            "PROCESSING",
                            "DELIVERED",
                            "CANCELLED",
                          ].map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      ) : (
                        o.status === "AWAITING_PAYMENT" && (
                          <button
                            className="text-link"
                            onClick={() =>
                              act("order-status", {
                                id: o.id,
                                status: "CANCELLED",
                              })
                            }
                          >
                            Cancel reservation
                          </button>
                        )
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!data.orders.length && (
            <div className="empty-state">
              <p>Your next journey starts here.</p>
              <Link href="/vehicles" className="button button-primary">
                Explore collection
              </Link>
            </div>
          )}
          <h2>Test drive appointments</h2>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Vehicle / customer</th>
                  <th>Date / city</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.testDrives.map((t) => (
                  <tr key={t.id}>
                    <td>
                      {t.vehicle.name}
                      <small>{t.user.name}</small>
                    </td>
                    <td>
                      {t.date}
                      <small>{t.city}</small>
                    </td>
                    <td>
                      {admin ? (
                        <select
                          value={t.status}
                          aria-label={"Appointment " + t.id}
                          onChange={(e) =>
                            act("appointment", {
                              id: t.id,
                              status: e.target.value,
                            })
                          }
                        >
                          {[
                            "PENDING",
                            "CONFIRMED",
                            "COMPLETED",
                            "CANCELLED",
                          ].map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      ) : (
                        t.status
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <section className="admin-inventory">
            <h2>Inquiries</h2>
            {data.inquiries.map((i) => (
              <p key={i.id}>
                {i.message} · {i.status}{" "}
                {admin && i.status === "OPEN" && (
                  <button
                    className="text-link"
                    onClick={() => act("inquiry-status", { id: i.id })}
                  >
                    Resolve
                  </button>
                )}
              </p>
            ))}
            {!admin && (
              <form onSubmit={inquiry}>
                <label className="field">
                  How can we help?
                  <textarea name="message" required maxLength={2000} />
                </label>
                <button className="button button-outline">Send inquiry</button>
              </form>
            )}
          </section>
          {admin && (
            <>
              <section className="admin-inventory">
                <h2>Vehicles, variants & inventory</h2>
                <p className="demo-banner">
                  All catalog prices are illustrative PKR values. Stock is
                  available inventory after reservations. Deleting archives a
                  vehicle and preserves order history.
                </p>
                <VehicleEditor save={(body) => act("vehicle", body)} />
                {data.vehicles?.map((v) => (
                  <details key={v.id}>
                    <summary>
                      {v.name} {v.archived ? "· Archived" : ""}
                    </summary>
                    {v.variants.map((variant) => (
                      <VehicleEditor
                        key={variant.id}
                        vehicle={v}
                        variant={variant}
                        save={(body) => act("vehicle", body)}
                      />
                    ))}
                    <VehicleEditor
                      vehicle={v}
                      save={(body) => act("vehicle", body)}
                    />
                    <button
                      className="button button-outline"
                      onClick={() => act("delete-vehicle", { id: v.id })}
                    >
                      Archive / delete vehicle
                    </button>
                  </details>
                ))}
              </section>
              <section className="admin-inventory">
                <h2>Customers</h2>
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Role</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.customers?.map((c) => (
                        <tr key={c.id}>
                          <td>
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                act("customer", {
                                  id: c.id,
                                  name: new FormData(e.currentTarget).get(
                                    "name",
                                  ),
                                });
                              }}
                            >
                              <input
                                name="name"
                                defaultValue={c.name}
                                aria-label="Customer name"
                                required
                                maxLength={80}
                              />
                              <button className="text-link">
                                Save customer
                              </button>
                            </form>
                          </td>
                          <td>{c.email}</td>
                          <td>{c.role}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
              <section className="admin-inventory">
                <h2>Payments</h2>
                {data.orders
                  .filter((o) => o.payment)
                  .map((o) => (
                    <p key={o.id}>
                      {o.reference} · {pkr(o.payment!.amount)} ·{" "}
                      {o.payment!.status}
                    </p>
                  ))}
              </section>
            </>
          )}
        </>
      )}
    </>
  );
}
function VehicleEditor({
  vehicle,
  variant,
  save,
}: {
  vehicle?: Vehicle;
  variant?: Vehicle["variants"][number];
  save: (body: Record<string, unknown>) => Promise<void>;
}) {
  return (
    <form
      className="form-grid"
      onSubmit={async (e) => {
        e.preventDefault();
        await save(Object.fromEntries(new FormData(e.currentTarget)));
      }}
    >
      {variant && <input type="hidden" name="variantId" value={variant.id} />}
      {[
        ["slug", "Vehicle slug", vehicle?.slug],
        ["name", "Vehicle name", vehicle?.name],
        ["category", "Category", vehicle?.category],
        ["description", "Description", vehicle?.description],
        ["variant", "Variant name", variant?.name],
        ["price", "Demo price PKR", variant?.price],
        ["stock", "Available inventory", variant?.inventory?.available ?? 5],
      ].map(([key, label, value]) => (
        <label className="field" key={String(key)}>
          {label}
          <input
            name={String(key)}
            readOnly={key === "slug" && Boolean(vehicle)}
            defaultValue={value ?? ""}
            required
            type={key === "price" || key === "stock" ? "number" : "text"}
            min={key === "price" ? 1 : 0}
            maxLength={500}
          />
        </label>
      ))}
      <button className="button button-primary">
        {variant ? "Save variant" : vehicle ? "Add variant" : "Add vehicle"}
      </button>
    </form>
  );
}
