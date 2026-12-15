import 'dotenv/config'; 
import { defineConfig } from "@prisma/config";

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("The DATABASE_URL environment variable is required.");
}

export default defineConfig({
  engine: "classic",
  datasource: {
    url: databaseUrl,
  },
});