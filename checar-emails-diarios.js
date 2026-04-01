import imaps from "imap-simple";
import { emailRecipients } from "./instancias/emailRecipients.js";

const config = {
  imap: {
    user: "sistema@lojaodobras.com.br",
    password: "dghqpcodqqmkmpqe",
    host: "imap.gmail.com",
    port: 993,
    tls: true,
    tlsOptions: {
      rejectUnauthorized: false
    },
    authTimeout: 10000
  }
};

async function checkEmails() {
  console.log("📧 Verificando envio do Relatório Comercial...\n");

  const connection = await imaps.connect(config);

  /* =========================
     1️⃣ VERIFICA ENVIADOS
  ========================== */
  await connection.openBox("[Gmail]/E-mails enviados");

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const sentMessages = await connection.search(
    [["SINCE", today]],
    {
      bodies: ["HEADER.FIELDS (FROM TO SUBJECT)"],
      markSeen: false
    }
  );

  const status = {};
  emailRecipients.forEach(r => {
    status[r.email] = {
      enviado: false,
      bounce: false
    };
  });

  for (const item of sentMessages) {
    const h = item.parts[0].body;
    const from = h.from?.[0] || "";
    const to = h.to?.[0] || "";
    const subject = h.subject?.[0] || "";

    if (
      from.includes("sistema@lojaodobras.com.br") &&
      subject.startsWith("Relatório Comercial - Acompanhamento -")
    ) {
      emailRecipients.forEach(r => {
        if (to.includes(r.email)) {
          status[r.email].enviado = true;
        }
      });
    }
  }

  /* =========================
     2️⃣ VERIFICA BOUNCE (INBOX)
  ========================== */
  await connection.openBox("INBOX");

  const inboxMessages = await connection.search(
    [["SINCE", today]],
    {
      bodies: ["HEADER.FIELDS (FROM SUBJECT)", "TEXT"],
      markSeen: false
    }
  );

  for (const item of inboxMessages) {
    const header = item.parts.find(p => p.which.startsWith("HEADER"))?.body || {};
    const body = item.parts.find(p => p.which === "TEXT")?.body || "";

    const from = header.from?.[0] || "";
    const subject = header.subject?.[0] || "";

    if (
      from.toLowerCase().includes("mailer-daemon") ||
      subject.toLowerCase().includes("undelivered") ||
      subject.toLowerCase().includes("falha") ||
      subject.toLowerCase().includes("delivery status")
    ) {
      emailRecipients.forEach(r => {
        if (body.includes(r.email)) {
          status[r.email].bounce = true;
        }
      });
    }
  }

  /* =========================
     3️⃣ RESULTADO FINAL
  ========================== */
  console.log("📋 STATUS FINAL – RELATÓRIO COMERCIAL (EMAIL)\n");

  emailRecipients.forEach(r => {
    const s = status[r.email];

    if (s.enviado && s.bounce) {
      console.log(`⚠️  ${r.id} ${r.name} (enviado, mas não entregue)`);
    } else if (s.enviado) {
      console.log(`✅ ${r.id} ${r.name}`);
    } else {
      console.log(`❌ ${r.id} ${r.name}`);
    }
  });

  await connection.end();
}

checkEmails();
