from config import *

class extra_commands(commands.Cog):
    def __init__(self, bot):
        self.bot = bot

    @discord.slash_command()
    async def kill(self, ctx):
        if ctx.author.id not in admins:
            await ctx.respond("You are not allowed to use this command.")
            return
        else:
            await ctx.response.send_message("WAIT, NOOOOOOOOOOOOOOOOOOOOOO",ephemeral=True)
            await bot.close()

    @discord.slash_command()
    async def myid(self, ctx):
        await ctx.response.send_message(f"You Discord user ID is: `{ctx.author.id}`",ephemeral=True)

    @discord.slash_command()
    async def slowmode(self, ctx, seconds: int):
        if ctx.author.id not in admins:
            await ctx.respond("You are not allowed to use this command.")
            return
        else:
            await ctx.channel.edit(slowmode_delay=seconds)
            await ctx.response.send_message(f"Slowmode has been set to {seconds} seconds",ephemeral=True)

def setup(bot):
    bot.add_cog(extra_commands(bot))