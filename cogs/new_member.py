from config import *

@bot.event
async def on_member_join(member):
    print(f"{member} joined")
    channel = bot.get_channel(931833919295352882)
    logchannel = bot.get_channel(1149625250141720597)

    role1 = discord.utils.get(member.guild.roles, id=1125431114798989352)
    role2 = discord.utils.get(member.guild.roles, id=1125430088628961440)
    role3 = discord.utils.get(member.guild.roles, id=1125420722983018577)
    role4 = discord.utils.get(member.guild.roles, id=1125524962640408718)

    max_attempts = 10
    attempts = 0
    while attempts < max_attempts:
        await member.add_roles(role1, role2, role3,role4)

        # Verificar si los roles se han añadido correctamente
        if role1 in member.roles and role2 in member.roles and role3 in member.roles:
            await logchannel.send(f"Roles 1, 2, 3 and 4 were assigned to {member} ({member.mention})")
            break
        else:
            attempts += 1

    if attempts == max_attempts:
        await logchannel.send(f"<@&1147506414110126190>\nCould not assign all roles to {member} after {max_attempts} attempts")

    background = Editor(Canvas((900, 270), "#23272a"))
    # profile = Editor("pfp.png").resize((200, 200)).circle_image()
    if member.avatar is None:
        avatar_path = 'Sledger/img/defaultpfp.png'
    else:
        avatar_url = str(member.avatar.url)
        response = requests.get(avatar_url)
        with open('Sledger/img/pfp.png', 'wb') as file:
            file.write(response.content)
        avatar_path = 'Sledger/img/pfp.png'
    
    profile = Editor(avatar_path).resize((200, 200)).circle_image()

    # Fonts to use with different size
    poppins_big = Font.poppins(variant="bold", size=65)
    poppins_mediam = Font.poppins(variant="bold", size=38)
    poppins_regular = Font.poppins(variant="regular", size=30)
    poppins_thin = Font.poppins(variant="bold", size=18)

    card_left_shape = [(0, 0), (0, 270), (330, 270), (260, 0)]

    custom_background = Editor("Sledger/img/background.png")#.resize((600, 200))
    background.paste(custom_background, (250, 0))
    background.polygon(card_left_shape, "#2C2F33")
    background.rectangle((350,175),width=500, height=3, fill="white", radius=20)


    background.paste(profile, (40, 35))
    background.ellipse((40, 35), 200, 200, outline="white", stroke_width=10)

    background.text((600, 70), "WELCOME", font=poppins_big, color="white", align="center")
    background.text(
        (600, 130),
        "to BestGamez Discord Server!",
        font=poppins_mediam,
        color="white",
        align="center",
    )
    # background.text((140, 230), "BestGamez", font=poppins_regular, color="white", align="center")

    background.text(
        (600, 190),
        "THANK YOU FOR JOINING. WE HOPE YOU ENJOY YOUR STAY!",
        font=poppins_thin,
        color="white",
        align="center",
    )

    background.save("Sledger/img/welcome.png")
    await channel.send(file=discord.File('Sledger/img/welcome.png'))
    try:
        dm = await member.create_dm()
        await dm.send(content=f"## Welcome {member.mention} to the **Official BestGamez Discord server**!\nThank you for joining and we hope you enjoy your stay.\nBefore start chatting, please keep a few things in mind:\n\n- Respect the server rules: <#934367707212677150>\n- Verify before chatting: <#1147839409278963794>\n- Looking for server information? Find  it here: <#1141740532553502720>!\n- Need help? Open ticket now: <#1136261793535246446>", file=discord.File('Sledger/img/welcome.png'), view=frombest())
    except discord.Forbidden:
        await logchannel.send(content=f"Failed send welcome message to {member.mention}")

class frombest(discord.ui.View):
    @discord.ui.button(label="Sent from BestGamez Server", style=discord.ButtonStyle.secondary, disabled=True)
    async def button_callback(self, button, interaction):
        pass