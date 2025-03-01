from config import bot
import discord

cogs = [
    "cogs.fact",
    "cogs.new_member",
    "cogs.extra_commands",
    "cogs.verification",
    "cogs.counter",
    "cogs.delete_bots_message",
    "cogs.embed_sender",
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


# bot.run("MTEzMjkxMTA3ODQ3NzY3MjU1OQ.GYjaTT.aa48JlV8XdNArPhrB-zV4swQiRFrmxNQSlVixM")  # sledger
bot.run("MTEzNDQ5MzAwNDQ1MTgwNzI0Mg.GWlXeE.UZcCm-OwdMInZLueO9L6blNkrFYTQMrFy141eY")
