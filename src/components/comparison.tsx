"use client";
import { useCatalog } from "@/components/catalog-provider";
import { useState } from "react";
import Link from "next/link";
import { demoNotice, pkr } from "@/lib/demo";
import { VehicleImage } from "./vehicle-image";
function ComparisonContent({ initial }: { initial?: string }) {
  const demoVehicles = useCatalog();
  const first =
    demoVehicles.find((v) => v.slug === initial)?.slug ?? demoVehicles[0].slug;
  const [selected, setSelected] = useState([
    first,
    demoVehicles.find((v) => v.slug !== first)?.slug ?? first,
  ]);
  const vehicles = selected.map((slug) =>
    demoVehicles.find((v) => v.slug === slug)!,
  );
  const rows: [string, (v: (typeof demoVehicles)[number]) => string][] = [
    ["Starting price", (v) => pkr(v.price)],
    ["Body type", (v) => v.category],
    ["Engine", (v) => v.engine],
    ["Power", (v) => v.power],
    ["Transmission", (v) => v.transmission],
    ["Seating", (v) => String(v.seats)],
    ["Variants", (v) => v.variants.join(" / ")],
  ];
  return (
    <>
      <p className="demo-banner">{demoNotice}</p>
      <div className="comparison-grid">
        {vehicles.map((vehicle, index) => (
          <div key={index}>
            <label className="field">
              Model {index + 1}
              <select
                value={selected[index]}
                onChange={(e) =>
                  setSelected(
                    selected.map((slug, i) =>
                      i === index ? e.target.value : slug,
                    ),
                  )
                }
              >
                {demoVehicles.map((v) => (
                  <option
                    key={v.slug}
                    value={v.slug}
                    disabled={selected.some(
                      (slug, i) => i !== index && slug === v.slug,
                    )}
                  >
                    {v.name}
                  </option>
                ))}
              </select>
            </label>
            <VehicleImage vehicle={vehicle} />
            <h2>{vehicle.name}</h2>
            <Link href={`/vehicles/${vehicle.slug}`} className="text-link">
              Explore model
            </Link>
          </div>
        ))}
      </div>
      <div className="table-scroll">
        <table className="compare-table">
          <caption className="sr-only">
            Illustrative vehicle specification comparison
          </caption>
          <thead>
            <tr>
              <th scope="col">Specification · Demo</th>
              {vehicles.map((v, i) => (
                <th key={i} scope="col">
                  {v.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, get]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                {vehicles.map((v, i) => (
                  <td key={i}>{get(v)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="actions comparison-action">
        <Link href="/test-drive" className="button button-primary">
          Experience your favorite
        </Link>
      </div>
    </>
  );
}

export function Comparison(props: Parameters<typeof ComparisonContent>[0]) {
  const vehicles = useCatalog();
  return vehicles.length ? (
    <ComparisonContent {...props} />
  ) : (
    <p>No vehicles available.</p>
  );
}
