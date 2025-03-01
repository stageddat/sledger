import discord
from discord.ext import commands
import pytz
from discord.ext import tasks, commands
import random
from datetime import datetime
from better_profanity import profanity

bot = discord.Bot()
intents = discord.Intents.all()
intents.message_content = True
intents.messages = True
intents.guild_messages = True
bot = commands.Bot(command_prefix="a!", intents=intents)

admins = [756509638169460837]

# ROLES
new_members_roles = [1125431114798989352, 1125430088628961440, 1125420722983018577, 1125524962640408718]

junior_role = 1155823367623020586
moderator_role = 1110931599471689948
admin_role = 1150091304831823912