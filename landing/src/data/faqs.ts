export interface Faq {
  question: string;
  answer: string;
}

export const faqs: Faq[] = [
  {
    question: '¿Mis jugadores tienen que descargar una aplicación?',
    answer:
      'No. Reservan desde el mismo WhatsApp que ya usan. Solo escriben al número de tu centro y Malla les responde.',
  },
  {
    question: '¿Cómo se cobran las reservas?',
    answer:
      'El jugador paga un anticipo escaneando un QR Bre-B y la reserva se confirma automáticamente. Tú ves cada pago en tu caja.',
  },
  {
    question: '¿Cuánto cuesta Malla?',
    answer:
      'Depende del tamaño de tu centro y de cuántas canchas o sedes manejes. Contáctanos por WhatsApp y armamos una propuesta para ti.',
  },
  {
    question: '¿Sirve si tengo varias canchas o varias sedes?',
    answer:
      'Sí. Puedes administrar todas tus canchas y sedes desde un solo lugar, cada una con su propia agenda, horarios y tarifas.',
  },
  {
    question: '¿Puedo cambiar horarios y tarifas cuando quiera?',
    answer:
      'Sí. Ajustas horarios, bloqueos y tarifas por franja, día de la semana u hora pico, y los cambios aplican de inmediato en las reservas nuevas.',
  },
  {
    question: '¿Cómo aparece mi centro en el directorio?',
    answer:
      'Completas el perfil público de tu centro (fotos, descripción, deportes y WhatsApp), lo revisamos y lo publicamos. Solo se muestra lo que tú decides compartir.',
  },
];
