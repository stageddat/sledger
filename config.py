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
from mysql.connector import connect, Error
from mysql.connector.pooling import MySQLConnectionPool
import asyncio
from better_profanity import profanity

bot = discord.Bot()
intents = discord.Intents.all()
intents.message_content = True
intents.messages = True
intents.guild_messages = True
bot = commands.Bot(command_prefix="a!", intents=intents)

admins = [756509638169460837]

background_img = "src/welcome_img/background.png"
default_pfp = "src/welcome_img/defaultpfp.png"
pfp_img = "src/welcome_img/pfp.png"
welcome_img = "src/welcome_img/welcome.png"

# background_img = "Sledger/src/welcome_img/background.png"
# default_pfp = "Sledger/src/welcome_img/defaultpfp.png"
# pfp_img = "Sledger/src/welcome_img/pfp.png"
# welcome_img = "Sledger/src/welcome_img/welcome.png"

# CHANNELS
welcome_channel_id = 931833919295352882
log_channel_id = 1149625250141720597
counter_channel_id = 1105942882583584829

# ROLES
new_members_roles = [1125431114798989352, 1125430088628961440, 1125420722983018577, 1125524962640408718]

junior_role = 1155823367623020586
moderator_role = 1110931599471689948
admin_role = 1150091304831823912

# Crear el pool de conexiones
dbconfig = {
  "host": "na04-sql.pebblehost.com",
  "user": "customer_586585_warns",
  "password": "a9dwy@8SOuAzy$$rm7hJ",
  "database": "customer_586585_warns"
}
pool = MySQLConnectionPool(pool_name = "mypool", pool_size = 15, **dbconfig)
print("Database connected")