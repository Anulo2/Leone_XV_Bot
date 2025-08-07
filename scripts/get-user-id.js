import { Bot } from "grammy";

const BOT_TOKEN = Bun.env.BOT_TOKEN;

if (!BOT_TOKEN) {
  console.error("Please set BOT_TOKEN environment variable");
  process.exit(1);
}

const bot = new Bot(BOT_TOKEN);

console.log("🤖 Bot started! Send a message to the bot to get your user ID.");
console.log("Press Ctrl+C to stop.");

bot.on("message", async (ctx) => {
  const userId = ctx.from.id;
  const username = ctx.from.username;
  const firstName = ctx.from.first_name;
  const lastName = ctx.from.last_name || "";

  console.log("\n📋 User Information:");
  console.log(`User ID: ${userId}`);
  console.log(`Username: @${username || "N/A"}`);
  console.log(`Name: ${firstName} ${lastName}`.trim());
  console.log("\n✅ Add this User ID to your .env file as ADMIN_USER_ID");

  await ctx.reply(
    `Your User ID is: ${userId}\n\nAdd this to your .env file as ADMIN_USER_ID`,
  );

  process.exit(0);
});

bot.start();
