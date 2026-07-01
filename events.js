// Este código se ejecuta CADA VEZ que alguien presiona CUALQUIER botón
if (interaction.isButton()) {
    
    // Checamos si el botón presionado es el de nuestra verificación
    if (interaction.customId.startsWith('verificar_usuario-')) {
        
        // El split('-')[1] agarra la ID del rol que guardamos en el comando anterior
        const idRol = interaction.customId.split('-')[1];
        const rolAVincular = interaction.guild.roles.cache.get(idRol);

        if (!rolAVincular) {
            return await interaction.reply({ 
                content: '❌ El rol configurado en este botón ya no existe en el servidor.', 
                ephemeral: true 
            });
        }

        try {
            // Le damos el rol al usuario que presionó el botón
            await interaction.member.roles.add(rolAVincular);
            await interaction.reply({ 
                content: `✅ ¡Verificación exitosa! Se te asignó el rol **${rolAVincular.name}**.`, 
                ephemeral: true 
            });
        } catch (error) {
            console.error(error);
            await interaction.reply({ 
                content: '❌ No pude darte el rol. Asegúrate de que mi rol de Bot esté por encima en la lista de roles del servidor.', 
                ephemeral: true 
            });
        }
    }
}