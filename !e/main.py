from config import *
from cogs.verification import *
from cogs.new_member import *
from cogs.small_com import *
from cogs.fact import *

@bot.event
async def on_ready():
    print(f"{bot.user} in not dead lol!")
    await bot.change_presence(activity=discord.Game(name="with eggs"))
    bot.add_view(verifybutton())
    dailyfact.start()
    canal = bot.get_channel(1170711288284975184)
    # enviar_mensaje.start(canal)

@bot.event
async def on_message(message):
    if message.author.bot:
        return
    if message.channel.id == 935163524899016705:
        await message.delete()
    if isinstance(message.channel, discord.DMChannel):
        channel = bot.get_channel(1149625250141720597)
        await channel.send(f"Received DM from {message.author.mention} ({message.author}): ```{message.content}```")

    await bot.process_commands(message)

@tasks.loop(seconds=5)
async def enviar_mensaje(canal):
    await canal.send('<@1037728359708364810>')
    
bot.run("MTEzMjkxMTA3ODQ3NzY3MjU1OQ.GYjaTT.aa48JlV8XdNArPhrB-zV4swQiRFrmxNQSlVixM")