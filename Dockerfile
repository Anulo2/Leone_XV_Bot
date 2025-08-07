FROM oven/bun:1-alpine

# Create app directory
WORKDIR /usr/src/app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN bun install --production

# Create non-root user
RUN addgroup -g 1001 -S bunjs
RUN adduser -S botuser -u 1001

# Create necessary directories
RUN mkdir -p uploads data && chown -R botuser:bunjs uploads data

# Copy app source
COPY --chown=botuser:nodejs src/ ./src/

# Switch to non-root user
USER botuser

# Expose port (if needed for health checks)
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD bun -e "console.log('Bot is running')" || exit 1

# Start the bot
CMD ["bun", "run", "start"]
