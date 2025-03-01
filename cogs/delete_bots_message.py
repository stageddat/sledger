import discord
from discord.ext import commands


class delete_bots_message(commands.Cog):
    def __init__(self, bot):
        self.bot = bot

    @discord.Cog.listener()
    async def on_message(self, message: discord.Message):
        if message.author.bot:
            return
        if message.channel.id == 935163524899016705:
            await message.delete()


def setup(bot):
    bot.add_cog(delete_bots_message(bot))
