import { faker } from "@faker-js/faker";
import { PrismaClient } from "@PrismaClient";
import { LOG_LEVEL, logger } from "src/utils/logger";

export const createClients = async (prisma: PrismaClient) => {

  logger({ level: LOG_LEVEL.INFO, message: 'Creating clients (customers)...' });

  return await prisma.customer.createMany({
    data: Array.from({ length: 50 }, (_v, k) => k).map(() => ({
      name: faker.person.fullName(),
      phone: faker.helpers.fromRegExp("[0-9]{11}"),
    })),
  });
}
