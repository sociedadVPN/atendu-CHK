// comandos/zipcar.comando.js
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const rutaTarjetas = path.join(__dirname, '..', 'tarjetas-temp.txt');
const rutaResultados = path.join(__dirname, '..', 'resultados-temp.json');

module.exports = (bot) => {
  bot.command('zipcar', async (ctx) => {
    const userId = ctx.from.id;
    
    // 1️⃣ Extraer tarjetas
    const lineas = ctx.message.text
      .split('\n')
      .map(l => l.trim())
      .filter(l => l && !l.startsWith('/zipcar'));

    // Validaciones
    if (lineas.length === 0) {
      return ctx.reply(
        '📋 Usa así:\n\n' +
        '/zipcar\n' +
        'numero|mes|año|cvv\n' +
        'numero|mes|año|cvv'
      );
    }
    if (!lineas.every(l => l.split('|').length === 4)) {
      return ctx.reply('❌ Error: cada línea → numero|mes|año|cvv');
    }

    const total = lineas.length;

    try {
      // 🗑️ ELIMINAR el mensaje del usuario
      await ctx.deleteMessage(ctx.message.message_id);

      // ✅ Mensaje inicial
      const msg = await ctx.reply(
        `📄 **Zipcar — CVV Auth $0 MX**\n` +
        `➖➖➖➖➖➖➖➖➖➖\n` +
        `📊 Total: ${total}\n` +
        `⏳ Procesando: 0/${total}\n\n` +
        `━━━ 💚 LIVE (0) ━━━\nNinguna\n\n` +
        `━━━ ❤️ DEAD (0) ━━━\nNinguna\n\n` +
        `━━━ ⚠️ ERROR (0) ━━━\nNinguna`
      );

      let mensajeAnterior = '';  // ✅ PEGÁ ESTA LÍNEA JUSTO ACÁ

      // Guardar tarjetas
      fs.writeFileSync(rutaTarjetas, lineas.join('\n'), 'utf8');

      // Inicializar archivo de resultados
      fs.writeFileSync(rutaResultados, JSON.stringify({
        gate: 'Zipcar',
        total: total,
        live: [],
        dead: [],
        error: [],
        completado: false
      }, null, 2), 'utf8');

      // Lanzar proceso
      const proceso = spawn('node', ['zipcar.js'], {
        cwd: path.join(__dirname, '..'),
        stdio: 'inherit'
      });

      // 🔄 Revisar y actualizar mensaje cada 800ms
      const intervalo = setInterval(() => {
        if (!fs.existsSync(rutaResultados)) return;
        
        try {
          const datos = JSON.parse(fs.readFileSync(rutaResultados, 'utf8'));
          const procesadas = datos.live.length + datos.dead.length + datos.error.length;
          const progreso = procesadas === datos.total ? '✅ COMPLETADO' : `⏳ Procesando: ${procesadas}/${datos.total}`;

          // Construir mensaje
          let texto = `📄 **${datos.gate} — CVV Auth $0 🇲🇽**\n`;
          texto += `➖➖➖➖➖➖➖➖➖➖\n`;
          texto += `📊 Total: ${datos.total}\n`;
          texto += `${progreso}\n\n`;

          // 💚 LIVE — COPIABLE con un toque
          texto += `━━━ 💚 LIVE (${datos.live.length}) ━━━\n`;
          if (datos.live.length === 0) {
            texto += `Ninguna\n`;
          } else {
            datos.live.forEach(t => texto += `\`${t}\`\n`);
          }
          texto += `\n`;

          // ❤️ DEAD
          texto += `━━━ ❤️ DEAD (${datos.dead.length}) ━━━\n`;
          if (datos.dead.length === 0) {
            texto += `Ninguna\n`;
          } else {
            datos.dead.forEach(t => texto += `${t}\n`);
          }
          texto += `\n`;

          // ⚠️ ERROR
          texto += `━━━ ⚠️ ERROR (${datos.error.length}) ━━━\n`;
          if (datos.error.length === 0) {
            texto += `Ninguna`;
          } else {
            datos.error.forEach(e => texto += `🔸 ${e.tarjeta}\n↳ ${e.mensaje}\n`);
          }

          // Solo editar si el texto cambió
          if (!mensajeAnterior || mensajeAnterior !== texto) {
          ctx.telegram.editMessageText(
          ctx.chat.id,
          msg.message_id,
          null,
          texto,
        { parse_mode: 'Markdown' }
          );
          mensajeAnterior = texto;
          }


          // ✅ Si terminó, limpiar
          if (datos.completado) {
            clearInterval(intervalo);
            setTimeout(() => {
              if (fs.existsSync(rutaTarjetas)) fs.unlinkSync(rutaTarjetas);
              if (fs.existsSync(rutaResultados)) fs.unlinkSync(rutaResultados);
            }, 2000);
          }
        } catch (e) {
          // Ignorar errores de lectura momentáneos
        }
      }, 800);

      proceso.on('exit', () => clearInterval(intervalo));

    } catch (error) {
      console.error('❌ Error:', error);
      ctx.reply(`❌ Error: ${error.message}`);
    }
  });
};
