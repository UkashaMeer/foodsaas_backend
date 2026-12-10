# Use official Node.js image
FROM node:18-alpine

# Create app directory
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy the rest of the project
COPY . .

# Dokploy/Coolify must publish this same port (or set PORT in the app env).
ENV PORT=5000
EXPOSE 5000

CMD ["npm", "start"]
