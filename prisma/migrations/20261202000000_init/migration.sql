CREATE TABLE "Vehicle" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "powertrain" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "silhouette" TEXT NOT NULL,
    "position" INTEGER NOT NULL
);

CREATE UNIQUE INDEX "Vehicle_slug_key" ON "Vehicle"("slug");
