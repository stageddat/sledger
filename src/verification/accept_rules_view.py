import discord


class accept_rules_view(discord.ui.View):
    def __init__(self):
        super().__init__(timeout=60)
        self.value = None
        self.message = None

    @discord.ui.button(
        label="Yes",
        style=discord.ButtonStyle.green,
        emoji="<a:accept:1137065087362941099>",
        custom_id="rulesaccepted",
    )
    async def rulesaccepted(self, button, interaction):
        self.value = True
        self.stop()

    @discord.ui.button(
        label="No",
        style=discord.ButtonStyle.red,
        emoji="<a:deny:1137065121680724120>",
        custom_id="rulesdenied",
    )
    async def rulesdenied(self, button, interaction):
        self.value = False
        self.stop()

    async def on_timeout(self):
        for child in self.children:
            child.disabled = True
        if self.message:
            await self.message.edit(
                content="Uh oh? You took too much time to respond :c! Please try again.",
                view=self,
            )
