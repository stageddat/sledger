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

            cursor = mydb.cursor()
            cursor.execute("SELECT counter_number, last_count_user FROM server_variables")
            result = cursor.fetchone()
            counter_number = result[0]
            last_count_user = result[1]

            if number == counter_number and message.author.id != last_count_user:
                counter_number += 1
                last_count_user = message.author.id
            else:
                await message.delete()
                return

            cursor.execute("UPDATE server_variables SET counter_number = %s, last_count_user = %s", (counter_number, last_count_user))
            mydb.commit()
            cursor.close()

def setup(bot):
    bot.add_cog(counter(bot))