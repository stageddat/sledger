import discord
import json
import os
from discord.ext import commands
from easy_pil import Canvas, Editor, Font, Text, font
import requests
import pytz
from better_profanity import profanity
from discord.ext import tasks, commands
import random
from datetime import datetime

bot = discord.Bot()
intents = discord.Intents.all()
intents.message_content = True
intents.messages = True
intents.guild_messages = True
bot = commands.Bot(command_prefix="a!", intents=intents)
admins = [756509638169460837]

# PATH
factday = 'Sledger/fact_number.txt'
background_img = "Sledger/img/background.png"
default_pfp = "Sledger/img/defaultpfp.png"
pfp_img = "Sledger/img/pfp.png"
welcome_img = "Sledger/img/welcome.png"