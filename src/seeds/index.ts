import { PrismaClient } from "@PrismaClient";
import { log, PRISMA_SQLITE_ADAPTER } from "src/config/prisma";
import { createCars } from "./car";
import { seedCategoriesAndSubcategories as createCategoriesAndSubcategories } from "./categorySubCategories";
import { createClients } from "./client";
import { seedCustomerCNPJ as createCorporateCustomers } from "./customerCNPJ";
import { seedCustomerCPF as createIndividualCustomers } from "./customerCPF";
import { seedEmployee as createEmployees } from "./employee";
import { seedJobPositions as createJobPositions } from "./jobPosition";
import { createMenuEntries } from "./menuEntry";
import { seedUsers as createUsers } from "./user";

async function main(): Promise<void> {
  const prisma = new PrismaClient({
    adapter: PRISMA_SQLITE_ADAPTER,
    log
  });

  await createClients(prisma);
  await createMenuEntries(prisma)

  await createJobPositions(prisma)
  await createCars(prisma)
  await createUsers(prisma)
  await createIndividualCustomers(prisma)
  await createCorporateCustomers(prisma)
  await createCategoriesAndSubcategories(prisma)
  await createEmployees(prisma)
}

main();
