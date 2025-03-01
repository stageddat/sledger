import discord
from discord.ext import commands
from config import bot
from src.data.permission import adminID
from src.verification.verifyButtonView import verifybutton
import json
import os
from src.data.path import banned_users_file


class verification(commands.Cog):
    def __init__(self, bot):
        self.bot = bot

        if not os.path.exists(banned_users_file):
            with open(banned_users_file, "w") as f:
                json.dump([], f)

    @discord.Cog.listener()
    async def on_ready(self):
        bot.add_view(verifybutton())

    @discord.slash_command()
    async def verificationpanel(self, ctx: discord.ApplicationContext):
        if ctx.author.id not in adminID:
            await ctx.respond("You are not allowed to use this command.")
            return
        embed = discord.Embed(
            title="Verify here!",
            description="Welcome to BestGamez Official Discord Server!\n\nIf you want to have access to all the features and channels in this server, click the <a:Verify:1106081350970265621> button below\n\n**Verifying means that you accept the server rules and moderation system of this server. If you break any rules, you may be given a warn, timeout, or a ban from the server.**\n\nIf you need help, check <#1132335791041949807> or open ticket in <#1136261793535246446>",
            color=discord.Colour(value=0x2C2D31),
        )
        embed.set_thumbnail(url="https://i.ibb.co/k5vnMSs/bestgamez.webp")

        await ctx.respond("sending?", ephemeral=True)
        await ctx.send(embed=embed, view=verifybutton())

    @discord.slash_command()
    async def ban_verification(
        self, ctx: discord.ApplicationContext, user: discord.User
    ):
        if ctx.author.id not in adminID:
            await ctx.respond(
                "You are not allowed to use this command.", ephemeral=True
            )
            return

        if user.bot:
            await ctx.respond("You can't ban a bot", ephemeral=True)
            return

        with open(banned_users_file, "r") as f:
            banned_users = json.load(f)

        if user.id not in banned_users:
            banned_users.append(user.id)
            with open(banned_users_file, "w") as f:
                json.dump(banned_users, f)
            await ctx.respond(
                f'The user "{user.mention}" have been banned from verification.',
                ephemeral=True,
            )
        else:
            await ctx.respond(
                f'The user "{user.mention}" is already banned from verification.',
                ephemeral=True,
            )

    @discord.slash_command()
    async def unban_verification(
        self, ctx: discord.ApplicationContext, user: discord.User
    ):
        if ctx.author.id not in adminID:
            await ctx.respond(
                "You are not allowed to use this command.", ephemeral=True
            )
            return

        if user.bot:
            await ctx.respond("You can't unban a bot", ephemeral=True)
            return

        with open(banned_users_file, "r") as f:
            banned_users = json.load(f)

        if user.id in banned_users:
            banned_users.remove(user.id)
            with open(banned_users_file, "w") as f:
                json.dump(banned_users, f)
            await ctx.respond(
                f'The user "{user.mention}" have been unbanned from verification.',
                ephemeral=True,
            )
        else:
            await ctx.respond(
                f'The user "{user.mention}" is not banned from verification.',
                ephemeral=True,
            )


def setup(bot):
    bot.add_cog(verification(bot))