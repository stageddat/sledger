import discord
from discord.ext import commands
from discord.ext.pages import Paginator, Page

bot = discord.Bot()
intents = discord.Intents.all()
intents.message_content = True
intents.messages = True
intents.guild_messages = True
bot = commands.Bot(command_prefix="a!", intents=intents)


@bot.slash_command(name="hi")
async def hi(ctx):
    await ctx.respond("Hello!", ephemeral=True)

bot.run("MTEzNDQ5MzAwNDQ1MTgwNzI0Mg.GWlXeE.UZcCm-OwdMInZLueO9L6blNkrFYTQMrFy141eY")