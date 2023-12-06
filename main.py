from config import *

cogs = ['cogs.fact', 'cogs.new_member', 'cogs.extra_commands', 'cogs.verification', 'cogs.counter', 'cogs.delete_bots_message', 'cogs.embed_sender']

for cog in cogs:
    try:
        bot.load_extension(cog)
        print(f"Cog loaded \"{cog}\"")
    except Exception as e:
        print(f"Error loading cog: \"{cog}\": {e}")

@bot.event
async def on_ready():
    print(f"{bot.user} in not dead lol!")
    await bot.change_presence(activity=discord.Game(name="TDS Act 4"))

async def get_cog_names(ctx: discord.AutocompleteContext):
    name = ctx.options['name']
    return [cog for cog in cogs if name.lower() in cog.lower()]

@bot.slash_command(name="reload_cog", description="Reload a specific cog")
async def reload_cog(
    ctx: discord.ApplicationContext,
    name: discord.Option(str, "Cog name to reload", autocomplete=get_cog_names)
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

async def keep_alive():
    while True:
        cursor = mydb.cursor(buffered=True)
        cursor.execute("SELECT 1")
        mydb.commit()
        cursor.close()
        await asyncio.sleep(3600)

bot.loop.create_task(keep_alive())
bot.run("MTEzMjkxMTA3ODQ3NzY3MjU1OQ.GYjaTT.aa48JlV8XdNArPhrB-zV4swQiRFrmxNQSlVixM")