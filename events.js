// Este código se ejecuta CADA VEZ que alguien presiona CUALQUIER botón
if (interaction.isButton()) {
    
    // Checamos si el botón presionado es el de nuestra verificación
    if (interaction.customId.startsWith('verificar_usuario-')) {
        try {
            // 1. Le decimos a Discord: "Ya vi que picaron el botón, dame chance de darle el rol..."
            // Esto quita el límite de 3 segundos y evita el "Interacción fallida" en el botón
            await interaction.deferReply({ ephemeral: true });

            // Extraemos la ID del rol que guardamos en el botón
            const idRol = interaction.customId.split('-')[1];
            const rolAVincular = interaction.guild.roles.cache.get(idRol);

            // Si el rol ya no existe en el server
            if (!rolAVincular) {
                return await interaction.editReply({ 
                    content: '❌ El rol configurado en este botón ya no existe en el servidor. Avisa a un admin.' 
                });
            }

            // Checamos si el usuario YA tiene el rol para no dárselo dos veces
            if (interaction.member.roles.cache.has(idRol)) {
                return await interaction.editReply({
                    content: `ℹ️ Ya estás verificado y cuentas con el rol **${rolAVincular.name}**.`
                });
            }

            // 2. Le damos el rol al usuario
            await interaction.member.roles.add(rolAVincular);
            
            // 3. Editamos la respuesta de espera con el mensaje de éxito
            await interaction.editReply({ 
                content: `✅ ¡Verificación exitosa! Se te asignó el rol **${rolAVincular.name}**. ¡Disfruta del servidor!` 
            });

        } catch (error) {
            console.error('⚠️ Error al procesar el botón de verificación:', error);
            
            // Si el bot no tiene permisos jerárquicos para dar el rol, va a caer aquí
            try {
                await interaction.editReply({ 
                    content: '❌ No pude darte el rol. Asegúrate de que mi rol de Bot esté por encima del rol que deseas otorgar en los ajustes del servidor.' 
                });
            } catch (err) {
                console.error('No se pudo enviar el mensaje de error:', err);
            }
        }
    }
}