// The legal pages Meta's App Review asks of a Tech Provider (odd/tasks/meta-tech-provider.md S6): privacy policy, terms of service and data
// deletion instructions, each in Spanish then English on one static page. They describe what the CRM really does with the data of the
// businesses that connect their WhatsApp, Instagram, Messenger and ad accounts, and of the people who write to those businesses.
import { BRAND, CRM_ORIGIN, LEGAL_CONTACT_EMAIL, LEGAL_OPERATOR, LEGAL_UPDATED } from "./config";

export interface LegalSection {
  heading: string;
  paragraphs: string[];
}
export interface LegalText {
  title: string;
  sections: LegalSection[];
}
export interface LegalPage {
  slug: "privacy" | "terms" | "data-deletion";
  es: LegalText;
  en: LegalText;
}

const mail = LEGAL_CONTACT_EMAIL;

const privacy: LegalPage = {
  slug: "privacy",
  es: {
    title: "Política de privacidad",
    sections: [
      { heading: "Quiénes somos", paragraphs: [`${BRAND} es un CRM con inteligencia artificial para negocios que venden por chat, operado por ${LEGAL_OPERATOR}. Contacto: ${mail}. Última actualización: ${LEGAL_UPDATED}.`] },
      { heading: "Qué datos tratamos", paragraphs: [
        "De los negocios que usan el CRM: nombre, correo, datos de la cuenta y los ajustes que configuran. Cuando un negocio conecta sus cuentas de Meta (WhatsApp Business, Instagram, Messenger o su cuenta publicitaria) guardamos los identificadores de esas cuentas y los tokens de acceso que Meta nos entrega.",
        "De las personas que escriben a esos negocios: el número de teléfono o identificador de la plataforma, el nombre de perfil, los mensajes, audios, imágenes y documentos de la conversación, y los datos de pedidos que la persona da (por ejemplo dirección de entrega o cédula). De los anuncios: el nombre, la campaña y las métricas de lectura del anuncio desde el que llegó un cliente.",
      ] },
      { heading: "Para qué los usamos", paragraphs: [
        "Solo para prestar el servicio al negocio: recibir y responder sus mensajes, preparar respuestas con inteligencia artificial, registrar pedidos, inventario y pagos, y mostrar de qué anuncio vino cada cliente. No vendemos datos ni los usamos para publicidad propia.",
      ] },
      { heading: "Con quién se comparten", paragraphs: [
        "Con Meta, para enviar y recibir los mensajes. Con el proveedor de modelos de inteligencia artificial que el negocio tenga activo (por defecto OpenRouter), que recibe el texto necesario para redactar cada respuesta. Los audios se transcriben en nuestros propios servidores; las imágenes también, salvo que el negocio active el análisis de imágenes por su proveedor de inteligencia artificial, que entonces las recibe. El tráfico pasa por Cloudflare. No hay otras cesiones salvo obligación legal.",
      ] },
      { heading: "Cuánto tiempo y cómo se protegen", paragraphs: [
        "Los datos se conservan mientras el negocio mantenga su cuenta, y se eliminan dentro de los 30 días siguientes a una solicitud de eliminación o al cierre de la cuenta. Los servidores están en una red privada cifrada; el acceso al CRM exige contraseña y un código de verificación en cada dispositivo nuevo; los tokens los usa el servidor y la pantalla nunca los muestra completos.",
      ] },
      { heading: "Sus derechos", paragraphs: [
        `Puede pedir acceso, corrección o eliminación de sus datos escribiendo a ${mail}. Las instrucciones para eliminar datos están en ${CRM_ORIGIN.replace("crm.", "")}/data-deletion.`,
      ] },
    ],
  },
  en: {
    title: "Privacy policy",
    sections: [
      { heading: "Who we are", paragraphs: [`${BRAND} is an AI-powered CRM for businesses that sell over chat, operated by ${LEGAL_OPERATOR}. Contact: ${mail}. Last updated: ${LEGAL_UPDATED}.`] },
      { heading: "What data we process", paragraphs: [
        "From the businesses that use the CRM: name, email, account data and the settings they configure. When a business connects its Meta accounts (WhatsApp Business, Instagram, Messenger or its ad account) we keep the identifiers of those accounts and the access tokens Meta gives us.",
        "From the people who write to those businesses: the phone number or platform identifier, the profile name, the messages, voice notes, images and documents of the conversation, and the order details the person gives (for example a delivery address or ID number). From ads: the name, campaign and read metrics of the ad a customer came from.",
      ] },
      { heading: "What we use it for", paragraphs: [
        "Only to provide the service to the business: receive and answer its messages, draft replies with artificial intelligence, record orders, inventory and payments, and show which ad each customer came from. We do not sell data or use it for our own advertising.",
      ] },
      { heading: "Who it is shared with", paragraphs: [
        "With Meta, to send and receive the messages. With the AI model provider the business has enabled (OpenRouter by default), which receives the text needed to draft each reply. Voice notes are transcribed on our own servers; images too, unless the business turns on image analysis by its AI provider, which then receives them. Traffic goes through Cloudflare. There is no other sharing unless required by law.",
      ] },
      { heading: "How long and how it is protected", paragraphs: [
        "Data is kept while the business keeps its account, and deleted within 30 days of a deletion request or of the account being closed. The servers sit on an encrypted private network; signing in to the CRM requires a password and a verification code on every new device; tokens are used by the server and never shown in full on screen.",
      ] },
      { heading: "Your rights", paragraphs: [
        `You can ask to access, correct or delete your data by writing to ${mail}. The data deletion instructions are at ${CRM_ORIGIN.replace("crm.", "")}/data-deletion.`,
      ] },
    ],
  },
};

