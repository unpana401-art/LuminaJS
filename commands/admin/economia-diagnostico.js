const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');

const BANK_PATH = path.join(process.cwd(), 'recursos', 'billeteras_central.json');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('economia-diagnostico')
        .setDescription('Revisa el banco JSON antiguo sin modificarlo (solo administradores).')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

    async execute(interaction) {
        if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
            return interaction.reply({
                content: '❌ Este comando es exclusivo para administradores.',
                ephemeral: true
            });
        }

        await interaction.deferReply({ ephemeral: true });

        try {
            if (!fs.existsSync(BANK_PATH)) {
                return interaction.editReply(
                    '⚠️ No se encontró el archivo del banco antiguo en `recursos/billeteras_central.json` dentro del entorno donde se ejecuta LuminaJS. No se modificó ningún archivo.'
                );
            }

            const raw = fs.readFileSync(BANK_PATH, 'utf8');
            if (!raw.trim()) {
                return interaction.editReply(
                    '⚠️ El archivo del banco antiguo existe, pero está vacío. No se modificó ningún archivo.'
                );
            }

            const data = JSON.parse(raw);
            if (!data || typeof data !== 'object' || Array.isArray(data)) {
                return interaction.editReply(
                    '❌ El contenido del banco no tiene el formato esperado de objeto JSON. No se modificó ningún archivo.'
                );
            }

            let validWallets = 0;
            let zeroWallets = 0;
            let invalidWallets = 0;
            let total = 0n;

            for (const [userId, balance] of Object.entries(data)) {
                if (!userId.trim() || typeof balance !== 'number' ||
                    !Number.isSafeInteger(balance) || balance < 0) {
                    invalidWallets++;
                    continue;
                }

                validWallets++;
                if (balance === 0) zeroWallets++;
                total += BigInt(balance);
            }

            const nonZeroWallets = validWallets - zeroWallets;
            const stats = fs.statSync(BANK_PATH);

            return interaction.editReply(
                '**🔎 Diagnóstico del banco antiguo**\n' +
                '`Archivo`: `recursos/billeteras_central.json`\n' +
                '`Billeteras válidas`: **' + validWallets.toLocaleString('es-MX') + '**\n' +
                '`Con saldo mayor a cero`: **' + nonZeroWallets.toLocaleString('es-MX') + '**\n' +
                '`Con saldo cero`: **' + zeroWallets.toLocaleString('es-MX') + '**\n' +
                '`Registros inválidos`: **' + invalidWallets.toLocaleString('es-MX') + '**\n' +
                '`Total válido`: **' + total.toString() + ' monedas**\n' +
                '`Última modificación`: ' + stats.mtime.toISOString() + '\n\n' +
                '🔒 **Solo lectura:** no se modificó el JSON ni Neon. No se muestran IDs ni saldos individuales.'
            );
        } catch (error) {
            console.error('[ECONOMIA DIAGNOSTICO] Error:', error);
            return interaction.editReply(
                '❌ No se pudo analizar el banco antiguo. Puede que el JSON esté dañado o no sea accesible. No se modificó ningún archivo.'
            );
        }
    }
};
