import discord
from discord.ext import commands

bot = discord.Bot()
intents = discord.Intents.all()
intents.message_content = True
intents.messages = True
intents.guild_messages = True
bot = commands.Bot(command_prefix="a!", intents=intents)

junior_role = 1155823367623020586
moderator_role = 1110931599471689948
admin_role = 1150091304831823912