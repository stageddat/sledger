import discord
from discord.ext import commands

from config import bot
from data.roles import admin_role
from src.pool_handler import pool
from src.verification.verify_view import verify_view


# SISTEMA DE VERIFICACION
class verification(commands.Cog):
    def __init__(self, bot):
        self.bot = bot

    @discord.Cog.listener()
    async def on_ready(self):
        bot.add_view(verify_view())

    @discord.slash_command()
    async def verificationpanel(self, ctx: discord.ApplicationContext):
        if not any(role.id in [admin_role] for role in ctx.user.roles):
            await ctx.respond("You are not allowed to use this command.")
            return
        embed = discord.Embed(
            title="Verify here!",
            description="Welcome to BestGamez Official Discord Server!\n\nIf you want to have access to all the features and channels in this server, click the <a:Verify:1106081350970265621> button below\n\n**Verifying means that you accept the server rules and moderation system of this server. If you break any rules, you may be given a warn, timeout, or a ban from the server.**\n\nIf you need help, check <#1132335791041949807> or open ticket in <#1136261793535246446>",
            color=discord.Colour(value=0x2C2D31),
        )
        embed.set_thumbnail(url="https://stageddat.github.io/img/server_icon.gif")

        await ctx.respond("sending?", ephemeral=True)
        await ctx.send(embed=embed, view=verify_view())

    @discord.slash_command()
    async def ban_verification(
        self, ctx: discord.ApplicationContext, user: discord.User
    ):
        if not any(role.id in [admin_role] for role in ctx.user.roles):
            await ctx.respond(
                "You are not allowed to use this command.", ephemeral=True
            )
            return

        if user.bot:
            await ctx.respond("You can't ban a bot", ephemeral=True)
            return

        mydb = pool.get_connection()
        cursor = mydb.cursor()
        cursor.execute(
            "SELECT user_id FROM verification_banned WHERE user_id = %s", (user.id,)
        )
        result = cursor.fetchone()

        if result is None:
            cursor.execute(
                "INSERT INTO verification_banned (user_id) VALUES (%s)", (user.id,)
            )
            mydb.commit()
            cursor.close()
            mydb.close()
            await ctx.respond(
                f'The user "{user.mention}" have been banned from verification.',
                ephemeral=True,
            )
        else:
            await ctx.respond(
                f'The user "{user.mention}" is already banned from verification.',
                ephemeral=True,
            )

        cursor.close()
        mydb.close()

    @discord.slash_command()
    async def unban_verification(
        self, ctx: discord.ApplicationContext, user: discord.User
    ):
        if not any(role.id in [admin_role] for role in ctx.user.roles):
            await ctx.respond(
                "You are not allowed to use this command.", ephemeral=True
            )
            return

        if user.bot:
            await ctx.respond("You can't unban a bot", ephemeral=True)
            return

        mydb = pool.get_connection()
        cursor = mydb.cursor()
        cursor.execute(
            "SELECT user_id FROM verification_banned WHERE user_id = %s", (user.id,)
        )
        result = cursor.fetchone()

        if result is not None:
            cursor.execute(
                "DELETE FROM verification_banned WHERE user_id = %s", (user.id,)
            )
            mydb.commit()
            cursor.close()
            mydb.close()
            await ctx.respond(
                f'The user "{user.mention}" have been unbanned from verification.',
                ephemeral=True,
            )
        else:
            await ctx.respond(
                f'The user "{user.mention}" is not banned from verification.',
                ephemeral=True,
            )

        cursor.close()
        mydb.close()


def setup(bot):
    bot.add_cog(verification(bot))