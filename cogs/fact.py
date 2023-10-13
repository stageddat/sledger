from config import *

@bot.slash_command(name = "randomfact", description = "Get random fact")
async def randomfact(ctx):
    fact = get_randomfact()
    print(f'Random fact: {fact}')
    randomfact_embed = discord.Embed(
        title="Random fact",
        description=f"{fact}",
        colour=discord.Colour(int("6692d7", 16))
    )
    #randomfact_embed.set_thumbnail(url="https://cdn-icons-png.flaticon.com/512/7159/7159352.png")

    await ctx.respond(embed=randomfact_embed)

@bot.slash_command(name = "fact", description = "Get random fact")
async def fact(ctx):
    fact = get_randomfact()
    print(f'Random fact: {fact}')
    randomfact_embed = discord.Embed(
        title="Random fact",
        description=f"{fact}",
        colour=discord.Colour(int("6692d7", 16))
    )
    randomfact_embed.set_thumbnail(url="https://cdn-icons-png.flaticon.com/512/7159/7159352.png")

    await ctx.respond(embed=randomfact_embed)
@bot.slash_command(name = "catfact", description = "Get random cat fact 😺")
async def catfact(ctx):
    catfact = get_randomcatfact()
    print(f'Random cat fact: {catfact}')
    randomcatfact_embed = discord.Embed(
        title="Random cat fact 😺",
        description=f"{catfact}",
        colour=discord.Colour(int("ffcc00", 16))
    )
    #randomcatfact_embed.set_thumbnail(url="https://openseauserdata.com/files/eecac4b226a366159645ed6830cda066.png")

    await ctx.respond(embed=randomcatfact_embed)

@bot.slash_command(name = "dogfact", description = "Get random dog fact 🐶")
async def dogfact(ctx):
    dogfact = get_randomdogfact()
    print(f'Random dog fact: {dogfact}')
    randomdogfact_embed = discord.Embed(
        title="Random dog fact 🐶",
        description=f"{dogfact}",
        colour=discord.Colour(int("964B00", 16))
    )
    #randomdogfact_embed.set_thumbnail(url="https://static.vecteezy.com/system/resources/previews/027/517/775/original/pixel-art-shiba-dog-head-icon-png.png")

    await ctx.respond(embed=randomdogfact_embed)

@bot.slash_command(name = "help", description = "Random facts help")
async def help(ctx):
    await ctx.respond("# Random facts bot help\n**Commands**\n`/help` (`!facthelp`) --> Show this message\n`/randomfact` or `/fact` (`!randomfact` or `!fact`) --> Send a random fact\n`/catfact` (`!catfact`) --> Send a cat fact\n`/dogfact` (`!dogfact`) --> Send a dog fact\n\nBot developed by <@798463397443403786> and <@756509638169460837>", allowed_mentions=discord.AllowedMentions(users=False))


# API REQUEST
channel = bot.get_channel(934367707212677151)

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
factday = 'Sledger/fact_number.txt'
last_sent = None


def get_fact_number():
    with open(factday, 'r') as f:
        return int(f.read().strip())

def increment_fact_number():
    with open(factday, 'r+') as f:
        fact_number = int(f.read().strip())
        f.seek(0)
        f.write(str(fact_number + 1))
        f.truncate()

@tasks.loop(seconds=1)
async def dailyfact():
    global last_sent
    now = datetime.now(pytz.utc)
    cest = pytz.timezone('Europe/Madrid')
    if now.astimezone(cest).hour == 19 and now.astimezone(cest).minute == 00:
        print("ITS TIME FOR NEW!")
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
                #dailyfact_embed.set_thumbnail(url="https://cdn-icons-png.flaticon.com/512/7159/7159352.png")

            elif fact_type == 2:
                fact = get_randomcatfact()
                print(f'Daily random cat fact: {fact}')
                dailyfact_embed = discord.Embed(
                    title="Did you know? 🐱",
                    description=f"{fact}",
                    colour=discord.Colour(int("ffcc00", 16))
                )
                #dailyfact_embed.set_thumbnail(url="https://openseauserdata.com/files/eecac4b226a366159645ed6830cda066.png")
            else:
                fact = get_randomdogfact()
                print(f'Daily random dog fact: {fact}')
                dailyfact_embed = discord.Embed(
                    title="Did you know? 🐶",
                    description=f"{fact}",
                    colour=discord.Colour(int("964B00", 16))
                )
                #dailyfact_embed.set_thumbnail(url="https://static.vecteezy.com/system/resources/previews/027/517/775/original/pixel-art-shiba-dog-head-icon-png.png")

            fact_number = get_fact_number()
            increment_fact_number()
            await channel.send(f'## <@&1134794106195955772> Random Fact #{fact_number}\n', embed=dailyfact_embed)
    else:
        pass