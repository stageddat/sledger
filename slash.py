import discord
from discord.ext import commands

bot = discord.Bot()
intents = discord.Intents.all()
intents.message_content = True
intents.messages = True
intents.guild_messages = True
bot = commands.Bot(command_prefix="a!", intents=intents)


@bot.slash_command(name="hi")
async def hi(ctx):
    await ctx.respond("You are not allowed to use this command")

bot.run("MTEzNDQ5MzAwNDQ1MTgwNzI0Mg.GWlXeE.UZcCm-OwdMInZLueO9L6blNkrFYTQMrFy141eY")