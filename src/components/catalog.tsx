"use client";
import { useCatalog } from "@/components/catalog-provider";
import Link from "next/link";
import { useState } from "react";
import { Search } from "lucide-react";
import { demoNotice, pkr } from "@/lib/demo";
import { VehicleImage } from "./vehicle-image";

export function Catalog() {
  const demoVehicles = useCatalog();
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [order, setOrder] = useState("featured");
  const vehicles = demoVehicles
    .filter(
      (v) =>
        (category === "All" || category === v.category) &&
        v.name.toLowerCase().includes(query.toLowerCase()),
    )
    .sort((a, b) =>
      order === "low"
        ? a.price - b.price
        : order === "high"
          ? b.price - a.price
          : 0,
    );
  return (
    <>
      <div className="catalog-toolbar">
        <div className="filter-tabs" aria-label="Filter by body type">
          {["All", "Sedan", "SUV", "Pickup", "Hybrid"].map((item) => (
            <button
              key={item}
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <label className="search-field">
          <Search size={17} />
          <input
            aria-label="Search vehicles"
            placeholder="Find your Toyota"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select
          aria-label="Sort vehicles"
          value={order}
          onChange={(e) => setOrder(e.target.value)}
        >
          <option value="featured">Featured</option>
          <option value="low">Price, low to high</option>
          <option value="high">Price, high to low</option>
        </select>
      </div>
      <p className="small-note">{demoNotice}</p>
      <div className="catalog-grid">
        {vehicles.map((vehicle) => (
          <article className="catalog-vehicle" key={vehicle.slug}>
            <Link href={`/vehicles/${vehicle.slug}`}>
              <VehicleImage vehicle={vehicle} />
            </Link>
            <div className="catalog-copy">
              <p className="eyebrow">{vehicle.category} · Toyota</p>
              <h2>
                <Link href={`/vehicles/${vehicle.slug}`}>{vehicle.name}</Link>
              </h2>
              <p>{vehicle.tagline}</p>
              <div className="catalog-specs">
                <span>{vehicle.engine}</span>
                <span>{vehicle.transmission}</span>
              </div>
              <div className="vehicle-heading">
                <div>
                  <span className="small-note">Demo starting price</span>
                  <strong>{pkr(vehicle.price)}</strong>
                </div>
                <Link className="text-link" href={`/vehicles/${vehicle.slug}`}>
                  Discover model
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
      {vehicles.length === 0 && (
        <div className="empty-state">
          <h2>No matching models</h2>
          <p>Try a different name or body type.</p>
          <button
            className="button button-outline"
            onClick={() => {
              setCategory("All");
              setQuery("");
            }}
          >
            Reset filters
          </button>
        </div>
      )}
    </>
  );
}
