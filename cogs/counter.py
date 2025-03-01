import discord
from discord.ext import commands
from src.data.channels import counter_channel_id
from src.data.permission import moderator_role, admin_role
from src.data.path import counter_file


class counter(commands.Cog):
    def __init__(self, bot: discord.Bot):
        self.bot = bot
        self.last_count_user = None

    def read_counter(self):
        with open(counter_file, "r") as file:
            return int(file.read().strip())

    def write_counter(self, number):
        with open(counter_file, "w") as file:
            file.write(str(number))

    @commands.Cog.listener()
    async def on_message(self, message: discord.Message):
        if message.author == self.bot.user:
            return

        if message.channel.id == counter_channel_id:
            try:
                number = int(message.content)
            except ValueError:
                await message.delete()
                return

            counter_number = self.read_counter()

            if number == counter_number and message.author.id != self.last_count_user:
                counter_number += 1
                self.last_count_user = message.author.id
                self.write_counter(counter_number)
            else:
                await message.delete()
                return

    @discord.slash_command(
        name="change_count", description="Change the counting number"
    )
    async def change_count(self, ctx: discord.ApplicationContext, number: int):
        if not any(
            role.id in [moderator_role, admin_role] for role in ctx.author.roles
        ):
            await ctx.respond(
                "You are not allowed to use this command!", ephemeral=True
            )
            return

        self.write_counter(number)
        await ctx.respond(f"Counting number set to `{number}`", ephemeral=True)


def setup(bot):
    bot.add_cog(counter(bot))
