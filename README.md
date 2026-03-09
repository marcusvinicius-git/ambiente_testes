# VOA Suporte - Agenda de Plantoes

Plataforma web para controle da agenda do suporte voa.delivery.

## Funcionalidades

- **Check-in ON/OFF**: Colaborador clica em ON para confirmar presenca no suporte
- **Agenda semanal**: Visualizacao dos plantoes da semana por colaborador
- **Trocas de plantao**: Solicitar troca com notificacao para todos os colegas
- **Alertas automaticos**: Email para admins se ninguem fizer check-in no horario
- **Notificacoes**: Sistema de notificacoes em tempo real
- **Painel admin**: Gestao de colaboradores e criacao de plantoes em massa

## Horario de suporte: 08:30 - 23:30 (todos os dias)

## Instalacao

```bash
# Instalar dependencias
npm install

# Configurar ambiente
cp .env.example .env
# Edite o .env com suas configuracoes

# Criar usuarios iniciais
npm run setup

# Iniciar servidor
npm start
```

## Configuracao de Email

Edite o arquivo `.env` com as configuracoes SMTP. Para Gmail:
1. Ative a autenticacao de 2 fatores
2. Crie uma "Senha de app" em Conta Google > Seguranca
3. Use essa senha no `SMTP_PASS`

## Usuarios padrao (criados pelo setup)

| Nome | Email | Senha | Perfil |
|------|-------|-------|--------|
| Admin | admin@voa.delivery | admin123 | Admin |
| Leonardo | leonardo@voa.delivery | leo123 | Admin |
| Ana Silva | ana@voa.delivery | ana123 | Colaborador |
| Carlos Santos | carlos@voa.delivery | carlos123 | Colaborador |

**Mude as senhas apos o primeiro login!**

## Alertas automaticos

O sistema verifica a cada **15 minutos** durante o horario de suporte (08:30-23:30) se alguem fez check-in. Caso nao tenha, envia email para os admins configurados em `ALERT_EMAILS`.

## Tecnologias

- Node.js + Express
- SQLite (banco de dados local)
- JWT para autenticacao
- Nodemailer para emails
- node-cron para alertas automaticos
- Tailwind CSS (via CDN)
