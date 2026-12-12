import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const source = new URL("../prisma/schema.prisma", import.meta.url);
const destination = new URL("../prisma/postgres/", import.meta.url);
const schema = readFileSync(source, "utf8").replace(/^\uFEFF/, "");
const sqliteDatasource = /datasource db \{\s*provider\s*=\s*"sqlite"\s*url\s*=\s*env\("DATABASE_URL"\)\s*\}/;

if (!sqliteDatasource.test(schema)) {
  throw new Error("Expected the local SQLite datasource in prisma/schema.prisma.");
}

const postgresDatasource = `datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DATABASE_URL_UNPOOLED")
}`;

mkdirSync(destination, { recursive: true });
writeFileSync(new URL("schema.prisma", destination), schema.replace(sqliteDatasource, postgresDatasource));
