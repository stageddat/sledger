import discord
from discord.ext import commands
from src.data.permission import moderator_role, admin_role
from config import bot
import requests
import random
import pytz
from datetime import datetime
from discord.ext import tasks


class fact(commands.Cog):
    def __init__(self, bot):
        self.bot = bot

    @discord.slash_command(name="randomfact", description="Get random fact")
    async def randomfact(self, ctx):
        fact = get_randomfact()
        if fact is None:
            fact = "Could not fetch a random fact. Please try again later."
        randomfact_embed = discord.Embed(
            title="Random fact",
            description=f"{fact}",
            colour=discord.Colour(int("6692d7", 16)),
        )

        await ctx.respond(embed=randomfact_embed)

    @discord.slash_command(name="fact", description="Get random fact")
    async def fact(self, ctx):
        fact = get_randomfact()
        if fact is None:
            fact = "Could not fetch a random fact. Please try again later."
        randomfact_embed = discord.Embed(
            title="Random fact",
            description=f"{fact}",
            colour=discord.Colour(int("6692d7", 16)),
        )
        randomfact_embed.set_thumbnail(
            url="https://cdn-icons-png.flaticon.com/512/7159/7159352.png"
        )

        await ctx.respond(embed=randomfact_embed)

    @discord.slash_command(name="catfact", description="Get random cat fact 😺")
    async def catfact(self, ctx):
        catfact = get_randomcatfact()
        if catfact is None:
            catfact = "Could not fetch a cat fact. Please try again later."
        randomcatfact_embed = discord.Embed(
            title="Random cat fact 😺",
            description=f"{catfact}",
            colour=discord.Colour(int("ffcc00", 16)),
        )

        await ctx.respond(embed=randomcatfact_embed)

    @discord.slash_command(name="dogfact", description="Get random dog fact 🐶")
    async def dogfact(self, ctx):
        dogfact = get_randomdogfact()
        if dogfact is None:
            dogfact = "Could not fetch a dog fact. Trying a cat fact instead..."
            dogfact = (
                get_randomcatfact()
                or "Could not fetch any fact. Please try again later."
            )
        randomdogfact_embed = discord.Embed(
            title="Random dog fact 🐶",
            description=f"{dogfact}",
            colour=discord.Colour(int("964B00", 16)),
        )

        await ctx.respond(embed=randomdogfact_embed)

    @discord.slash_command(name="fact_help", description="Random facts help")
    async def fact_help(self, ctx):
        await ctx.respond(
            "# Random facts bot help\n**Commands**\n`/help` --> Show this message\n`/randomfact` or `/fact` --> Send a random fact\n`/catfact` --> Send a cat fact\n`/dogfact` --> Send a dog fact\n\nBot developed by <@798463397443403786> and <@756509638169460837>",
            allowed_mentions=discord.AllowedMentions(users=False),
        )

    @discord.slash_command(
        name="change_fact_number", description="Change the daily fact number"
    )
    async def change_fact_number(self, ctx: discord.ApplicationContext, number: int):
        if not any(
            role.id in [moderator_role, admin_role] for role in ctx.author.roles
        ):
            await ctx.respond(
                "You are not allowed to use this command!", ephemeral=True
            )
            return
        with open("db/factDay.txt", "w") as file:
            file.write(str(number))
        await ctx.respond(f"Daily Fact count set to `{number}`", ephemeral=True)

    @discord.Cog.listener()
    async def on_ready(self):
        dailyfact.start()


def setup(bot):
    bot.add_cog(fact(bot))


# API REQUEST
def get_randomfact():
    url = "https://uselessfacts.jsph.pl/api/v2/facts/random"
    try:
        response = requests.get(url)
        response.raise_for_status()
        fact = response.json()
        fact_text = fact["text"].replace("`", "'")
        return fact_text
    except requests.exceptions.RequestException as e:
        print(f"Can't get random facts.\nError:`{e}`")
        return None


def get_randomcatfact():
    url = "https://catfact.ninja/fact"
    try:
        response = requests.get(url)
        response.raise_for_status()
        fact = response.json()
        fact_text = fact["fact"].replace("`", "'")
        return fact_text
    except requests.exceptions.RequestException as e:
        print(f"Can't get random cat facts.\nError:`{e}`")
        return None


def get_randomdogfact():
    url = "https://dog-api.kinduff.com/api/facts"
    try:
        response = requests.get(url)
        response.raise_for_status()
        fact = response.json()
        if fact["facts"]:  # Check if the list is not empty
            fact_text = fact["facts"][0].replace("`", "'")
            return fact_text
        else:
            return None
    except requests.exceptions.RequestException as e:
        print(f"Can't get random dog facts.\nError:`{e}`")
        return None


# DAILY RANDOM FACT HERE
last_sent = None
channel = bot.get_channel(934367707212677151)


def get_fact_number():
    with open("db/factDay.txt", "r") as file:
        return int(file.read().strip())


def increment_fact_number():
    current_number = get_fact_number()
    with open("db/factDay.txt", "w") as file:
        file.write(str(current_number + 1))


@tasks.loop(seconds=1)
async def dailyfact():
    global last_sent
    now = datetime.now(pytz.utc)
    cest = pytz.timezone("Europe/Madrid")
    if now.astimezone(cest).hour == 17 and now.astimezone(cest).minute == 00:
        if last_sent is None or now.date() != last_sent:
            last_sent = now.date()
            channel = bot.get_channel(1133869739882586112)
            fact_type = random.randint(1, 3)
            if fact_type == 1:
                fact = get_randomfact()
                if fact is None:
                    fact = (
                        get_randomcatfact()
                        or get_randomdogfact()
                        or "Could not fetch any fact."
                    )
                dailyfact_embed = discord.Embed(
                    title="Did you know? 🤔",
                    description=f"{fact}",
                    colour=discord.Colour(int("6692d7", 16)),
                )

            elif fact_type == 2:
                fact = get_randomcatfact()
                if fact is None:
                    fact = (
                        get_randomdogfact()
                        or get_randomfact()
                        or "Could not fetch any fact."
                    )
                dailyfact_embed = discord.Embed(
                    title="Did you know? 🐱",
                    description=f"{fact}",
                    colour=discord.Colour(int("ffcc00", 16)),
                )
            else:
                fact = get_randomdogfact()
                if fact is None:
                    fact = (
                        get_randomcatfact()
                        or get_randomfact()
                        or "Could not fetch any fact."
                    )
                dailyfact_embed = discord.Embed(
                    title="Did you know? 🐶",
                    description=f"{fact}",
                    colour=discord.Colour(int("964B00", 16)),
                )

            fact_number = get_fact_number()
            increment_fact_number()
            await channel.send(
                f"## <@&1134794106195955772> Random Fact #{fact_number}\n",
                embed=dailyfact_embed,
            )
    else:
        pass
