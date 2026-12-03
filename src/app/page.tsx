import { catalog } from "@/lib/catalog";
import Image from "next/image";
import Link from "next/link";
import { Box, SlidersHorizontal, Compass } from "lucide-react";
import { SiteFrame } from "@/components/site-frame";
import { VehicleImage } from "@/components/vehicle-image";
import { pkr } from "@/lib/demo";
import gallery from "../../public/fortuner-gallery.png";
export default async function Home() {
  const demoVehicles = await catalog();
  return (
    <SiteFrame>
      <section className="hero cinematic">
        <Image
          src={gallery}
          alt="Illustrative bronze Toyota Fortuner in an architectural gallery"
          fill
          preload
          sizes="100vw"
          className="hero-image"
        />
        <div className="hero-scrim" />
        <div className="shell hero-inner">
          <div className="hero-copy" data-reveal>
            <p className="eyebrow">
              <span />
              Toyota collection · Pakistan
            </p>
            <h1>
              DRIVEN BY
              <br />
              <em>DISTINCTION.</em>
            </h1>
            <p className="hero-description">
              Extraordinary engineering.
              <br />
              An entirely new way to experience it.
            </p>
            <div className="actions">
              <Link className="button button-primary" href="/showroom">
                <Box size={17} />
                Enter the showroom
              </Link>
              <Link className="text-link" href="/vehicles">
                Discover the collection
              </Link>
            </div>
          </div>
          <div className="hero-credit">
            <span>The art of presence</span>
            <strong>Toyota Fortuner</strong>
          </div>
        </div>
        <div className="hero-bottom shell">
          <span>Designed for the road ahead.</span>
          <span>Scroll to discover ↓</span>
        </div>
      </section>
      <section className="intro-band shell" data-reveal>
        <p className="eyebrow">The Muntazir perspective</p>
        <h2>
          Technology with purpose.
          <br />
          <em>Luxury with feeling.</em>
        </h2>
        <p>
          From your first look to your next journey, explore a collection shaped
          around the way you move.
        </p>
      </section>
      <section className="collection-section shell" data-reveal>
        <div className="section-heading">
          <div>
            <p className="eyebrow">
              <span />
              The collection
            </p>
            <h2>
              Find your <em>next chapter.</em>
            </h2>
          </div>
          <Link href="/vehicles" className="text-link">
            Explore all five models
          </Link>
        </div>
        <div className="featured-grid">
          {demoVehicles.slice(0, 3).map((vehicle) => (
            <Link
              href={`/vehicles/${vehicle.slug}`}
              className="featured-vehicle"
              key={vehicle.slug}
            >
              <VehicleImage vehicle={vehicle} />
              <div className="vehicle-heading">
                <div>
                  <p className="eyebrow">{vehicle.category}</p>
                  <h3>{vehicle.name}</h3>
                </div>
                <span className="round-plus">+</span>
              </div>
              <p>{vehicle.tagline}</p>
              <span className="demo-price">Demo from {pkr(vehicle.price)}</span>
            </Link>
          ))}
        </div>
      </section>
      <section className="experience-band" data-reveal>
        <div className="shell experience-inner">
          <div>
            <p className="eyebrow">
              <span />
              Your personal showroom
            </p>
            <h2>
              Every angle.
              <br />
              <em>Every possibility.</em>
            </h2>
            <Link href="/showroom" className="button button-primary">
              Explore the digital studio
            </Link>
          </div>
          <div className="experience-list">
            {[
              {
                Icon: Box,
                title: "Explore your model",
                text: "A dedicated space to discover the silhouette.",
              },
              {
                Icon: SlidersHorizontal,
                title: "Make it yours",
                text: "Explore finishes and compare the collection.",
              },
              {
                Icon: Compass,
                title: "Take the next step",
                text: "Plan a test drive from your personal garage.",
              },
            ].map(({ Icon, title, text }) => (
              <div key={title}>
                <Icon size={25} />
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="shell closing" data-reveal>
        <p className="eyebrow">Your journey starts here</p>
        <h2>
          Some things deserve
          <br />
          to be <em>experienced.</em>
        </h2>
        <Link href="/test-drive" className="button button-primary">
          Arrange your test drive
        </Link>
      </section>
    </SiteFrame>
  );
}
