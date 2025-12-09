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

# Expose your backend port (change if different)
EXPOSE 5000

# Start your server
CMD ["npm", "start"]
