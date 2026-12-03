"use client";
import { useState } from "react";
import Link from "next/link";
import { type DemoVehicle, demoNotice, finishes, pkr } from "@/lib/demo";
import { VehicleImage } from "./vehicle-image";
export function VehicleDetail({ vehicle }: { vehicle: DemoVehicle }) {
  const [variant, setVariant] = useState(vehicle.variants[0]);
  const [color, setColor] = useState(finishes[0].name);
  const bookingQuery = new URLSearchParams({
    vehicle: vehicle.slug,
    variant,
    color,
  });
  return (
    <>
      <div className="detail-layout">
        <div>
          <VehicleImage vehicle={vehicle} className="detail-photo" priority />
          <p className="small-note">
            Reference imagery · Exterior appearance is illustrative.
          </p>
        </div>
        <div className="detail-copy">
          <p className="eyebrow">Toyota · {vehicle.category}</p>
          <h1>{vehicle.name}</h1>
          <p className="intro-text">{vehicle.tagline}</p>
          <p className="price-label">Demo starting price</p>
          <p className="big-price">{pkr(vehicle.price)}</p>
          <label className="field">
            Explore a variant
            <select
              value={variant}
              onChange={(e) => setVariant(e.target.value)}
            >
              {vehicle.variants.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <fieldset className="color-picker">
            <legend>Selected finish · {color}</legend>
            {finishes.map((f) => (
              <button
                title={f.name}
                key={f.name}
                aria-label={f.name}
                aria-pressed={color === f.name}
                onClick={() => setColor(f.name)}
                style={{ background: f.hex }}
              />
            ))}
          </fieldset>
          <p className="small-note">
            Finish selection is saved with your demo request. Reference image
            shows its original finish.
          </p>
          <div className="actions">
            <Link
              href={`/booking?${bookingQuery}`}
              className="button button-primary"
            >
              Reserve this model
            </Link>
            <Link
              href={`/test-drive?${bookingQuery}`}
              className="button button-outline"
            >
              Arrange a test drive
            </Link>
          </div>
          <Link className="text-link" href={`/compare?vehicle=${vehicle.slug}`}>
            Compare with the collection
          </Link>
        </div>
      </div>
      <p className="demo-banner">{demoNotice}</p>
      <section className="spec-section">
        <div>
          <p className="eyebrow">A closer look</p>
          <h2>
            Considered in
            <br />
            <em>every detail.</em>
          </h2>
        </div>
        <div className="spec-accordions">
          <details open>
            <summary>Performance & powertrain</summary>
            <dl className="spec-list">
              <div>
                <dt>Engine</dt>
                <dd>{vehicle.engine}</dd>
              </div>
              <div>
                <dt>Power output</dt>
                <dd>{vehicle.power}</dd>
              </div>
              <div>
                <dt>Transmission</dt>
                <dd>{vehicle.transmission}</dd>
              </div>
            </dl>
          </details>
          <details>
            <summary>Cabin & body</summary>
            <dl className="spec-list">
              <div>
                <dt>Body type</dt>
                <dd>{vehicle.category}</dd>
              </div>
              <div>
                <dt>Seating</dt>
                <dd>{vehicle.seats} people</dd>
              </div>
            </dl>
          </details>
          <details>
            <summary>Variants & finishes</summary>
            <p>{vehicle.variants.join(" · ")}</p>
            <p>{finishes.map((f) => f.name).join(" · ")}</p>
          </details>
        </div>
      </section>
    </>
  );
}
