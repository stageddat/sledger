import discord

from config import bot
from src.pool_handler import pool
from src.verification.accept_rules_view import accept_rules_view


class verify_view(discord.ui.View):
    def __init__(self):
        super().__init__(timeout=None)

    @discord.ui.button(
        label="",
        style=discord.ButtonStyle.grey,
        emoji="<a:Verify:1106081350970265621>",
        custom_id="verify_button",
    )
    async def verify_view_callback(
        self, button: discord.Button, interaction: discord.Interaction
    ):
        mydb = pool.get_connection()
        cursor = mydb.cursor()
        cursor.execute(
            "SELECT user_id FROM verification_banned WHERE user_id = %s",
            (interaction.user.id,),
        )
        result = cursor.fetchone()

        if result is not None:
            await interaction.response.send_message(
                "Sorry, you are banned and can't verify :c", ephemeral=True
            )
            cursor.close()
            mydb.close()
            return

        cursor.close()
        mydb.close()

        log_channel = bot.get_channel(990591554827726879)
        member = interaction.user
        verified_role = discord.utils.get(member.guild.roles, id=947097501691936818)
        unverified_role = discord.utils.get(member.guild.roles, id=1125524962640408718)
        if verified_role in member.roles:
            await interaction.response.send_message(
                "Sorry, you already verified!", ephemeral=True
            )
            await log_channel.send(
                f"{interaction.user.mention} tried to verify when it was already verified, no change has been made"
            )
        else:
            accept_view = accept_rules_view()
            message = await interaction.response.send_message(
                "Do you accept and will you comply with the server's rules?",
                ephemeral=True,
                view=accept_view,
            )
            accept_view.message = await message.original_response()
            await accept_view.wait()
            if not accept_view.value:
                await interaction.edit_original_response(
                    content="Sorry, you need to accept the rules for verify!", view=None
                )
                await log_channel.send(
                    f"{interaction.user.mention} rejected the server rules and has not been given the verified role, no change has been made"
                )
            elif accept_view.value:
                await interaction.edit_original_response(
                    content="Congratulations, you will be verified in 5 seconds!",
                    view=None,
                )
                await member.add_roles(verified_role)
                await member.remove_roles(unverified_role)
                await log_channel.send(
                    f"{interaction.user.mention} has accepted the rules and has been given the verified role and removed the unverified role"
                )
