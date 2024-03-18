from config import *

# SISTEMA DE VERIFICACION
class verification(commands.Cog):
    def __init__(self, bot):
        self.bot = bot

    @discord.Cog.listener()
    async def on_ready(self):
        bot.add_view(verifybutton())

    @discord.slash_command()
    async def verificationpanel(self, ctx):
        if ctx.author.id not in admins:
            await ctx.respond("You are not allowed to use this command.")
            return
        embed = discord.Embed(
            title="Verify here!",
            description="Welcome to BestGamez Official Discord Server!\n\nIf you want to have access to all the features and channels in this server, click the <a:Verify:1106081350970265621> button below\n\n**Verifying means that you accept the server rules and moderation system of this server. If you break any rules, you may be given a warn, timeout, or a ban from the server.**\n\nIf you need help, check <#1132335791041949807> or open ticket in <#1136261793535246446>",
            color=discord.Colour(value=0x2c2d31),
        )
        embed.set_thumbnail(url="https://stageddat.github.io/img/server_icon.gif")

        await ctx.respond("sending?", ephemeral=True)
        await ctx.send(embed=embed, view=verifybutton())

    @discord.slash_command()
    async def ban_verification(self, ctx, user: discord.User):
        if ctx.author.id not in admins:
            await ctx.respond("You are not allowed to use this command.", ephemeral=True)
            return
        
        if user.bot:
            await ctx.respond("You can't ban a bot", ephemeral=True)
            return
        
        mydb = pool.get_connection()
        cursor = mydb.cursor()
        cursor.execute("SELECT user_id FROM verification_banned WHERE user_id = %s", (user.id,))
        result = cursor.fetchone()

        if result is None:
            cursor.execute("INSERT INTO verification_banned (user_id) VALUES (%s)", (user.id,))
            mydb.commit()
            cursor.close()
            mydb.close()
            await ctx.respond(f'The user \"{user.mention}\" have been banned from verification.', ephemeral=True)
        else:
            await ctx.respond(f'The user \"{user.mention}\" is already banned from verification.', ephemeral=True)

        cursor.close()
        mydb.close()

    @discord.slash_command()
    async def unban_verification(self, ctx, user: discord.User):
        if ctx.author.id not in admins:
            await ctx.respond("You are not allowed to use this command.", ephemeral=True)
            return
        
        if user.bot:
            await ctx.respond("You can't unban a bot", ephemeral=True)
            return
        
        mydb = pool.get_connection()
        cursor = mydb.cursor()
        cursor.execute("SELECT user_id FROM verification_banned WHERE user_id = %s", (user.id,))
        result = cursor.fetchone()

        if result is not None:
            cursor.execute("DELETE FROM verification_banned WHERE user_id = %s", (user.id,))
            mydb.commit()
            cursor.close()
            mydb.close()    
            await ctx.respond(f'The user \"{user.mention}\" have been unbanned from verification.', ephemeral=True)
        else:
            await ctx.respond(f'The user \"{user.mention}\" is not banned from verification.', ephemeral=True)

        cursor.close()
        mydb.close()

def setup(bot):
    bot.add_cog(verification(bot))

# BOTON DE VERFICAL
class verifybutton(discord.ui.View):
    def __init__(self):
        super().__init__(timeout=None)

    @discord.ui.button(label="", style=discord.ButtonStyle.grey, emoji="<a:Verify:1106081350970265621>", custom_id="verifybutton")
    async def verifybutton(self, button, interaction):
        mydb = pool.get_connection()
        cursor = mydb.cursor()
        cursor.execute("SELECT user_id FROM verification_banned WHERE user_id = %s", (interaction.user.id,))
        result = cursor.fetchone()

        if result is not None:
            await interaction.response.send_message("Sorry, you are banned and can't verify :c", ephemeral=True)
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
            await interaction.response.send_message("Sorry, you already verified!", ephemeral=True)
            await log_channel.send(f"{interaction.user.mention} tried to verify when it was already verified, no change has been made")
        else:
            accept_view = acceptrules()
            await interaction.response.send_message("Do you accept and will you comply with the server's rules?", ephemeral=True, view=accept_view)
            await accept_view.wait()
            if not accept_view.value:
                await interaction.edit_original_response(content="Sorry, you need to accept the rules for verify!", view=None)
                await log_channel.send(f"{interaction.user.mention} rejected the server rules and has not been given the verified role, no change has been made")

            elif accept_view.value:
                await interaction.edit_original_response(content="Congratulations, you will be verified in 5 seconds!", view=None)
                await member.add_roles(verified_role)
                await member.remove_roles(unverified_role)
                await log_channel.send(f"{interaction.user.mention} has accepted the rules and has been given the verified role and removed the unverified role")

class acceptrules(discord.ui.View):
    def __init__(self):
        super().__init__(timeout=None)
    
    @discord.ui.button(label="Yes", style=discord.ButtonStyle.green, emoji="<a:accept:1137065087362941099>", custom_id="rulesaccepted")
    async def rulesaccepted(self, button, interaction):
        self.value = True
        self.stop()

    @discord.ui.button(label="No", style=discord.ButtonStyle.red, emoji="<a:deny:1137065121680724120>", custom_id="rulesdenied")
    async def rulesdenied(self, button, interaction):
        self.value = False
        self.stop()
