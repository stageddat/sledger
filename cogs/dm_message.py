# @bot.event
# async def on_message(message):
#     if message.author.bot:
#         return
#     if message.channel.id == 935163524899016705:
#         await message.delete()
#     if isinstance(message.channel, discord.DMChannel):
#         channel = bot.get_channel(1149625250141720597)
#         await channel.send(f"Received DM from {message.author.mention} ({message.author}): ```{message.content}```")

#     await bot.process_commands(message)