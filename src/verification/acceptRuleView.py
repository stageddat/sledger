import discord


class acceptrules(discord.ui.View):
    def __init__(self):
        super().__init__(timeout=None)
        self.value = None

    @discord.ui.button(
        label="Yes",
        style=discord.ButtonStyle.green,
        emoji="<a:accept:1137065087362941099>",
        custom_id="rulesaccepted",
    )
    async def rulesaccepted(
        self, button: discord.ui.Button, interaction: discord.Interaction
    ):
        self.value = True
        self.stop()

    @discord.ui.button(
        label="No",
        style=discord.ButtonStyle.red,
        emoji="<a:deny:1137065121680724120>",
        custom_id="rulesdenied",
    )
    async def rulesdenied(
        self, button: discord.ui.Button, interaction: discord.Interaction
    ):
        self.value = False
        self.stop()
