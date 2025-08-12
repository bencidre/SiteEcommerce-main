// services/email.service.js
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');

const templatePath = path.join(__dirname, '..', 'templates', 'email', 'email.html');
const templateHtml = fs.existsSync(templatePath) ? fs.readFileSync(templatePath, 'utf8') : '<p>{{mensagem}}</p>';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: Number(process.env.SMTP_PORT) === 465,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
});

function render(vars = {}) {
  return templateHtml.replace(/\{\{(\w+)\}\}/g, (_, k) => (vars[k] ?? ''));
}

async function send({ to, subject, vars = {}, from }) {
  const html = render(vars);
  return transporter.sendMail({
    from: from || process.env.MAIL_FROM || `"Site" <no-reply@site.com>`,
    to,
    subject,
    html,
  });
}

module.exports = { send };
