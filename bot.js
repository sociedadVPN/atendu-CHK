// bot.js — Archivo principal
require('dotenv').config();
const { Telegraf } = require('telegraf');

// 🔑 Configuración
const BOT_TOKEN = process.env.BOT_TOKEN;
const ADMIN_TELEGRAM_ID = parseInt(process.env.ADMIN_TELEGRAM_ID, 10);

if (!BOT_TOKEN || !ADMIN_TELEGRAM_ID) {
  console.error('❌ Error: Faltan datos en el archivo .env');
  process.exit(1);
}

// 🤖 Iniciar el bot
const bot = new Telegraf(BOT_TOKEN);
console.log('🤖 Bot iniciando...');

// 🔒 Middleware de seguridad — Solo tú puedes usar el bot
bot.use(async (ctx, next) => {
  if (ctx.from.id !== ADMIN_TELEGRAM_ID) {
    console.log(`⚠️ Intento de acceso: Usuario ${ctx.from.id}`);
    return ctx.reply('🚫 No tienes permiso para usar este bot.');
  }
  return next();
});

// 📚 Cargar comandos — ¡Aquí conectamos todo!
require('./comandos/zipcar.comando')(bot);

// 🆕 Cuando agregues otro comando, solo agregas una línea más:
// require('./comandos/otro-comando.comando')(bot);

// ▶️ Iniciar el bot
bot.launch()
  .then(() => console.log('✅ Bot activo — esperando comandos...'))
  .catch(err => console.error('❌ Error al iniciar:', err));

// 🛑 Cierre limpio
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
