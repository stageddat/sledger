import json
import os
import discord
from discord.ext import commands
from src.data.permission import moderator_role, admin_role
from src.data.channels import counter_channel_id
from src.data.path import counter_file
from config import bot


class Counter(commands.Cog):
    def __init__(self):
        self.bot = bot

        if not os.path.exists(counter_file):
            with open(counter_file, "w") as f:
                json.dump({"countNumber": 0, "lastCountNumberUserID": None}, f)

    def _read_db(self):
        with open(counter_file, "r") as f:
            return json.load(f)

    def _write_db(self, data):
        with open(counter_file, "w") as f:
            json.dump(data, f)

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

            db_data = self._read_db()
            counter_number = db_data["countNumber"]
            last_count_user = db_data["lastCountNumberUserID"]

            if number == counter_number and message.author.id != last_count_user:
                counter_number += 1
                last_count_user = message.author.id
            else:
                await message.delete()
                return

            db_data["countNumber"] = counter_number
            db_data["lastCountNumberUserID"] = last_count_user
            self._write_db(db_data)

    @commands.slash_command(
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

        db_data = self._read_db()
        db_data["countNumber"] = number
        self._write_db(db_data)

        await ctx.respond(f"Counting number set to `{number}`", ephemeral=True)


def setup(bot):
    bot.add_cog(Counter(bot))
