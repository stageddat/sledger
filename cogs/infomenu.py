from config import *

class InfoView(discord.ui.View):
    def __init__(self):
        super().__init__(timeout=None)

    @discord.ui.select( # the decorator that lets you specify the properties of the select menu
        placeholder = "Hey! What do you need?", # the placeholder text that will be displayed if nothing is selected
        min_values = 1, # the minimum number of values that must be selected by the users
        max_values = 1, # the maximum number of values that can be selected by the users
        custom_id="infomenu",
        options = [ # the list of options from which users can choose, a required field
            discord.SelectOption(
                label="Rules information",
                description="All information about the server rules",
                emoji="📜"
            ),
            discord.SelectOption(
                label="Verification information",
                description="Stuck on verify? Check information here!",
                emoji="✅"
            ),
            discord.SelectOption(
                label="Channels information",
                description="Know what each channel on the server is for!",
                emoji="🏢"
            ),
            discord.SelectOption(
                label="Roles information",
                description="Discover the meaning of each role!",
                emoji="💎"
            ),
            discord.SelectOption(
                label="Social links",
                description="Visit BestGamez in other universes!",
                emoji="⛓️"
            ),
        ]
    )
    async def select_callback(self, select, interaction):
        if select.values[0] == "Rules information":
            with open('Sledger/embeds/rules.json', 'r', encoding='utf-8') as f:
                rules_data = json.load(f)
            embed_list = []
            for embed_data in rules_data['embeds']:
                embed = discord.Embed.from_dict(embed_data)
                embed_list.append(embed)
            await interaction.response.send_message(embeds=embed_list, ephemeral=True)

        elif select.values[0] == "Verification information":
            verified_role = interaction.guild.get_role(947097501691936818)
            if verified_role in interaction.user.roles:
                await interaction.response.send_message("Sorry, you already verified!", ephemeral=True)
            else:
                with open('Sledger/embeds/verification.json', 'r', encoding='utf-8') as f:
                    verification_data = json.load(f)
                verification_data['embeds'][0]['description'] = verification_data['embeds'][0]['description']
                verification_embed = discord.Embed.from_dict(verification_data['embeds'][0])
                await interaction.response.send_message(embed=verification_embed, ephemeral=True)

        elif select.values[0] == "Channels information":
            with open('Sledger/embeds/channels1.json', 'r', encoding='utf-8') as f:
                channels_data1 = json.load(f)
            embed_list1 = []
            for embed_data in channels_data1['embeds']:
                embed = discord.Embed.from_dict(embed_data)
                embed_list1.append(embed)
            await interaction.response.send_message(embeds=embed_list1, ephemeral=True)

            # with open('Sledger/embeds/channels2.json', 'r', encoding='utf-8') as f:
            #     channels_data2 = json.load(f)
            # embed_list2 = []
            # for embed_data in channels_data2['embeds']:
            #     embed = discord.Embed.from_dict(embed_data)
            #     embed_list2.append(embed)
            # await interaction.followup.send(embeds=embed_list2, ephemeral=True)
            
        elif select.values[0] == "Roles information":
            with open('Sledger/embeds/roles.json', 'r', encoding='utf-8') as f:
                roles_data = json.load(f)
            roles_data['embeds'][0]['description'] = roles_data['embeds'][0]['description']
            roles_embed = discord.Embed.from_dict(roles_data['embeds'][0])
            await interaction.response.send_message(embed=roles_embed, ephemeral=True)

        elif select.values[0] == "Social links":
            with open('Sledger/embeds/social.json', 'r', encoding='utf-8') as f:
                social_data = json.load(f)
            social_data['embeds'][0]['description'] = social_data['embeds'][0]['description']
            social_embed = discord.Embed.from_dict(social_data['embeds'][0])
            await interaction.response.send_message(embed=social_embed, ephemeral=True)
        elif select.values[0] == "Report system":
            with open('Sledger/embeds/report.json', 'r', encoding='utf-8') as f:
                report_data = json.load(f)
            report_data['embeds'][0]['description'] = report_data['embeds'][0]['description']
            report_embed = discord.Embed.from_dict(report_data['embeds'][0])
            await interaction.response.send_message(embed=report_embed, ephemeral=True)
        else:
            await interaction.response.send_message(content="error ", ephemeral=True)

@bot.slash_command()
async def infomenu(ctx):
    if ctx.author.id not in admins:
        await ctx.respond("You are not allowed to use this command.")
        return

    with open('Sledger/embeds/general.json', 'r', encoding='utf-8') as f:
        general_data = json.load(f)

    embed_data = general_data['embeds'][0]
    embed = discord.Embed.from_dict(embed_data)

    await ctx.send(view=InfoView(), content="", embed=embed)
