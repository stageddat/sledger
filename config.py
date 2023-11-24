import discord
import json
import os
from discord.ext import commands
from easy_pil import Canvas, Editor, Font, Text, font
import requests
import pytz
from discord.ext import tasks, commands
import random
from datetime import datetime
import asyncio
from better_profanity import profanity

bot = discord.Bot()
intents = discord.Intents.all()
intents.message_content = True
intents.messages = True
intents.guild_messages = True
bot = commands.Bot(command_prefix="a!", intents=intents)
admins = [756509638169460837]

# PATH
factday = 'Sledger/fact_number.txt'
verification_ban = 'Sledger/verification_ban.txt'
counter_data = 'Sledger/counter_data.json'

background_img = "Sledger/img/background.png"
default_pfp = "Sledger/img/defaultpfp.png"
pfp_img = "Sledger/img/pfp.png"
welcome_img = "Sledger/img/welcome.png"

# CHANNELS
welcome_channel_id = 931833919295352882
log_channel_id = 1149625250141720597
counter_channel_id = 1105942882583584829

# ROLES
new_members_roles = [1125431114798989352, 1125430088628961440, 1125420722983018577, 1125524962640408718]