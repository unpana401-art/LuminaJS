const { Events } = require('discord.js');

module.exports = {
    name: Events.InteractionCreate,
    async execute(interaction) {
        
        // ==========================================
        // 1. MANEJO DE COMANDOS DE BARRA (/)
        // ==========================================
        if (interaction.isChatInputCommand()) {
            const command = interaction.client.commands.get(interaction.commandName);

            if (!command) {
                console.error(`No se encontró el comando ${interaction.commandName}`);
                return;
            }

            try {
                await command.execute(interaction);
            } catch (error) {
                console.error(`Error al ejecutar el comando ${interaction.commandName}:`, error);
                if (interaction.replied || interaction.deferred) {
                    await interaction.followUp({ content: '¡Hubo un error al ejecutar este comando!', ephemeral: true });
                } else {
                    await interaction.reply({ content: '¡Hubo un error al ejecutar este comando!', ephemeral: true });
                }
            }
            return;
        }

        // ==========================================
        // 2. MANEJO DEL BOTÓN DE VERIFICACIÓN
        // ==========================================
        if (interaction.isButton()) {
            if (interaction.customId.startsWith('verificar_usuario-')) {
                
                // Extraemos la ID del rol guardada en el botón
                const idRol = interaction.customId.split('-')[1];
                const rolAVincular = interaction.guild.roles.cache.get(idRol);

                // Si el rol ya no existe en el server
                if (!rolAVincular) {
                    return await interaction.reply({ 
                        content: '❌ El rol configurado en este botón ya no existe en el servidor. Avisa a un administrador.',
                        ephemeral: true
                    });
                }

                // Si el usuario ya tiene el rol
                if (interaction.member.roles.cache.has(idRol)) {
                    return await interaction.reply({
                        content: `ℹ️ Ya estás verificado y cuentas con el rol **${rolAVincular.name}**.`,
                        ephemeral: true
                    });
                }

                try {
                    // Le damos el rol al miembro primero
                    await interaction.member.roles.add(rolAVincular);
                    
                    // Respondemos de inmediato de forma efímera para ganarle a los 3 segundos
                    return await interaction.reply({ 
                        content: `✅ ¡Verificación exitosa! Se te asignó el rol **${rolAVincular.name}**. ¡Disfruta del servidor!`,
                        ephemeral: true 
                    });

                } catch (error) {
                    console.error('⚠️ Error al procesar el botón de verificación:', error);
                    return await interaction.reply({ 
                        content: '❌ No pude darte el rol. Asegúrate de que mi rol de Bot esté por encima del rol de verificación en los ajustes del servidor.',
                        ephemeral: true
                    });
                }
            }
        }
    },
};