import random
from datetime import datetime

import discord
import pytz
import requests
from better_profanity import profanity
from discord.ext import commands, tasks

from config import bot
from data.roles import admin_role, moderator_role
from src.pool_handler import pool


class fact(commands.Cog):
    def __init__(self, bot):
        self.bot = bot
            
    @discord.slash_command(name = "randomfact", description = "Get random fact")
    async def randomfact(self, ctx):
        fact = get_randomfact()
        print(f'Random fact: {fact}')
        randomfact_embed = discord.Embed(
            title="Random fact",
            description=f"{fact}",
            colour=discord.Colour(int("6692d7", 16))
        )

        await ctx.respond(embed=randomfact_embed)

    @discord.slash_command(name = "fact", description = "Get random fact")
    async def fact(self, ctx):
        fact = get_randomfact()
        print(f'Random fact: {fact}')
        randomfact_embed = discord.Embed(
            title="Random fact",
            description=f"{fact}",
            colour=discord.Colour(int("6692d7", 16))
        )
        randomfact_embed.set_thumbnail(url="https://cdn-icons-png.flaticon.com/512/7159/7159352.png")

        await ctx.respond(embed=randomfact_embed)
    @discord.slash_command(name = "catfact", description = "Get random cat fact 😺")
    async def catfact(self, ctx):
        catfact = get_randomcatfact()
        print(f'Random cat fact: {catfact}')
        randomcatfact_embed = discord.Embed(
            title="Random cat fact 😺",
            description=f"{catfact}",
            colour=discord.Colour(int("ffcc00", 16))
        )

        await ctx.respond(embed=randomcatfact_embed)

    @discord.slash_command(name = "dogfact", description = "Get random dog fact 🐶")
    async def dogfact(self, ctx):
        dogfact = get_randomdogfact()
        print(f'Random dog fact: {dogfact}')
        randomdogfact_embed = discord.Embed(
            title="Random dog fact 🐶",
            description=f"{dogfact}",
            colour=discord.Colour(int("964B00", 16))
        )

        await ctx.respond(embed=randomdogfact_embed)

    @discord.slash_command(name = "fact_help", description = "Random facts help")
    async def fact_help(self, ctx):
        await ctx.respond("# Random facts bot help\n**Commands**\n`/help` --> Show this message\n`/randomfact` or `/fact` --> Send a random fact\n`/catfact` --> Send a cat fact\n`/dogfact` --> Send a dog fact\n\nBot developed by <@798463397443403786> and <@756509638169460837>", allowed_mentions=discord.AllowedMentions(users=False))

    @discord.slash_command(name = "change_fact_number", description = "Change the daily fact number")
    async def change_fact_number(self, ctx: discord.ApplicationContext, number: int):
        if not any(role.id in [moderator_role, admin_role] for role in ctx.author.roles):
            await ctx.respond("You are not allowed to use this command!", ephemeral=True)
            return
        mydb = pool.get_connection()
        cursor = mydb.cursor()
        query = "UPDATE server_variables SET fact_day_number = %s"
        cursor.execute(query, (number,))
        mydb.commit()
        cursor.close()
        mydb.close()
        await ctx.respond(f"Daily Fact count set to `{number}`", ephemeral=True)

    @discord.Cog.listener()
    async def on_ready(self):
        dailyfact.start()

def setup(bot):
    bot.add_cog(fact(bot))

# API REQUEST
def get_randomfact():
    url = 'https://uselessfacts.jsph.pl/api/v2/facts/random'
    profanity.load_censor_words()
    try:
        response = requests.get(url)
        response.raise_for_status()
        fact = response.json()
        fact_text = fact['text'].replace("`", "\'")
        if profanity.contains_profanity(fact_text):
            print(f"Inappropriate fact: {fact_text}")
            return get_randomfact()
        else:
            return fact_text
    except requests.exceptions.RequestException as e:
        print(f'Can\'t get random facts.\nError:`{e}`')
        return None

def get_randomcatfact():
    url = 'https://catfact.ninja/fact'
    profanity.load_censor_words()
    try:
        response = requests.get(url)
        response.raise_for_status()
        fact = response.json()
        fact_text = fact['fact'].replace("`", "\'")
        if profanity.contains_profanity(fact_text):
            print(f"Inappropriate fact: {fact_text}")
            return get_randomcatfact()
        else:
            return fact_text
    except requests.exceptions.RequestException as e:
        print(f'Can\'t get random cat facts.\nError:`{e}`')
        return None

def get_randomdogfact():
    url = 'https://dog-api.kinduff.com/api/facts'
    profanity.load_censor_words()
    try:
        response = requests.get(url)
        response.raise_for_status()
        fact = response.json()
        fact_text = fact['facts'][0].replace("`", "\'")
        if profanity.contains_profanity(fact_text):
            print(f"Inappropriate fact: {fact_text}")
            return get_randomdogfact()
        else:
            return fact_text
    except requests.exceptions.RequestException as e:
        print(f'Can\'t get random dog facts.\nError:`{e}`')
        return None

# DAILY RANDOM FACT HERE
last_sent = None
channel = bot.get_channel(934367707212677151)

def get_fact_number():
    mydb = pool.get_connection()
    cursor = mydb.cursor()
    cursor.execute("SELECT fact_day_number FROM server_variables")
    result = cursor.fetchone()
    cursor.close()
    mydb.close()
    return int(result[0])
    
def increment_fact_number():
    mydb = pool.get_connection()
    cursor = mydb.cursor()
    cursor.execute("UPDATE server_variables SET fact_day_number = fact_day_number + 1")
    mydb.commit()
    cursor.close()
    mydb.close()

@tasks.loop(seconds=1)
async def dailyfact():
    global last_sent
    now = datetime.now(pytz.utc)
    cest = pytz.timezone('Europe/Madrid')
    if now.astimezone(cest).hour == 17 and now.astimezone(cest).minute == 00:
        # print("ITS TIME FOR NEW!")
        if last_sent is None or now.date() != last_sent:
            last_sent = now.date()
            channel = bot.get_channel(1133869739882586112)
            fact_type = random.randint(1, 3)
            if fact_type == 1:
                fact = get_randomfact()
                print(f'Daily random fact: {fact}')
                dailyfact_embed = discord.Embed(
                    title="Did you know? 🤔",
                    description=f"{fact}",
                    colour=discord.Colour(int("6692d7", 16))
                )

            elif fact_type == 2:
                fact = get_randomcatfact()
                print(f'Daily random cat fact: {fact}')
                dailyfact_embed = discord.Embed(
                    title="Did you know? 🐱",
                    description=f"{fact}",
                    colour=discord.Colour(int("ffcc00", 16))
                )
            else:
                fact = get_randomdogfact()
                print(f'Daily random dog fact: {fact}')
                dailyfact_embed = discord.Embed(
                    title="Did you know? 🐶",
                    description=f"{fact}",
                    colour=discord.Colour(int("964B00", 16))
                )

            fact_number = get_fact_number()
            increment_fact_number()
            await channel.send(f'## <@&1134794106195955772> Random Fact #{fact_number}\n', embed=dailyfact_embed)
    else:
        pass