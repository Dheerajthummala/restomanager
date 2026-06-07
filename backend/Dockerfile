# Use Node.js 22 LTS Alpine as base image for lightweight container
FROM node:22-alpine

# Set working directory inside the container
WORKDIR /usr/src/app

# Copy package files first to leverage Docker cache for dependencies
COPY package*.json ./

# Install production dependencies only
RUN npm ci --only=production

# Copy application source code
COPY . .

# Expose backend server port
EXPOSE 5000

# Set environment to production
ENV NODE_ENV=production

# Command to run the application
CMD ["node", "index.js"]
