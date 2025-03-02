import os
from dotenv import load_dotenv
from config import bot
import discord

load_dotenv()

cogs = [
    "cogs.fact",
    "cogs.new_member",
    "cogs.extra_commands",
    "cogs.verification",
    "cogs.counter",
    "cogs.delete_bots_message",
    # "cogs.embed_sender",
]

for cog in cogs:
    try:
        bot.load_extension(cog)
        print(f'Cog loaded "{cog}"')
    except Exception as e:
        print(f'Error loading cog: "{cog}": {e}')


@bot.event
async def on_ready():
    print(f"{bot.user} is not dead lol!")
    await bot.change_presence(activity=discord.Game(name="with Cryomancer 🧊"))


SLEDGER_TOKEN = os.getenv("SLEDGER_TOKEN")
TEST_TOKEN = os.getenv("TEST_TOKEN")

bot.run(SLEDGER_TOKEN)
#bot.run(TEST_TOKEN)