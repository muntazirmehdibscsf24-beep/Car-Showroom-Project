"use client";
import { useRouter } from "next/navigation";
import { useCatalog } from "@/components/catalog-provider";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Check, CalendarDays, ShieldCheck } from "lucide-react";
import { finishes, pkr, type DemoRequest } from "@/lib/demo";
import { api } from "@/lib/client-api";
import { VehicleImage } from "./vehicle-image";

function RequestFormContent({
  kind,
  initial,
}: {
  kind: DemoRequest["kind"];
  initial: { vehicle?: string; variant?: string; color?: string };
}) {
  const router = useRouter();
  const demoVehicles = useCatalog();
  const initialVehicle =
    demoVehicles.find((v) => v.slug === initial.vehicle) ?? demoVehicles[0];
  const [slug, setSlug] = useState(initialVehicle.slug);
  const [variant, setVariant] = useState(
    initialVehicle.variants.includes(initial.variant ?? "")
      ? initial.variant!
      : initialVehicle.variants[0],
  );
  const [color, setColor] = useState(
    finishes.some((f) => f.name === initial.color)
      ? initial.color!
      : finishes[0].name,
  );
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const vehicle = demoVehicles.find((v) => v.slug === slug)!;
  const today = new Date();
  const minDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const data = new FormData(event.currentTarget);
    const request: DemoRequest = {
      id: crypto.randomUUID(),
      kind,
      vehicle: slug,
      variant,
      color,
      name: String(data.get("name")).trim(),
      email: String(data.get("email")).trim(),
      phone: String(data.get("phone")).trim(),
      city: String(data.get("city")),
      date: String(data.get("date")),
      status: "Pending",
    };
    if (!request.name || (kind === "test-drive" && request.date < minDate)) {
      setError("Enter your name and choose today or a future date.");
      return;
    }
    setBusy(true);
    try {
      const result = await api(
        kind === "booking" ? "book" : "test-drive",
        request,
      );
      if (kind === "booking") {
        router.push("/checkout/" + result.id);
        router.refresh();
        return;
      }
      setResult(result.id);
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (result)
    return (
      <div className="success-panel">
        <Check size={44} />
        <p className="eyebrow">Appointment saved</p>
        <h2>Your journey is taking shape.</h2>
        <p>
          Your {kind === "booking" ? "booking" : "test drive request"} for the{" "}
          {vehicle.name} has been saved to your account.
        </p>
        <p className="small-note">
          Reference {result.slice(0, 8).toUpperCase()}
        </p>
        <Link href="/dashboard" className="button button-primary">
          View in my garage
        </Link>
      </div>
    );
  return (
    <div className="request-layout">
      <form className="request-form" onSubmit={submit}>
        <p className="demo-banner">
          Local demo · No payment or dealership submission.
        </p>
        <p>
          <Link className="text-link" href="/login">
            Log in or register before booking
          </Link>
        </p>
        <h2>Your chosen Toyota</h2>
        <div className="form-grid">
          <label className="field">
            Model
            <select
              value={slug}
              onChange={(e) => {
                setSlug(e.target.value);
                setVariant(
                  demoVehicles.find((v) => v.slug === e.target.value)!
                    .variants[0],
                );
              }}
            >
              {demoVehicles.map((v) => (
                <option value={v.slug} key={v.slug}>
                  {v.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Variant
            <select
              value={variant}
              onChange={(e) => setVariant(e.target.value)}
            >
              {vehicle.variants.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Finish preference
            <select value={color} onChange={(e) => setColor(e.target.value)}>
              {finishes.map((f) => (
                <option key={f.name}>{f.name}</option>
              ))}
            </select>
          </label>
          {kind === "test-drive" && (
            <label className="field">
              Preferred date
              <input name="date" type="date" required min={minDate} />
            </label>
          )}
        </div>
        <h2>A little about you</h2>
        <div className="form-grid">
          <label className="field">
            Full name
            <input name="name" autoComplete="name" required maxLength={80} />
          </label>
          <p className="small-note">
            Your reservation uses the email on your signed-in account.
          </p>
          <label className="field">
            Phone number
            <input
              type="tel"
              name="phone"
              autoComplete="tel"
              placeholder="+92 300 1234567"
              required
              pattern="[+0-9 ()-]{7,20}"
            />
          </label>
          <label className="field">
            Preferred city
            <select name="city" required>
              <option value="">Choose city</option>
              {[
                "Karachi",
                "Lahore",
                "Islamabad",
                "Rawalpindi",
                "Faisalabad",
                "Sukkur",
              ].map((city) => (
                <option key={city}>{city}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="checkbox-field">
          <input required type="checkbox" />I agree to store my details with
          this reservation.
        </label>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <button disabled={busy} className="button button-primary" type="submit">
          Continue with {kind === "booking" ? "booking" : "test drive"}
        </button>
      </form>
      <aside className="request-summary">
        <VehicleImage vehicle={vehicle} />
        <p className="eyebrow">Your next chapter</p>
        <h2>{vehicle.name}</h2>
        <p>
          {variant} · {color}
        </p>
        <p className="demo-price">Demo from {pkr(vehicle.price)}</p>
        <div className="summary-feature">
          <CalendarDays size={20} />
          <p>
            Choose a preferred date. Your appointment status is available in
            your dashboard.
          </p>
        </div>
        <div className="summary-feature">
          <ShieldCheck size={20} />
          <p>
            Reservations are stored securely in your account. Prices are demo
            values.
          </p>
        </div>
      </aside>
    </div>
  );
}

export function RequestForm(props: Parameters<typeof RequestFormContent>[0]) {
  const vehicles = useCatalog();
  return vehicles.length ? (
    <RequestFormContent {...props} />
  ) : (
    <p>No vehicles are currently available.</p>
  );
}
