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
            return; // Detenemos la ejecución aquí si fue un comando
        }

        // ==========================================
        // 2. MANEJO DEL BOTÓN DE VERIFICACIÓN
        // ==========================================
        if (interaction.isButton()) {
            // Checamos si el botón que picaron es el de nuestra verificación
            if (interaction.customId.startsWith('verificar_usuario-')) {
                try {
                    // Le pedimos tiempo a Discord para evitar el "Interacción fallida"
                    await interaction.deferReply({ ephemeral: true });

                    // Extraemos la ID del rol guardada en el botón
                    const idRol = interaction.customId.split('-')[1];
                    const rolAVincular = interaction.guild.roles.cache.get(idRol);

                    // Si el rol ya no existe en el server
                    if (!rolAVincular) {
                        return await interaction.editReply({ 
                            content: '❌ El rol configurado en este botón ya no existe en el servidor. Avisa a un administrador.' 
                        });
                    }

                    // Si el usuario ya tiene el rol
                    if (interaction.member.roles.cache.has(idRol)) {
                        return await interaction.editReply({
                            content: `ℹ️ Ya estás verificado y cuentas con el rol **${rolAVincular.name}**.`
                        });
                    }

                    // Le damos el rol al miembro
                    await interaction.member.roles.add(rolAVincular);
                    
                    // Confirmamos el éxito
                    await interaction.editReply({ 
                        content: `✅ ¡Verificación exitosa! Se te asignó el rol **${rolAVincular.name}**. ¡Disfruta del servidor!` 
                    });

                } catch (error) {
                    console.error('⚠️ Error al procesar el botón de verificación:', error);
                    try {
                        await interaction.editReply({ 
                            content: '❌ No pude darte el rol. Asegúrate de que mi rol de Bot esté por encima del rol de verificación en los ajustes del servidor.' 
                        });
                    } catch (err) {
                        console.error('No se pudo enviar el mensaje de error:', err);
                    }
                }
            }
        }
    },
};