from config import *

class counter(commands.Cog):
    def __init__(self, bot):
        self.bot = bot

    @commands.Cog.listener()
    async def on_message(self, message):
        if message.author == self.bot.user:
            return

        if message.channel.id == counter_channel_id:
            try:
                number = int(message.content)
            except ValueError:
                await message.delete()
                return

            with open(counter_data, 'r') as f:
                data = json.load(f)

            if number == data['next_number'] and message.author.id != data['last_user']:
                data['next_number'] += 1
                data['last_user'] = message.author.id
            else:
                await message.delete()
                return

            with open(counter_data, 'w') as f:
                json.dump(data, f)

def setup(bot):
    bot.add_cog(counter(bot))