const terms: LegalPage = {
  slug: "terms",
  es: {
    title: "Términos del servicio",
    sections: [
      { heading: "El servicio", paragraphs: [`${BRAND} (${CRM_ORIGIN}) permite a un negocio atender por WhatsApp, Instagram y Messenger con ayuda de inteligencia artificial, y gestionar pedidos, inventario y pagos. Lo opera ${LEGAL_OPERATOR}. Última actualización: ${LEGAL_UPDATED}.`] },
      { heading: "Su cuenta y sus cuentas de Meta", paragraphs: [
        "Usted es responsable de su cuenta y de las personas a las que da acceso. Al conectar sus cuentas de Meta nos autoriza a usarlas solo para prestar el servicio. Debe cumplir las políticas de Meta, en particular las de WhatsApp Business y de mensajería comercial, y contar con el permiso de sus clientes para escribirles.",
        "Meta cobra directamente al negocio los mensajes de WhatsApp que entrega, con el método de pago que el negocio agrega en WhatsApp Manager. Esos cargos no forman parte de nuestro precio.",
      ] },
      { heading: "Uso aceptable", paragraphs: ["No puede usar el servicio para spam, fraude, contenido ilegal o para eludir los límites de Meta. Podemos suspender una cuenta que lo haga."] },
      { heading: "Inteligencia artificial", paragraphs: ["Las respuestas automáticas pueden equivocarse. Usted puede revisarlas, exigir aprobación antes de que se envíen y apagarlas por canal; sigue siendo responsable de lo que su negocio comunica."] },
      { heading: "Fin del servicio y cambios", paragraphs: [`Puede desconectar sus cuentas de Meta y pedir el cierre de su cuenta en cualquier momento escribiendo a ${mail}. Podemos cambiar estos términos y avisaremos los cambios importantes en el CRM. El servicio se presta tal cual, en la medida que permita la ley.`] },
    ],
  },
  en: {
    title: "Terms of service",
    sections: [
      { heading: "The service", paragraphs: [`${BRAND} (${CRM_ORIGIN}) lets a business serve customers on WhatsApp, Instagram and Messenger with the help of artificial intelligence, and manage orders, inventory and payments. It is operated by ${LEGAL_OPERATOR}. Last updated: ${LEGAL_UPDATED}.`] },
      { heading: "Your account and your Meta accounts", paragraphs: [
        "You are responsible for your account and for the people you give access to. By connecting your Meta accounts you allow us to use them only to provide the service. You must follow Meta's policies, in particular the WhatsApp Business and business messaging policies, and have your customers' permission to message them.",
        "Meta charges the business directly for the WhatsApp messages it delivers, with the payment method the business adds in WhatsApp Manager. Those charges are not part of our price.",
      ] },
      { heading: "Acceptable use", paragraphs: ["You may not use the service for spam, fraud, illegal content or to get around Meta's limits. We may suspend an account that does."] },
      { heading: "Artificial intelligence", paragraphs: ["Automatic replies can be wrong. You can review them, require approval before they are sent and turn them off per channel; you remain responsible for what your business communicates."] },
      { heading: "Ending the service and changes", paragraphs: [`You can disconnect your Meta accounts and ask to close your account at any time by writing to ${mail}. We may change these terms and will announce important changes in the CRM. The service is provided as is, to the extent the law allows.`] },
    ],
  },
};

const deletion: LegalPage = {
  slug: "data-deletion",
  es: {
    title: "Eliminación de datos",
    sections: [
      { heading: "Si usted es un negocio que usa el CRM", paragraphs: [
        "1. Para dejar de compartir datos con nosotros, en el CRM abra WhatsApp y pulse Desconectar. Para los anuncios, y también para WhatsApp, puede quitar la integración en Facebook: Configuración, Integraciones comerciales, quitar ChatGoldGPT.",
        `2. Para borrar sus datos, escriba a ${mail} desde el correo de su cuenta pidiendo la eliminación. Borraremos su cuenta, sus conversaciones, pedidos y tokens dentro de los 30 días y le confirmaremos por correo.`,
      ] },
      { heading: "Si usted escribió a un negocio que usa el CRM", paragraphs: [
        `Puede pedirle la eliminación al negocio, o escribirnos a ${mail} indicando su número de WhatsApp o su usuario de Instagram o Messenger y el negocio al que escribió. Borraremos sus mensajes y datos de ese negocio dentro de los 30 días y le confirmaremos la eliminación.`,
      ] },
    ],
  },
  en: {
    title: "Data deletion",
    sections: [
      { heading: "If you are a business using the CRM", paragraphs: [
        "1. To stop sharing data with us, open WhatsApp in the CRM and press Disconnect. For ads, and for WhatsApp too, you can remove the integration on Facebook: Settings, Business integrations, remove ChatGoldGPT.",
        `2. To delete your data, write to ${mail} from your account's email asking for deletion. We will delete your account, conversations, orders and tokens within 30 days and confirm by email.`,
      ] },
      { heading: "If you wrote to a business that uses the CRM", paragraphs: [
        `You can ask that business for deletion, or write to us at ${mail} with your WhatsApp number or your Instagram or Messenger user and the business you wrote to. We will delete your messages and data held for that business within 30 days and confirm the deletion.`,
      ] },
    ],
  },
};

export const LEGAL_PAGES: LegalPage[] = [privacy, terms, deletion];
