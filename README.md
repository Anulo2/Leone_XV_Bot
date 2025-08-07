# Leone XV Bot

A high-performance Telegram bot built with Bun and Grammy that allows an admin to upload images in private chat and automatically sends them at random intervals to group chats where the bot is added.

## Features

- 📸 **Admin Image Upload**: Only the admin can upload images via private chat
- 🎲 **Random Image Sending**: Bot sends random images to group chats at configurable intervals
- 💬 **Caption Support**: Images with captions will include the caption when sent
- ⏰ **Configurable Intervals**: Set minimum and maximum time intervals between image sends
- 📊 **Admin Statistics**: View bot statistics and manage active groups
- 🔒 **Admin-Only Controls**: All administrative functions restricted to specified admin user

## Setup

### 1. Prerequisites

- **Bun 1.0 or higher** ([Install Bun](https://bun.sh/docs/installation))
  - Fast JavaScript runtime with built-in package manager
  - Native TypeScript support
  - Lightning-fast startup times
- A Telegram bot token from [@BotFather](https://t.me/BotFather)
- Your Telegram user ID (get it from [@userinfobot](https://t.me/userinfobot))

#### Why Bun?
- 🚀 **3x faster** startup than Node.js
- 📦 **Built-in package manager** - no need for npm/yarn
- 🔧 **Native .env support** - automatically loads environment variables
- ⚡ **Optimized file I/O** - faster image processing and storage
- 🏃 **Hot reload** - instant development feedback

### 2. Installation

1. Clone or download this repository
2. Install dependencies:
```bash
bun install
```

### 3. Configuration

1. Copy the environment example file:
```bash
cp .env.example .env
```

2. Edit `.env` with your configuration:
```env
# Get this from @BotFather
BOT_TOKEN=your_bot_token_here

# Your Telegram user ID (get from @userinfobot)
ADMIN_USER_ID=your_user_id_here

# Minimum interval between random sends (in minutes)
MIN_INTERVAL_MINUTES=30

# Maximum interval between random sends (in minutes)
MAX_INTERVAL_MINUTES=180
```

### 4. Getting Your Bot Token

1. Message [@BotFather](https://t.me/BotFather) on Telegram
2. Send `/newbot`
3. Follow the prompts to create your bot
4. Copy the bot token provided

### 5. Getting Your User ID

1. Message [@userinfobot](https://t.me/userinfobot) on Telegram
2. It will reply with your user ID
3. Use this number for `ADMIN_USER_ID`

## Running the Bot

### Development Mode (with hot reload)
```bash
bun run dev
```

### Production Mode
```bash
bun run start
```

## Usage

### For Admin (@Anulo2SecondoAcc)

#### Uploading Images
1. Start a private chat with your bot
2. Send `/start` to initialize
3. Send photos directly to the bot
4. Add captions to photos if desired - they will be included when the image is sent to groups

#### Admin Commands
- `/stats` - View bot statistics (number of images, active groups)
- `/groups` - List all active group chats
- `/test` - Send a random image to the private chat (for testing)

#### Getting Your User ID with the Helper Script
```bash
# Set your BOT_TOKEN in .env first, then run:
bun run get-user-id
# Send a message to your bot to get your user ID
```

### For Group Chats

1. Add the bot to your group chat
2. The bot will automatically start sending random images at random intervals
3. The bot does nothing else in group chats - it only sends images

## How It Works

1. **Image Storage**: When admin uploads photos, they are stored locally using Bun's optimized file I/O
2. **Metadata**: Image information (filename, caption, upload date) is stored in `data.json`
3. **Random Scheduling**: For each group chat, the bot schedules the next image send at a random interval between MIN_INTERVAL_MINUTES and MAX_INTERVAL_MINUTES
4. **Group Management**: When added to or removed from groups, the bot automatically manages its active group list
5. **Environment Variables**: Bun automatically loads `.env` files without additional dependencies

## File Structure

```
Leone_XV_Bot/
├── src/
│   └── index.js          # Main bot code
├── uploads/              # Uploaded images (auto-created)
├── package.json          # Node.js dependencies
├── .env.example          # Environment variables template
├── .env                  # Your configuration (create this)
├── data.json            # Bot data storage (auto-created)
└── README.md            # This file
```

## Configuration Options

| Variable | Description | Default | Example |
|----------|-------------|---------|---------|
| `BOT_TOKEN` | Your Telegram bot token from @BotFather | Required | `1234567890:ABCdefGHIjklMNOpqrsTUVwxyz` |
| `ADMIN_USER_ID` | Your Telegram user ID (numeric) | Required | `123456789` |
| `MIN_INTERVAL_MINUTES` | Minimum minutes between sends | 30 | `15` |
| `MAX_INTERVAL_MINUTES` | Maximum minutes between sends | 180 | `360` |

**Note**: With Bun, environment variables are automatically loaded from `.env` files without needing additional packages like `dotenv`.

## Security Notes

- Only the specified admin can upload images
- The bot only accepts images in private chat from the admin
- Environment variables should never be committed to version control
- The `.env` file is gitignored for security

## Performance Benefits with Bun

- **Fast Startup**: Bot starts ~3x faster than Node.js equivalent
- **Memory Efficient**: Lower memory usage for long-running processes
- **Native Fetch**: Built-in fetch API for downloading Telegram images
- **Optimized File Operations**: Faster image processing and storage using `Bun.write()`

## Troubleshooting

### Bot doesn't respond
- Check that `BOT_TOKEN` is correct in your `.env` file
- Ensure the bot is not blocked by Telegram
- Check console logs for errors
- Run `bun run get-user-id` to verify bot token works

### Images not sending
- Verify images were uploaded successfully (check console output)
- Check that groups are active (use `/groups` command)
- Ensure the bot hasn't been removed from groups
- Test with `/test` command in private chat

### Permission errors
- Make sure the bot has permission to send photos in groups
- Check that the admin user ID is correct (numeric, not username)
- Verify `.env` file is in the root directory and properly formatted

### Bun-specific issues
- Ensure you're using Bun 1.0 or higher: `bun --version`
- If modules aren't found, try: `bun install --force`
- For hot reload issues, restart with: `bun --watch src/index.js`

## Support

If you encounter issues:
1. Check the console logs for error messages
2. Verify your configuration in `.env`
3. Test with the `/test` command to ensure images are working
4. Use `/stats` to check bot status

## License

MIT License - feel free to modify and use as needed.