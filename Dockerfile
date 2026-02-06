# Use official Node.js LTS image
FROM node:20-alpine

WORKDIR /app

# Copy dependency list first (better layer caching)
COPY package.json ./

# Install production dependencies only
RUN npm install --omit=dev

# Copy application source
COPY . .

# Expose the port the app runs on
EXPOSE 3000

# Start the app
CMD ["npm", "start"]
