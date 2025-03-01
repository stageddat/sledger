import discord
from src.verification.acceptRuleView import acceptrules
import json
import os
from config import bot
from src.data.path import banned_users_file


class verifybutton(discord.ui.View):
    def __init__(self):
        super().__init__(timeout=None)
        # Crear el archivo si no existe
        if not os.path.exists(banned_users_file):
            with open(banned_users_file, "w") as f:
                json.dump([], f)

    @discord.ui.button(
        label="",
        style=discord.ButtonStyle.grey,
        emoji="<a:Verify:1106081350970265621>",
        custom_id="verifybutton",
    )
    async def verifybutton(
        self, button: discord.Button, interaction: discord.ApplicationContext
    ):
        # Leer la lista de usuarios baneados desde el archivo JSON
        with open(banned_users_file, "r") as f:
            banned_users = json.load(f)

        # Verificar si el usuario está baneado
        if interaction.user.id in banned_users:
            await interaction.response.send_message(
                "Sorry, you are banned and can't verify :c", ephemeral=True
            )
            return

        log_channel = bot.get_channel(990591554827726879)
        member = interaction.user  # Cambiado de interaction.author a interaction.user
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
            accept_view = acceptrules()
            await interaction.response.send_message(
                "Do you accept and will you comply with the server's rules?",
                ephemeral=True,
                view=accept_view,
            )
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
