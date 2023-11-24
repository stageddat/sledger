from config import *

@bot.slash_command()
async def kill(ctx):
    if ctx.author.id not in admins:
        await ctx.respond("You are not allowed to use this command.")
        return
    else:
        await ctx.response.send_message("WAIT, NOOOOOOOOOOOOOOOOOOOOOO",ephemeral=True)
        await bot.close()

@bot.slash_command()
async def myid(ctx):
    await ctx.response.send_message(f"You discord user ID is: `{ctx.author.id}`",ephemeral=True)
    print(f"{ctx.author} used :O")
    
@bot.command()
async def slowmode(ctx, seconds: int):
    if ctx.author.id not in admins:
        await ctx.respond("You are not allowed to use this command.")
        return
    else:
        await ctx.channel.edit(slowmode_delay=seconds)
        await ctx.response.send_message(f"Slowmode has been set to {seconds} seconds",ephemeral=True)
