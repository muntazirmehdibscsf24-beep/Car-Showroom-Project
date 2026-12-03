"use client";
import { createContext, useContext } from "react";
import type { DemoVehicle } from "@/lib/demo";
const Context = createContext<DemoVehicle[]>([]);
export function CatalogProvider({
  vehicles,
  children,
}: {
  vehicles: DemoVehicle[];
  children: React.ReactNode;
}) {
  return <Context.Provider value={vehicles}>{children}</Context.Provider>;
}
export function useCatalog() {
  return useContext(Context);
}
