# ModelParser

A Telegram bot and API service for downloading 3D models from supported platforms directly as ZIP archives. 

## Features
- **Headless Scraper:** Uses Puppeteer to navigate model pages, trigger downloads, and wait for ZIP generation.
- **Telegram Bot Integration:** Queue downloads by sending a link to the bot. Receive the downloaded ZIP file directly in the chat.
- **Dockerized Environment:** The database, API, and bot run seamlessly via Docker Compose.
- **Host Bind Mounts:** Downloaded ZIPs are immediately accessible in your local `business_logic/downloads` directory.

## Prerequisites
- Docker and Docker Compose installed on your machine.
- A Telegram Bot Token (get one from [@BotFather](https://t.me/botfather)).

## Quick Start

1. **Clone the repository:**
   ```bash
   git clone https://github.com/yourusername/modelparser.git
   cd modelparser
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Open the `.env` file in your text editor and insert your `BOT_TOKEN`.

3. **Start the services:**
   ```bash
   docker compose up -d --build
   ```

4. **Done!**
   - The bot is now online and ready to accept commands in Telegram.
   - You can view the container logs with `docker compose logs -f`.

## Bot Commands
- `/start` — Welcome message
- `/help` — Show instructions
- `/scrape <model_url>` — Queue a model for download

## Architecture Overview
The project is split into three main services managed by Docker Compose:
1. **postgres:** Stores job requests, user data, and scraper states.
2. **api (Express + Puppeteer):** Handles the headless browser automation and file downloading.
3. **bot (Node.js Telegram Bot):** Listens for commands, queues jobs into the database, and polls for completed files to send back to the user.

Files downloaded by the `api` service are saved directly to the `./business_logic/downloads` folder using a Docker bind mount, making them easily accessible on your host OS.
