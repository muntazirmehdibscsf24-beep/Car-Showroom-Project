export const finishes = [
  { name: "Platinum Pearl", hex: "#e7e1d8" },
  { name: "Graphite", hex: "#56534e" },
  { name: "Bronze", hex: "#b58b60" },
];
export const demoVehicles = [
  {
    slug: "corolla-grande",
    name: "Corolla Grande",
    category: "Sedan",
    tagline: "An everyday icon. Elevated.",
    price: 7549000,
    engine: "1.8L petrol",
    power: "138 hp",
    transmission: "CVT",
    seats: 5,
    image: "/vehicles/corolla.jpg",
    variants: ["1.8 CVT-i Grande", "1.8 CVT-i Grande Black Interior"],
  },
  {
    slug: "yaris",
    name: "Yaris",
    category: "Sedan",
    tagline: "Your city. Your rhythm.",
    price: 4699000,
    engine: "1.5L petrol",
    power: "106 hp",
    transmission: "CVT",
    seats: 5,
    image: "/vehicles/yaris.jpg",
    variants: ["1.3 GLI MT", "1.5 ATIV X CVT"],
  },
  {
    slug: "fortuner",
    name: "Fortuner",
    category: "SUV",
    tagline: "Presence, in every direction.",
    price: 18499000,
    engine: "2.8L diesel",
    power: "201 hp",
    transmission: "6-speed automatic",
    seats: 7,
    image: "/fortuner-gallery.png",
    variants: ["Sigma 4", "Legender", "GR-S"],
  },
  {
    slug: "hilux-revo",
    name: "Hilux Revo",
    category: "Pickup",
    tagline: "Beyond the expected.",
    price: 14399000,
    engine: "2.8L diesel",
    power: "201 hp",
    transmission: "6-speed automatic",
    seats: 5,
    image: "/vehicles/revo-v.jpg",
    variants: ["G Automatic", "V Automatic", "Rocco"],
  },
  {
    slug: "corolla-cross-hybrid",
    name: "Corolla Cross Hybrid",
    category: "Hybrid",
    tagline: "A new energy for every journey.",
    price: 9399000,
    engine: "1.8L hybrid",
    power: "121 hp combined",
    transmission: "e-CVT",
    seats: 5,
    image: "/vehicles/corolla-cross.jpg",
    variants: ["HEV", "HEV X"],
  },
];
export type DemoVehicle = (typeof demoVehicles)[number];
export function pkr(value: number) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(value);
}
export const demoNotice =
  "Demo experience · Illustrative prices, specifications, colors and variants. Confirm all details with the dealership.";
export type DemoRequest = {
  id: string;
  kind: "booking" | "test-drive";
  vehicle: string;
  variant: string;
  color: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  date: string;
  status: "Pending" | "Confirmed" | "Cancelled";
};
export const storageKey = "mm-demo-requests-v2";
