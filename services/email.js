const nodemailer = require('nodemailer');

function createTransport() {
  // Configure via environment variables
  // For testing: use ethereal.email or configure your SMTP
  if (process.env.SMTP_HOST) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  // Fallback: log to console (development)
  return {
    sendMail: async (opts) => {
      console.log('\n[EMAIL SIMULADO]');
      console.log('Para:', opts.to);
      console.log('Assunto:', opts.subject);
      console.log('Corpo:', opts.text || opts.html);
      console.log('[/EMAIL SIMULADO]\n');
      return { messageId: 'simulated-' + Date.now() };
    }
  };
}

const FROM = process.env.EMAIL_FROM || 'suporte@voa.delivery';
const ADMIN_EMAILS = (process.env.ALERT_EMAILS || 'admin@voa.delivery,leonardo@voa.delivery').split(',');

async function sendMissingCheckinAlert({ schedule, userName }) {
  const transport = createTransport();
  await transport.sendMail({
    from: FROM,
    to: ADMIN_EMAILS.join(', '),
    subject: `[VOA SUPORTE] ALERTA: Sem check-in no plantao de ${schedule.date}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #dc2626; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
          <h2 style="margin:0">⚠️ ALERTA: Plantao sem confirmacao</h2>
        </div>
        <div style="background: #fef2f2; padding: 20px; border-radius: 0 0 8px 8px; border: 1px solid #dc2626;">
          <p><strong>Responsavel:</strong> ${userName}</p>
          <p><strong>Data:</strong> ${schedule.date}</p>
          <p><strong>Horario:</strong> ${schedule.start_time} - ${schedule.end_time}</p>
          <p style="color: #dc2626;"><strong>O colaborador nao clicou em ON ate agora.</strong></p>
          <p>Por favor, verifique se ha alguem no suporte voa.delivery.</p>
          <hr>
          <p style="color: #666; font-size: 12px;">Sistema de Agenda voa.delivery</p>
        </div>
      </div>
    `,
    text: `ALERTA: ${userName} nao fez check-in no plantao de ${schedule.date} ${schedule.start_time}-${schedule.end_time}. Verifique o suporte!`
  });
}

async function sendSwapRequestEmail({ requesterName, schedule, message, recipients }) {
  if (!recipients.length) return;
  const transport = createTransport();
  const toList = recipients.map(r => r.email).join(', ');

  await transport.sendMail({
    from: FROM,
    to: toList,
    subject: `[VOA SUPORTE] Pedido de troca de plantao - ${schedule.date}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #2563eb; color: white; padding: 20px; border-radius: 8px 8px 0 0;">
          <h2 style="margin:0">Pedido de Troca de Plantao</h2>
        </div>
        <div style="background: #eff6ff; padding: 20px; border-radius: 0 0 8px 8px; border: 1px solid #2563eb;">
          <p><strong>${requesterName}</strong> esta procurando alguem para trocar o plantao:</p>
          <ul>
            <li><strong>Data:</strong> ${schedule.date}</li>
            <li><strong>Horario:</strong> ${schedule.start_time} - ${schedule.end_time}</li>
            ${message ? `<li><strong>Mensagem:</strong> ${message}</li>` : ''}
          </ul>
          <p>Acesse a plataforma para aceitar ou recusar a troca.</p>
          <hr>
          <p style="color: #666; font-size: 12px;">Sistema de Agenda voa.delivery</p>
        </div>
      </div>
    `,
    text: `${requesterName} quer trocar o plantao de ${schedule.date} ${schedule.start_time}-${schedule.end_time}. ${message || ''} Acesse a plataforma.`
  });
}

async function sendCheckinConfirmation({ userName, schedule }) {
  const transport = createTransport();
  console.log(`[CHECK-IN] ${userName} confirmou presenca no plantao ${schedule.date} ${schedule.start_time}-${schedule.end_time}`);
}

module.exports = { sendMissingCheckinAlert, sendSwapRequestEmail, sendCheckinConfirmation, ADMIN_EMAILS };
