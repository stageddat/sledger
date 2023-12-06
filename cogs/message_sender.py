from config import *

class fact(commands.Cog):
    def __init__(self, bot):
        self.bot = bot

    @discord.slash_command(name = "echo", description = "Get random dog fact 🐶")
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
    async def help(self, ctx):
        await ctx.respond("# Random facts bot help\n**Commands**\n`/help` --> Show this message\n`/randomfact` or `/fact` --> Send a random fact\n`/catfact` --> Send a cat fact\n`/dogfact` --> Send a dog fact\n\nBot developed by <@798463397443403786> and <@756509638169460837>", allowed_mentions=discord.AllowedMentions(users=False))

    @discord.Cog.listener()
    async def on_ready(self):
        dailyfact.start()

def setup(bot):
    bot.add_cog(fact(bot))