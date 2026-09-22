# Use a Node.js image on Alpine Linux as the base image
FROM node:22.21.1-alpine

# Set the working directory
WORKDIR /app

# Install pnpm globally
RUN npm install -g pnpm

# Copy the package files
COPY package.json pnpm-lock.yaml* ./

# Install the dependencies
RUN pnpm install --frozen-lockfile

# Copy the source code
COPY . .

# Generate the Prisma client
RUN pnpm prisma generate

# Expose the port
EXPOSE 3001

# Start the application
CMD ["pnpm", "dev"]
