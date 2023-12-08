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
import mysql.connector
import asyncio
from better_profanity import profanity

bot = discord.Bot()
intents = discord.Intents.all()
intents.message_content = True
intents.messages = True
intents.guild_messages = True
bot = commands.Bot(command_prefix="a!", intents=intents)

admins = [756509638169460837]

background_img = "img/background.png"
default_pfp = "img/defaultpfp.png"
pfp_img = "img/pfp.png"
welcome_img = "img/welcome.png"

# CHANNELS
welcome_channel_id = 931833919295352882
log_channel_id = 1149625250141720597
counter_channel_id = 1105942882583584829

# ROLES
new_members_roles = [1125431114798989352, 1125430088628961440, 1125420722983018577, 1125524962640408718]

junior_role = 1155823367623020586
moderator_role = 1110931599471689948
admin_role = 1150091304831823912

# Database
def get_database_connection():
    mydb = mysql.connector.connect(
        user="customer_586585_warns",
        password="a9dwy@8SOuAzy$$rm7hJ",
        host="na04-sql.pebblehost.com",
        database="customer_586585_warns",
    )
    return mydb