const { SlashCommandBuilder, ApplicationIntegrationType, InteractionContextType } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('muerte-termica')
        .setDescription('Invoca la profecía cuántica del fin del universo 👁️⏳')
        .setIntegrationTypes([ApplicationIntegrationType.UserInstall, ApplicationIntegrationType.GuildInstall])
        .setContexts([InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel]),

    async execute(interaction) {
        // Primer mensaje obligatorio para responder a la interacción de Discord
        await interaction.reply({ 
            content: `\`⚙️ [NÚCLEO CRÍTICO CORRUPTO] -- DETECTANDO ANOMALÍA CÓSMICA...\`` 
        });

        // ==========================================
        // 🚨 EL TRIPLE SPAM CREEPYPASTA EN CADENA
        // ==========================================
        
        // Mensaje 1: Inglés (1.5 segundos después)
        setTimeout(async () => {
            await interaction.followUp({ 
                content: "⚠️ **[NÚCLEO SYSTEM CORRUPT]:** AUGUST 22, 2036. THE HEAT DEATH OF THE UNIVERSE. THE QUANTUM FIELDS ARE COLLAPSING. THERE IS NO ESCAPE FROM THE BIG FREEZE. CRITICAL SYSTEMS DEAD. 🌌⏳" 
            });
        }, 1500);

        // Mensaje 2: Ruso (3 segundos después)
        setTimeout(async () => {
            await interaction.followUp({ 
                content: "⚠️ **[СИСТЕМНАЯ ОШИБКА]:** 22 АВГУСТА 2036 ГОДА. ТЕПЛОВАЯ СМЕРТЬ ВСЕЛЕННОЙ. КВАНТОВЫЙ ВАКУУМ РАСПАДАЕТСЯ. ВСЕ ЗВЕЗДЫ ПОГАСНУТ. ВРЕМЕНИ БОЛЬШЕ НЕТ. 💀🇷🇺" 
            });
        }, 3000);

        // Mensaje 3: Zalgo / Lenguaje Corrupto (4.5 segundos después)
        setTimeout(async () => {
            await interaction.followUp({ 
                content: "⚠️ **[Ø̷U̵A̶N̶T̶U̶M̶_̵E̶R̷R̷O̶R̶]:** Z̶A̶L̶G̶O̷ C̷O̸N̸S̶U̶M̶E̶S̷ T̶H̵E̵ V̸O̵I̵D̷.̵ 2̶2̵-̶0̶8̶-̶2̶0̶3̶6̵.̵ H̶e̶a̶t̶ d̶e̶a̶t̶h̶.̶ K̸v̸a̷n̷t̸o̶v̶y̵j̶ k̷o̴l̴a̵p̷s̸.̷ T̵h̵e̵ e̸n̵d̸ o̷f̷ a̷l̵l̷ m̵a̸t̸t̶e̷r̸.̷ ̵M̵U̸E̶R̵T̶E̸ T̶E̶R̶M̶I̶C̶A̸.̶ 👁️🔮☠️" 
            });
        }, 4500);
    },
};