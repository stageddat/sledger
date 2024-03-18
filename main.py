from config import *
import time

# cogs = ['cogs.fact', 'cogs.new_member', 'cogs.extra_commands', 'cogs.verification', 'cogs.counter', 'cogs.delete_bots_message', 'cogs.embed_sender'] FACT MODE DISABLED, STILL IN WIP
cogs = ['cogs.new_member', 'cogs.extra_commands', 'cogs.verification', 'cogs.counter', 'cogs.delete_bots_message', 'cogs.embed_sender']

for cog in cogs:
    try:
        bot.load_extension(cog)
        print(f"Cog loaded \"{cog}\"")
    except Exception as e:
        print(f"Error loading cog: \"{cog}\": {e}")

@bot.event
async def on_ready():
    print(f"{bot.user} is not dead lol!")
    await bot.change_presence(activity=discord.Game(name="with Cryomancer 🧊"))
    ads.start()  # Start the 'ads' loop

@tasks.loop(seconds=2)  # Loop every 2 seconds
async def ads():
    ad_channel = await bot.fetch_channel(1206308057416466442)
    await ad_channel.send("<@1164632919701192855>")


async def get_cog_names(ctx: discord.AutocompleteContext):
    name = ctx.options['name']
    return [cog for cog in cogs if name.lower() in cog.lower()]

@bot.slash_command(name="reload_cog", description="Reload a specific cog")
async def reload_cog(
    ctx: discord.ApplicationContext,
    name: discord.Option(str, "Cog name to reload", autocomplete=get_cog_names) # type: ignore #
):
    if ctx.author.id in admins:
        if name.lower() in cogs:
            try:
                bot.reload_extension(name.lower())
                await ctx.respond(f"Cog \"{name}\" reloaded correctly")
            except:
                await ctx.respond(f"Failed to reload cog \"{name}\"")
            return
        await ctx.respond(f"I can't find \"{name}\" :c")
    else:
        await ctx.respond("You are not allowed to use this command")

# @bot.event
# async def on_raw_reaction_add(payload):
#     # Obtén el canal y el mensaje
#     channel = bot.get_channel(payload.channel_id)
#     message = await channel.fetch_message(payload.message_id)
#     guild = bot.get_guild(payload.guild_id)
#     member = guild.get_member(payload.user_id)

#     if payload.message_id == "x":
#         if payload.emoji == "x":
#             role = guild.get_role("your_role_id")
#             await member.add_roles(role)

# @bot.event
# async def on_raw_reaction_remove(payload):
#     # Obtén el canal y el mensaje
#     channel = bot.get_channel(payload.channel_id)
#     message = await channel.fetch_message(payload.message_id)

#     # Imprime los detalles
#     print(f"El usuario con ID {payload.user_id} ha quitado la reacción {payload.emoji} del mensaje con ID {payload.message_id} en el canal con ID {payload.channel_id}.")



bot.run("MTEzMjkxMTA3ODQ3NzY3MjU1OQ.GYjaTT.aa48JlV8XdNArPhrB-zV4swQiRFrmxNQSlVixM") # sledger
# bot.run("MTEzNDQ5MzAwNDQ1MTgwNzI0Mg.GWlXeE.UZcCm-OwdMInZLueO9L6blNkrFYTQMrFy141eY")