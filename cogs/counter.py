import discord
from discord.ext import commands
from data.channel_id import counter_channel_id
from src.pool_handler import pool
from data.roles import admin_role, moderator_role


class counter(commands.Cog):
    def __init__(self, bot: discord.Bot):
        self.bot = bot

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

            mydb = pool.get_connection()
            cursor = mydb.cursor()
            cursor.execute(
                "SELECT counter_number, last_count_user FROM server_variables"
            )
            result = cursor.fetchone()
            counter_number = result[0]
            last_count_user = result[1]

            if number == counter_number and message.author.id != last_count_user:
                counter_number += 1
                last_count_user = message.author.id
            else:
                await message.delete()
                return

            cursor.execute(
                "UPDATE server_variables SET counter_number = %s, last_count_user = %s",
                (counter_number, last_count_user),
            )
            mydb.commit()
            cursor.close()
            mydb.close()

    @discord.slash_command(name="change_count", description="Change the couting number")
    async def change_count(self, ctx: discord.ApplicationContext, number: int):
        if not any(
            role.id in [moderator_role, admin_role] for role in ctx.author.roles
        ):
            await ctx.respond(
                "You are not allowed to use this command!", ephemeral=True
            )
            return
        mydb = pool.get_connection()
        cursor = mydb.cursor()
        query = "UPDATE server_variables SET counter_number = %s"
        cursor.execute(query, (number,))
        mydb.commit()
        cursor.close()
        mydb.close()
        await ctx.respond(f"Couting number set to `{number}`", ephemeral=True)


def setup(bot):
    bot.add_cog(counter(bot))
