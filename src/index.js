import { Bot, session, InputFile } from "grammy";
import { readFile, writeFile, readdir, mkdir } from "fs/promises";
import { existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import cron from "node-cron";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuration - Bun automatically loads .env files
const BOT_TOKEN = Bun.env.BOT_TOKEN;
const ADMIN_USER_ID = parseInt(Bun.env.ADMIN_USER_ID || "0");
const MIN_INTERVAL_MINUTES = parseInt(Bun.env.MIN_INTERVAL_MINUTES || "30");
const MAX_INTERVAL_MINUTES = parseInt(Bun.env.MAX_INTERVAL_MINUTES || "180");

if (!BOT_TOKEN) {
  console.error(
    "BOT_TOKEN is required! Please set it in your environment variables.",
  );
  process.exit(1);
}

if (!ADMIN_USER_ID) {
  console.error(
    "ADMIN_USER_ID is required! Please set it in your environment variables.",
  );
  process.exit(1);
}

// Initialize bot
const bot = new Bot(BOT_TOKEN);

// Paths
const uploadsDir = path.join(__dirname, "..", "uploads");
const dataFile = path.join(__dirname, "..", "data.json");

// Ensure uploads directory exists
if (!existsSync(uploadsDir)) {
  await mkdir(uploadsDir, { recursive: true });
}

// Data structure to store images and group chats
let botData = {
  images: [],
  groupChats: new Set(),
  activeTimers: new Map(),
};

// Load existing data
async function loadData() {
  try {
    if (existsSync(dataFile)) {
      const data = JSON.parse(await readFile(dataFile, "utf8"));
      botData.images = data.images || [];
      botData.groupChats = new Set(data.groupChats || []);
      console.log(
        `Loaded ${botData.images.length} images and ${botData.groupChats.size} group chats`,
      );
    }
  } catch (error) {
    console.error("Error loading data:", error);
  }
}

// Save data
async function saveData() {
  try {
    const dataToSave = {
      images: botData.images,
      groupChats: Array.from(botData.groupChats),
    };
    await writeFile(dataFile, JSON.stringify(dataToSave, null, 2));
  } catch (error) {
    console.error("Error saving data:", error);
  }
}

// Check if user is admin
function isAdmin(ctx) {
  return ctx.from?.id === ADMIN_USER_ID;
}

// Generate random interval in milliseconds
function getRandomInterval() {
  const minMs = MIN_INTERVAL_MINUTES * 60 * 1000;
  const maxMs = MAX_INTERVAL_MINUTES * 60 * 1000;
  return Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
}

// Send random image to a group
async function sendRandomImageToGroup(chatId) {
  if (botData.images.length === 0) {
    console.log(`No images available for group ${chatId}`);
    return;
  }

  try {
    const randomImage =
      botData.images[Math.floor(Math.random() * botData.images.length)];
    const imagePath = path.join(uploadsDir, randomImage.filename);

    if (!existsSync(imagePath)) {
      console.error(`Image file not found: ${imagePath}`);
      return;
    }

    const inputFile = new InputFile(imagePath);

    if (randomImage.caption) {
      await bot.api.sendPhoto(chatId, inputFile, {
        caption: randomImage.caption,
      });
    } else {
      await bot.api.sendPhoto(chatId, inputFile);
    }

    console.log(
      `Sent random image to group ${chatId}: ${randomImage.filename}`,
    );
  } catch (error) {
    console.error(`Error sending image to group ${chatId}:`, error);
    // If error is chat not found, remove it from active groups
    if (error.error_code === 400 || error.error_code === 403) {
      botData.groupChats.delete(chatId);
      botData.activeTimers.delete(chatId);
      await saveData();
      console.log(`Removed inactive group ${chatId}`);
    }
  }
}

// Schedule random image sending for a group
function scheduleRandomImageSending(chatId) {
  // Clear existing timer if any
  if (botData.activeTimers.has(chatId)) {
    clearTimeout(botData.activeTimers.get(chatId));
  }

  const scheduleNext = () => {
    const interval = getRandomInterval();
    console.log(
      `Next image for group ${chatId} in ${Math.round(interval / 60000)} minutes`,
    );

    const timer = setTimeout(async () => {
      await sendRandomImageToGroup(chatId);
      scheduleNext(); // Schedule the next one
    }, interval);

    botData.activeTimers.set(chatId, timer);
  };

  scheduleNext();
}

// Bot commands and handlers

// Start command
bot.command("start", async (ctx) => {
  if (ctx.chat.type === "private") {
    if (isAdmin(ctx)) {
      await ctx.reply(
        "👋 Welcome admin! Send me photos to add them to the random image pool.",
      );
    } else {
      await ctx.reply(
        "👋 Hello! I'm a bot that sends random images in group chats. Add me to a group to get started!",
      );
    }
  } else {
    // Bot was added to a group
    botData.groupChats.add(ctx.chat.id);
    await saveData();

    await ctx.reply(
      "🎉 Thanks for adding me! I'll start sending random images at random intervals.",
    );

    // Start scheduling for this group
    scheduleRandomImageSending(ctx.chat.id);
  }
});

// Handle new group members (when bot is added)
bot.on("my_chat_member", async (ctx) => {
  const { chat, new_chat_member } = ctx.update.my_chat_member;

  if (
    new_chat_member.status === "member" ||
    new_chat_member.status === "administrator"
  ) {
    // Bot was added to the group
    if (chat.type === "group" || chat.type === "supergroup") {
      botData.groupChats.add(chat.id);
      await saveData();

      await bot.api.sendMessage(
        chat.id,
        "🎉 Thanks for adding me! I'll start sending random images at random intervals.",
      );

      // Start scheduling for this group
      scheduleRandomImageSending(chat.id);
    }
  } else if (
    new_chat_member.status === "left" ||
    new_chat_member.status === "kicked"
  ) {
    // Bot was removed from the group
    botData.groupChats.delete(chat.id);
    if (botData.activeTimers.has(chat.id)) {
      clearTimeout(botData.activeTimers.get(chat.id));
      botData.activeTimers.delete(chat.id);
    }
    await saveData();
    console.log(`Bot removed from group ${chat.id}`);
  }
});

// Handle photo uploads from admin
bot.on("message:photo", async (ctx) => {
  if (!isAdmin(ctx)) {
    return; // Ignore photos from non-admins
  }

  if (ctx.chat.type !== "private") {
    return; // Only accept photos in private chat with admin
  }

  try {
    // Get the largest photo
    const photo = ctx.message.photo[ctx.message.photo.length - 1];
    const file = await bot.api.getFile(photo.file_id);

    // Download the file using Bun's built-in fetch
    const fileUrl = `https://api.telegram.org/file/bot${BOT_TOKEN}/${file.file_path}`;
    const response = await fetch(fileUrl);
    const buffer = await response.arrayBuffer();

    // Generate unique filename
    const timestamp = Date.now();
    const extension = path.extname(file.file_path) || ".jpg";
    const filename = `${timestamp}_${photo.file_id}${extension}`;
    const filePath = path.join(uploadsDir, filename);

    // Save the file using Bun's optimized write
    await Bun.write(filePath, new Uint8Array(buffer));

    // Store image info
    const imageInfo = {
      filename: filename,
      file_id: photo.file_id,
      caption: ctx.message.caption || null,
      uploaded_at: new Date().toISOString(),
    };

    botData.images.push(imageInfo);
    await saveData();

    await ctx.reply(
      `✅ Image uploaded successfully! Total images: ${botData.images.length}`,
    );
    console.log(`Admin uploaded image: ${filename}`);
  } catch (error) {
    console.error("Error handling photo upload:", error);
    await ctx.reply("❌ Error uploading image. Please try again.");
  }
});

// Admin commands
bot.command("stats", async (ctx) => {
  if (!isAdmin(ctx)) {
    return;
  }

  const stats = `📊 Bot Statistics:
• Images: ${botData.images.length}
• Active Groups: ${botData.groupChats.size}
• Interval: ${MIN_INTERVAL_MINUTES}-${MAX_INTERVAL_MINUTES} minutes`;

  await ctx.reply(stats);
});

bot.command("groups", async (ctx) => {
  if (!isAdmin(ctx)) {
    return;
  }

  if (botData.groupChats.size === 0) {
    await ctx.reply("📭 No active groups");
    return;
  }

  let groupList = "📋 Active Groups:\n";
  for (const chatId of botData.groupChats) {
    try {
      const chat = await bot.api.getChat(chatId);
      groupList += `• ${chat.title || "Unknown"} (${chatId})\n`;
    } catch (error) {
      groupList += `• Unknown Group (${chatId})\n`;
    }
  }

  await ctx.reply(groupList);
});

// Test command to send a random image immediately (admin only)
bot.command("test", async (ctx) => {
  if (!isAdmin(ctx)) {
    return;
  }

  if (ctx.chat.type !== "private") {
    return;
  }

  if (botData.images.length === 0) {
    await ctx.reply("❌ No images available");
    return;
  }

  const randomImage =
    botData.images[Math.floor(Math.random() * botData.images.length)];
  const imagePath = path.join(uploadsDir, randomImage.filename);

  if (!existsSync(imagePath)) {
    await ctx.reply("❌ Image file not found");
    return;
  }

  try {
    const inputFile = new InputFile(imagePath);
    if (randomImage.caption) {
      await ctx.replyWithPhoto(inputFile, { caption: randomImage.caption });
    } else {
      await ctx.replyWithPhoto(inputFile);
    }
  } catch (error) {
    console.error("Error sending test image:", error);
    await ctx.reply("❌ Error sending image");
  }
});

// Error handler
bot.catch((err) => {
  const ctx = err.ctx;
  console.error(`Error while handling update ${ctx.update.update_id}:`);
  const e = err.error;
  console.error("Error details:", e);
});

// Initialize and start
async function start() {
  try {
    await loadData();

    // Restart timers for existing groups
    for (const chatId of botData.groupChats) {
      scheduleRandomImageSending(chatId);
    }

    // Start the bot
    await bot.start();
    console.log("🤖 Bot started successfully!");
    console.log(`Admin User ID: ${ADMIN_USER_ID}`);
    console.log(
      `Random interval: ${MIN_INTERVAL_MINUTES}-${MAX_INTERVAL_MINUTES} minutes`,
    );
  } catch (error) {
    console.error("Error starting bot:", error);
    process.exit(1);
  }
}

// Handle shutdown
process.on("SIGINT", async () => {
  console.log("Shutting down bot...");

  // Clear all timers
  for (const timer of botData.activeTimers.values()) {
    clearTimeout(timer);
  }

  await saveData();
  await bot.stop();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("Shutting down bot...");

  // Clear all timers
  for (const timer of botData.activeTimers.values()) {
    clearTimeout(timer);
  }

  await saveData();
  await bot.stop();
  process.exit(0);
});

// Start the bot
start();
